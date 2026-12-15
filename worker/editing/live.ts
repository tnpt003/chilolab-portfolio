import { isScalar, parseDocument, stringify } from 'yaml';
import { baseHeaders, json, randomToken, readJson, type Env } from '../env';
import { sniff } from '../community/files';
import {
  commit,
  headSha,
  readText,
  RepoError,
  toBase64,
  utf8,
  type Addition,
} from './repo';
import { ADMIN_HINT, currentUser, readCookie } from '../account/session';

// On-page editing for the owner, WordPress-style: a text or a picture changed
// on the page shows to every visitor at once, without a build. The site stays
// static: each edit is a row in D1 (live_edits), and pages served by this
// Worker get the edits written into their HTML (HTMLRewriter) wherever an
// element carries data-cms="<file>#<path>" (text) or data-cms-image (picture;
// src/lib/edit.ts). "Publish" then writes every pending edit into the
// Markdown/YAML files with one GitHub commit (CMS_GITHUB_TOKEN), so the
// repository stays the source; once the live build includes that commit the
// rows are deleted (settleLive, called by /api/cms/deploy). Uploaded pictures
// wait in the private R2 bucket under cms/ and are committed to
// src/assets/live/, where Astro compresses them like any other image.

const MAX_TEXT = 2000;
export const MAX_IMAGE = 8 * 1024 * 1024;
const IMAGE_PREFIX = 'cms/';
const ASSET_DIR = 'src/assets/live';

// Only content files, never code or config.
const FILE =
  /^src\/content\/(?:(?:ui|profile)\/(?:vi|en)\.yml|(?:projects|notes)\/(?:vi|en)\/[a-z0-9-]+\.md|versions\/(?:vi|en)\/[a-z0-9-]+\/[a-z0-9.-]+\.md|blocks\/(?:vi|en)\/[a-z0-9-]+\.yml)$/;
const SEGMENT = /^(?:[A-Za-z_][A-Za-z0-9_]*|\d{1,3})$/;
// Values that are not prose: identifiers, states, dates and links stay in
// the CMS form, where their rules are checked.
const LOCKED =
  /^(?:id|locale|slug|kind|type|page|after|order|draft|status|version|project|part|updated|releasedAt|publishedAt|featuredVersion|toeicScore|toeicYear|video|href|.*Url)$/;
const IMAGE_FIELD = /^(?:image|portrait|shareImage)$/;

export type Kind = 'text' | 'image';
type Field = { file: string; path: string; segments: (string | number)[] };

/** "<file>#<path>" from a data-cms attribute, checked; null when invalid. */
export function parseKey(key: unknown, kind: Kind): Field | null {
  if (typeof key !== 'string' || key.length > 300) return null;
  const at = key.indexOf('#');
  if (at < 0) return null;
  const file = key.slice(0, at);
  const path = key.slice(at + 1);
  const parts = path.split('.');
  if (!FILE.test(file) || !parts.every((part) => SEGMENT.test(part)))
    return null;
  if (/^\d/.test(parts[0]!)) return null;
  const last = parts.at(-1)!;
  if (parts.some((part) => LOCKED.test(part))) return null;
  if ((kind === 'image') !== IMAGE_FIELD.test(last)) return null;
  return {
    file,
    path,
    segments: parts.map((part) => (/^\d+$/.test(part) ? Number(part) : part)),
  };
}

/** The same file in the other language (pictures are shared by both). */
export function otherLanguage(file: string) {
  return file.replace(/(\/|^)(vi|en)(\/|\.yml$)/, (_, before, lang, after) =>
    [before, lang === 'vi' ? 'en' : 'vi', after].join(''),
  );
}

export class LiveError extends Error {}

/**
 * Sets one text value in a YAML file or a Markdown file's front matter,
 * changing only that value's characters, so comments, quotes and layout of
 * the rest of the file stay exactly as they were.
 */
export function setField(
  source: string,
  file: string,
  segments: (string | number)[],
  value: string,
) {
  let offset = 0;
  let yaml = source;
  if (file.endsWith('.md')) {
    const match = /^---\r?\n([\s\S]*?\r?\n)?---(?:\r?\n|$)/.exec(source);
    if (!match) throw new LiveError(`${file}: no front matter`);
    offset = match[0].indexOf('\n') + 1;
    yaml = match[1] ?? '';
  }
  const doc = parseDocument(yaml);
  if (doc.errors.length) throw new LiveError(`${file}: YAML does not parse`);
  const node = doc.getIn(segments, true);
  const where = `${file}#${segments.join('.')}`;
  if (!isScalar(node) || typeof node.value !== 'string' || !node.range)
    throw new LiveError(`${where} is not a text field`);
  const [start, end] = node.range;
  const old = yaml.slice(start, end);
  const scalar = stringify(value, { lineWidth: 0, singleQuote: true }).replace(
    /\n$/,
    '',
  );
  if (scalar.includes('\n')) throw new LiveError(`${where}: one line only`);
  // A block scalar's range ends with its newline; keep it.
  const tail = old.slice(old.trimEnd().length);
  return (
    source.slice(0, offset + start) + scalar + tail + source.slice(offset + end)
  );
}

/** One line of plain text: control characters and line breaks removed. */
function cleanText(value: unknown) {
  if (typeof value !== 'string') return null;
  const clean = value
    // Control characters, then any run of whitespace (\s also matches line
    // breaks and the Unicode line separators) becomes one space.
    .replace(/[\x00-\x1f\x7f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length >= 1 && clean.length <= MAX_TEXT ? clean : null;
}

// ---------------------------------------------------------------------------
// Serving pages with the edits

type Edit = { kind: Kind; value: string };
let cache: { at: number; edits: Map<string, Edit> } | undefined;
/** Visitors may see an edit up to this late; the owner sees it at once. */
const FRESH_MS = 10_000;

async function loadEdits(env: Env, fresh: boolean) {
  if (!fresh && cache && Date.now() - cache.at < FRESH_MS) return cache.edits;
  const { results } = await env.DB.prepare(
    'SELECT file, path, kind, value FROM live_edits',
  ).all<{ file: string; path: string; kind: Kind; value: string }>();
  const edits = new Map(
    results.map((row) => [
      `${row.file}#${row.path}`,
      { kind: row.kind, value: row.value },
    ]),
  );
  cache = { at: Date.now(), edits };
  return edits;
}

export const imageUrl = (key: string) =>
  `/api/live/image/${key.slice(IMAGE_PREFIX.length)}`;

/**
 * Serves a page through `serve`, writing in the pending edits. Without edits
 * (the usual case) the response is passed on untouched.
 */
export async function withLive(
  request: Request,
  env: Env,
  serve: (request: Request) => Promise<Response>,
) {
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return serve(request);
  let edits: Map<string, Edit>;
  try {
    edits = await loadEdits(env, readCookie(request, ADMIN_HINT) === '1');
  } catch (error) {
    console.error('live edits', error);
    return serve(request);
  }
  if (!edits.size || typeof HTMLRewriter === 'undefined') return serve(request);
  // Without validators the browser gets this version, not its cached copy
  // of the built page.
  const plain = new Request(request);
  plain.headers.delete('If-None-Match');
  plain.headers.delete('If-Modified-Since');
  const response = await serve(plain);
  if (!response.headers.get('Content-Type')?.includes('text/html'))
    return response;
  const headers = new Headers(response.headers);
  headers.delete('ETag');
  headers.delete('Last-Modified');
  headers.set('Cache-Control', 'no-cache');
  const out = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  return new HTMLRewriter()
    .on('[data-cms]', {
      element(element) {
        const edit = edits.get(element.getAttribute('data-cms') ?? '');
        // Text only: setInnerContent escapes it, nothing becomes markup.
        if (edit?.kind === 'text') element.setInnerContent(edit.value);
      },
    })
    .on('img[data-cms-image]', {
      element(element) {
        const edit = edits.get(element.getAttribute('data-cms-image') ?? '');
        if (edit?.kind !== 'image') return;
        element.setAttribute('src', imageUrl(edit.value));
        element.removeAttribute('srcset');
        element.removeAttribute('sizes');
        // The new picture may have another shape; let CSS size it.
        element.removeAttribute('height');
      },
    })
    .transform(out);
}

/** An uploaded picture, while an edit still points at it. Public. */
export async function liveImage(env: Env, name: string) {
  const key = IMAGE_PREFIX + name;
  if (!/^[\w-]+\.(?:png|jpg|webp)$/.test(name) || !env.BACKUPS)
    return json({ error: 'not_found' }, 404);
  const used = await env.DB.prepare(
    "SELECT 1 FROM live_edits WHERE kind = 'image' AND value = ?",
  )
    .bind(key)
    .first();
  const object = used ? await env.BACKUPS.get(key) : null;
  if (!object) return json({ error: 'not_found' }, 404);
  const type =
    (object as { httpMetadata?: { contentType?: string } }).httpMetadata
      ?.contentType ?? 'application/octet-stream';
  return new Response(object.body, {
    headers: {
      ...baseHeaders,
      'Content-Type': type,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      // Names are random and never reused.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}

// ---------------------------------------------------------------------------
// Owner API: /api/live

function upsert(env: Env, field: Field, kind: Kind, value: string) {
  return env.DB.prepare(
    `INSERT INTO live_edits (file, path, kind, value) VALUES (?, ?, ?, ?)
     ON CONFLICT (file, path) DO UPDATE SET kind = excluded.kind,
       value = excluded.value, published_sha = NULL,
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`,
  ).bind(field.file, field.path, kind, value);
}

/** Removes uploaded pictures that no edit points at any more. */
async function dropImages(env: Env, keys: string[]) {
  if (!env.BACKUPS) return;
  for (const key of new Set(keys)) {
    if (!key.startsWith(IMAGE_PREFIX)) continue;
    const used = await env.DB.prepare(
      "SELECT 1 FROM live_edits WHERE kind = 'image' AND value = ?",
    )
      .bind(key)
      .first();
    if (!used) await env.BACKUPS.delete(key);
  }
}

async function pending(env: Env) {
  const { results } = await env.DB.prepare(
    `SELECT file, path, kind, value, updated_at AS updatedAt,
       published_sha IS NOT NULL AS published
     FROM live_edits ORDER BY updated_at DESC`,
  ).all<{
    file: string;
    path: string;
    kind: Kind;
    value: string;
    updatedAt: string;
    published: number;
  }>();
  return {
    pending: results.filter((row) => !row.published).length,
    edits: results.map((row) => ({
      key: `${row.file}#${row.path}`,
      kind: row.kind,
      value: row.kind === 'image' ? imageUrl(row.value) : row.value,
      updatedAt: row.updatedAt,
      published: Boolean(row.published),
    })),
  };
}

async function saveText(request: Request, env: Env) {
  const body = await readJson(request);
  const field = parseKey(body?.key, 'text');
  const value = cleanText(body?.value);
  if (!field || !value) return json({ error: 'invalid' }, 400);
  await upsert(env, field, 'text', value).run();
  cache = undefined;
  return json({ status: 'saved', ...(await pending(env)) });
}

async function saveImage(request: Request, env: Env) {
  if (!env.BACKUPS) return json({ error: 'file_unavailable' }, 503);
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_IMAGE + 64_000)
    return json({ error: 'file_too_large' }, 413);
  const form = await request.formData().catch(() => null);
  const field = parseKey(form?.get('key'), 'image');
  const file = form?.get('file');
  if (!field || !file || typeof file === 'string' || !file.size)
    return json({ error: 'invalid' }, 400);
  if (file.size > MAX_IMAGE) return json({ error: 'file_too_large' }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return json({ error: 'file_type' }, 400);
  const key = `${IMAGE_PREFIX}${new Date().toISOString().slice(0, 10)}-${randomToken(9).replace(/_/g, '-')}.${kind.ext}`;
  await env.BACKUPS.put(key, bytes, {
    httpMetadata: { contentType: kind.type },
  });
  // A picture is the same in both languages (i18n: duplicate in the CMS).
  const other = { ...field, file: otherLanguage(field.file) };
  const replaced = await env.DB.prepare(
    `SELECT value FROM live_edits WHERE kind = 'image'
       AND ((file = ? AND path = ?) OR (file = ? AND path = ?))`,
  )
    .bind(field.file, field.path, other.file, other.path)
    .all<{ value: string }>();
  await env.DB.batch([
    upsert(env, field, 'image', key),
    upsert(env, other, 'image', key),
  ]);
  cache = undefined;
  await dropImages(
    env,
    replaced.results.map((row) => row.value),
  );
  return json({ status: 'saved', url: imageUrl(key), ...(await pending(env)) });
}

/**
 * Drops unpublished edits: one field (both languages for a picture), every
 * edit in some files (a deleted block), or all. Returns how many went.
 */
export async function discardEdits(
  env: Env,
  which: { key?: string; files?: string[] } = {},
) {
  type Found = { file: string; path: string; kind: Kind; value: string };
  let rows: Found[];
  if (which.key !== undefined) {
    const field =
      parseKey(which.key, 'text') ?? parseKey(which.key, 'image') ?? null;
    if (!field) return null;
    rows = (
      await env.DB.prepare(
        `SELECT file, path, kind, value FROM live_edits
         WHERE published_sha IS NULL AND path = ? AND (file = ?
           OR (kind = 'image' AND file = ?))`,
      )
        .bind(field.path, field.file, otherLanguage(field.file))
        .all<Found>()
    ).results;
  } else {
    rows = (
      await env.DB.prepare(
        'SELECT file, path, kind, value FROM live_edits WHERE published_sha IS NULL',
      ).all<Found>()
    ).results.filter((row) => !which.files || which.files.includes(row.file));
  }
  if (rows.length)
    await env.DB.batch(
      rows.map((row) =>
        env.DB.prepare(
          'DELETE FROM live_edits WHERE file = ? AND path = ? AND published_sha IS NULL',
        ).bind(row.file, row.path),
      ),
    );
  cache = undefined;
  await dropImages(
    env,
    rows.filter((row) => row.kind === 'image').map((row) => row.value),
  );
  return rows.length;
}

async function discard(request: Request, env: Env) {
  const body = await readJson(request);
  const key = body?.key;
  if (key !== undefined && typeof key !== 'string')
    return json({ error: 'invalid' }, 400);
  const count = await discardEdits(env, { key });
  if (count === null) return json({ error: 'invalid' }, 400);
  return json({ status: 'discarded', ...(await pending(env)) });
}

// ---------------------------------------------------------------------------
// Publishing: one commit on main

/** Path from a content file's folder to a file in the repository. */
export function relativePath(fromFile: string, to: string) {
  const from = fromFile.split('/').slice(0, -1);
  const target = to.split('/');
  let same = 0;
  while (same < from.length && from[same] === target[same]) same++;
  return [...Array(from.length - same).fill('..'), ...target.slice(same)].join(
    '/',
  );
}

/**
 * Writes every pending edit into the content files with one commit. Throws
 * RepoError (code: no_token, github, commit_failed, missing_image, field).
 */
export async function publishEdits(env: Env) {
  if (!env.CMS_GITHUB_TOKEN) throw new RepoError('no_token');
  const { results: rows } = await env.DB.prepare(
    `SELECT file, path, kind, value, updated_at AS updatedAt FROM live_edits
     WHERE published_sha IS NULL ORDER BY file, path`,
  ).all<{
    file: string;
    path: string;
    kind: Kind;
    value: string;
    updatedAt: string;
  }>();
  if (!rows.length) return { sha: null, count: 0 };

  const head = await headSha(env);
  const additions: Addition[] = [];
  const assets = new Map<string, string>();
  for (const row of rows)
    if (row.kind === 'image' && !assets.has(row.value)) {
      const object = await env.BACKUPS?.get(row.value);
      if (!object) throw new RepoError('missing_image', row.value);
      const asset = `${ASSET_DIR}/${row.value.slice(IMAGE_PREFIX.length)}`;
      const bytes = new Uint8Array(
        await new Response(object.body).arrayBuffer(),
      );
      additions.push({ path: asset, contents: toBase64(bytes) });
      assets.set(row.value, asset);
    }

  for (const file of new Set(rows.map((row) => row.file))) {
    let text = await readText(env, file, head);
    if (text === null) throw new RepoError('field', `${file} does not exist`);
    for (const row of rows.filter((row) => row.file === file)) {
      const field = parseKey(`${row.file}#${row.path}`, row.kind)!;
      const value =
        row.kind === 'image'
          ? relativePath(file, assets.get(row.value)!)
          : row.value;
      try {
        text = setField(text, file, field.segments, value);
      } catch (error) {
        if (error instanceof LiveError)
          throw new RepoError('field', error.message);
        throw error;
      }
    }
    additions.push({ path: file, contents: utf8(text) });
  }

  const sha = await commit(
    env,
    head,
    {
      headline: `Publish ${rows.length} on-page edit${rows.length === 1 ? '' : 's'}`,
      body: rows.map((row) => `- ${row.file}#${row.path}`).join('\n'),
    },
    { additions },
  );
  // Only the versions committed: an edit made meanwhile stays pending.
  await env.DB.batch(
    rows.map((row) =>
      env.DB.prepare(
        `UPDATE live_edits SET published_sha = ?
         WHERE file = ? AND path = ? AND value = ? AND updated_at = ?`,
      ).bind(sha, row.file, row.path, row.value, row.updatedAt),
    ),
  );
  return { sha, count: rows.length };
}

async function publish(env: Env) {
  try {
    const { sha } = await publishEdits(env);
    return json({
      status: sha ? 'published' : 'nothing',
      sha,
      ...(await pending(env)),
    });
  } catch (error) {
    if (!(error instanceof RepoError)) throw error;
    const status =
      error.code === 'no_token' ? 503 : error.code === 'github' ? 502 : 409;
    return json({ error: error.code, message: error.message }, status);
  }
}

/**
 * Called when the live build is the newest commit on main: published edits
 * are now in the built pages, so their rows (and pictures) go.
 */
export async function settleLive(env: Env) {
  const { results } = await env.DB.prepare(
    'DELETE FROM live_edits WHERE published_sha IS NOT NULL RETURNING kind, value',
  ).all<{ kind: Kind; value: string }>();
  if (!results.length) return;
  cache = undefined;
  await dropImages(
    env,
    results.filter((row) => row.kind === 'image').map((row) => row.value),
  );
}

/** /api/live*: owner session only; writes are same-origin (index.ts). */
export async function live(request: Request, env: Env, path: string) {
  if (!path.startsWith('/api/live')) return null;
  if (path.startsWith('/api/live/image/') && request.method === 'GET')
    return liveImage(env, path.slice('/api/live/image/'.length));
  const user = await currentUser(request, env);
  if (user?.role !== 'owner') return json({ error: 'forbidden' }, 403);
  if (path === '/api/live' && request.method === 'GET')
    return json(await pending(env));
  if (path === '/api/live' && request.method === 'POST')
    return saveText(request, env);
  if (path === '/api/live/image' && request.method === 'POST')
    return saveImage(request, env);
  if (path === '/api/live/discard' && request.method === 'POST')
    return discard(request, env);
  if (path === '/api/live/publish' && request.method === 'POST')
    return publish(env);
  return json({ error: 'not_found' }, 404);
}

// Owner API (/api/live): save a text or a picture, list what is pending, discard.

import { sniff } from '../../community/files';
import { type Env, json, randomToken, readJson } from '../../env';
import {
  cleanText,
  type Field,
  IMAGE_PREFIX,
  type Kind,
  MAX_IMAGE,
  otherLanguage,
  parseKey,
} from './fields';
import { forgetEdits, imageUrl } from './show';

function upsert(env: Env, field: Field, kind: Kind, value: string) {
  return env.DB.prepare(
    `INSERT INTO live_edits (file, path, kind, value) VALUES (?, ?, ?, ?)
     ON CONFLICT (file, path) DO UPDATE SET kind = excluded.kind,
       value = excluded.value, published_sha = NULL,
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`,
  ).bind(field.file, field.path, kind, value);
}

/** Removes uploaded pictures that no edit points at any more. */
export async function dropImages(env: Env, keys: string[]) {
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

export async function pending(env: Env) {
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

export async function saveText(request: Request, env: Env) {
  const body = await readJson(request);
  const field = parseKey(body?.key, 'text');
  const value = cleanText(body?.value);
  if (!field || !value) return json({ error: 'invalid' }, 400);
  await upsert(env, field, 'text', value).run();
  forgetEdits();
  return json({ status: 'saved', ...(await pending(env)) });
}

export async function saveImage(request: Request, env: Env) {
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
  forgetEdits();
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
  forgetEdits();
  await dropImages(
    env,
    rows.filter((row) => row.kind === 'image').map((row) => row.value),
  );
  return rows.length;
}

export async function discard(request: Request, env: Env) {
  const body = await readJson(request);
  const key = body?.key;
  if (key !== undefined && typeof key !== 'string')
    return json({ error: 'invalid' }, 400);
  const count = await discardEdits(env, { key });
  if (count === null) return json({ error: 'invalid' }, 400);
  return json({ status: 'discarded', ...(await pending(env)) });
}

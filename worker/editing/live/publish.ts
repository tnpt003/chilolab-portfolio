// Publishing: every pending edit written into the content files with one commit on
// main; the rows go once the live build includes it.

import { type Env, json } from '../../env';
import {
  type Addition,
  commit,
  headSha,
  readText,
  RepoError,
  toBase64,
  utf8,
} from '../repo';
import {
  ASSET_DIR,
  IMAGE_PREFIX,
  type Kind,
  LiveError,
  parseKey,
  setField,
} from './fields';
import { dropImages, pending } from './save';
import { forgetEdits } from './show';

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

export async function publish(env: Env) {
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
  forgetEdits();
  await dropImages(
    env,
    results.filter((row) => row.kind === 'image').map((row) => row.value),
  );
}

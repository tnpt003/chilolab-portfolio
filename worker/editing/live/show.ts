// Serving pages with the edits: edits are read from D1 (cached for a few
// seconds) and written into the HTML.

import { ADMIN_HINT, readCookie } from '../../account/session';
import { baseHeaders, type Env, json } from '../../env';
import { IMAGE_PREFIX, type Kind } from './fields';

type Edit = { kind: Kind; value: string };
let cache: { at: number; edits: Map<string, Edit> } | undefined;
/** Forget the cached edits, so the next page shows a change at once. */
export function forgetEdits() {
  cache = undefined;
}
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

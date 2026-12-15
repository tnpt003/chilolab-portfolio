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

import { currentUser } from '../account/session';
import { type Env, json } from '../env';
import { publish } from './live/publish';
import { discard, pending, saveImage, saveText } from './live/save';
import { liveImage } from './live/show';
export {
  MAX_IMAGE,
  type Kind,
  parseKey,
  otherLanguage,
  LiveError,
  setField,
} from './live/fields';
export { imageUrl, withLive, liveImage } from './live/show';
export { discardEdits } from './live/save';
export { relativePath, publishEdits, settleLive } from './live/publish';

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

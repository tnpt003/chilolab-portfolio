// Threaded comments, one reply level (like YouTube). A project page shows the
// comments of every version plus its own; a version page shows only its own.
// 10 threads per page. Deleting a comment that still has replies keeps a
// text-less placeholder so the thread stays readable; otherwise it is removed.

import { type Env, json } from '../env';
import { list } from './comments/list';
import { type Allowed } from './comments/shared';
import { approve, create, destroy, edit } from './comments/write';
export { PAGE_SIZE, type Allowed } from './comments/shared';
export { removeComment, deleteUserComments } from './comments/remove';

/** Handles /api/comments and /api/comments/:id. Returns null otherwise. */
export function comments(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  path: string,
  allowed: Allowed,
) {
  if (path === '/api/comments') {
    if (request.method === 'GET') return list(request, env, allowed);
    if (request.method === 'POST') return create(request, env, ctx, allowed);
    return json({ error: 'method_not_allowed' }, 405);
  }
  const match = /^\/api\/comments\/(\d{1,12})(\/approve)?$/.exec(path);
  if (!match) return null;
  const id = Number(match[1]);
  if (match[2])
    return request.method === 'POST'
      ? approve(request, env, id)
      : json({ error: 'method_not_allowed' }, 405);
  if (request.method === 'PATCH') return edit(request, env, ctx, id);
  if (request.method === 'DELETE') return destroy(request, env, id);
  return json({ error: 'method_not_allowed' }, 405);
}

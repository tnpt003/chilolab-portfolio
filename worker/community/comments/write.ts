// Writing comments: create, edit, delete your own, and owner approval.

import { currentUser } from '../../account/session';
import { COMMENT_MAX, getSettings } from '../../admin/settings';
import {
  asLocale,
  type Env,
  json,
  readJson,
  text,
  underLimit,
} from '../../env';
import { notifyHeld } from '../../services/mail';
import { moderate } from '../moderation';
import { removeComment } from './remove';
import { type Allowed, limitError, type Row, serialize } from './shared';

export async function create(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  allowed: Allowed,
) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'unauthenticated' }, 401);
  const settings = await getSettings(env);
  if (!settings.commentsOpen && user.role !== 'owner')
    return json({ error: 'closed' }, 403);
  if (!(await underLimit(env, `user:${user.id}`)))
    return json({ error: 'rate_limited' }, 429);
  const body = await readJson(request);
  const message = text(body?.body, 1, COMMENT_MAX);
  const locale = asLocale(body?.locale);
  const project = String(body?.project ?? '');
  let version =
    typeof body?.version === 'string' && body.version ? body.version : null;
  let parentId: number | null = null;
  if (!message || !locale) return json({ error: 'invalid' }, 400);
  if (user.role !== 'owner') {
    const limited = await limitError(env, settings, user.id, message, true);
    if (limited) return limited;
  }

  if (body?.parentId !== undefined && body.parentId !== null) {
    const parent = await env.DB.prepare(
      'SELECT id, parent_id, project, version, status FROM comments WHERE id = ?',
    )
      .bind(Number(body.parentId))
      .first<{
        id: number;
        parent_id: number | null;
        project: string;
        version: string | null;
        status: string;
      }>();
    if (!parent || parent.project !== project)
      return json({ error: 'invalid' }, 400);
    const top = parent.parent_id
      ? await env.DB.prepare(
          'SELECT id, version, status FROM comments WHERE id = ?',
        )
          .bind(parent.parent_id)
          .first<{ id: number; version: string | null; status: string }>()
      : parent;
    if (!top || top.status !== 'published' || parent.status !== 'published')
      return json({ error: 'invalid' }, 400);
    parentId = top.id;
    version = top.version;
  } else if (!(await allowed(project, version)))
    return json({ error: 'invalid' }, 400);

  const verdict =
    user.role === 'owner'
      ? ({ held: false, reason: null } as const)
      : await moderate(env, message, settings);
  const row = await env.DB.prepare(
    `INSERT INTO comments (project, version, parent_id, user_id, body, locale, status, moderation_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
  )
    .bind(
      project,
      version,
      parentId,
      user.id,
      message,
      locale,
      verdict.held ? 'held' : 'published',
      verdict.reason,
    )
    .first<Row>();
  if (verdict.held && settings.notifyHeld)
    ctx.waitUntil(
      notifyHeld(env, new URL(request.url).origin, {
        project,
        version,
        author: user.displayName,
        body: message,
        reason: verdict.reason,
      }).catch((error) => console.error('notify failed', error)),
    );
  return json(
    {
      comment: serialize(
        { ...row!, display_name: user.displayName, author_role: user.role },
        user.id,
      ),
    },
    201,
  );
}

export async function edit(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  id: number,
) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'unauthenticated' }, 401);
  if (!(await underLimit(env, `user:${user.id}`)))
    return json({ error: 'rate_limited' }, 429);
  const message = text((await readJson(request))?.body, 1, COMMENT_MAX);
  if (!message) return json({ error: 'invalid' }, 400);
  const settings = await getSettings(env);
  if (!settings.commentsOpen && user.role !== 'owner')
    return json({ error: 'closed' }, 403);
  if (user.role !== 'owner') {
    const limited = await limitError(env, settings, user.id, message, false);
    if (limited) return limited;
  }
  const row = await env.DB.prepare(
    'SELECT user_id, status FROM comments WHERE id = ?',
  )
    .bind(id)
    .first<{ user_id: number | null; status: string }>();
  if (
    !row ||
    row.user_id !== user.id ||
    !['published', 'held'].includes(row.status)
  )
    return json({ error: 'not_found' }, 404);
  const verdict =
    user.role === 'owner'
      ? ({ held: false, reason: null } as const)
      : await moderate(env, message, settings);
  const updated = await env.DB.prepare(
    `UPDATE comments SET body = ?, status = ?, moderation_reason = ?, edited_at = ?
     WHERE id = ? RETURNING *`,
  )
    .bind(
      message,
      verdict.held ? 'held' : 'published',
      verdict.reason,
      new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
      id,
    )
    .first<Row>();
  if (verdict.held && updated && settings.notifyHeld)
    ctx.waitUntil(
      notifyHeld(env, new URL(request.url).origin, {
        project: updated.project,
        version: updated.version,
        author: user.displayName,
        body: message,
        reason: verdict.reason,
      }).catch((error) => console.error('notify failed', error)),
    );
  return json({
    comment: serialize(
      { ...updated!, display_name: user.displayName, author_role: user.role },
      user.id,
    ),
  });
}

export async function destroy(request: Request, env: Env, id: number) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'unauthenticated' }, 401);
  const row = await env.DB.prepare(
    'SELECT user_id, status FROM comments WHERE id = ?',
  )
    .bind(id)
    .first<{ user_id: number | null; status: string }>();
  const own = row?.user_id === user.id;
  if (
    !row ||
    (!own && user.role !== 'owner') ||
    !['published', 'held'].includes(row.status)
  )
    return json({ error: 'not_found' }, 404);
  await removeComment(env, id, own ? 'deleted' : 'removed');
  return json({ status: own ? 'deleted' : 'removed' });
}

/** Owner only: publish a comment that moderation held back. */
export async function approve(request: Request, env: Env, id: number) {
  const user = await currentUser(request, env);
  if (user?.role !== 'owner') return json({ error: 'not_found' }, 404);
  await env.DB.prepare(
    `UPDATE comments SET status = 'published', moderation_reason = NULL
     WHERE id = ? AND status = 'held'`,
  )
    .bind(id)
    .run();
  return json({ status: 'published' });
}

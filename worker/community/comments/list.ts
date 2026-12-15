// Reading a page of comment threads (GET /api/comments).

import { currentUser } from '../../account/session';
import { COMMENT_MAX, getSettings } from '../../admin/settings';
import { type Env, json } from '../../env';
import {
  type Allowed,
  MAX_REPLIES,
  PAGE_SIZE,
  placeholders,
  type Row,
  serialize,
} from './shared';

export async function list(request: Request, env: Env, allowed: Allowed) {
  const url = new URL(request.url);
  const project = url.searchParams.get('project') ?? '';
  const version = url.searchParams.get('version') || null;
  if (!(await allowed(project, version)))
    return json({ error: 'unknown_project' }, 404);
  const page = Math.max(
    1,
    Math.min(1000, Number(url.searchParams.get('page')) || 1),
  );
  const [user, settings] = await Promise.all([
    currentUser(request, env),
    getSettings(env),
  ]);
  const me = user?.id ?? -1;
  // The owner also sees held comments, to approve or remove them in place.
  const mod = user?.role === 'owner' ? 1 : 0;

  const scope = version ? 'c.project = ? AND c.version = ?' : 'c.project = ?';
  const scopeArgs = version ? [project, version] : [project];
  const visibleReply = `(r.status = 'published' OR (r.status = 'held' AND (r.user_id = ? OR ? = 1)))`;
  const visibleThread = `c.parent_id IS NULL AND (
      c.status = 'published' OR (c.status = 'held' AND (c.user_id = ? OR ? = 1))
      OR (c.status IN ('deleted', 'removed') AND EXISTS (
        SELECT 1 FROM comments r WHERE r.parent_id = c.id AND ${visibleReply})))`;

  const [threads, count, total] = await env.DB.batch<Record<string, unknown>>([
    env.DB.prepare(
      `SELECT c.*, u.display_name, u.role AS author_role FROM comments c LEFT JOIN users u ON u.id = c.user_id
       WHERE ${scope} AND ${visibleThread}
       ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`,
    ).bind(...scopeArgs, me, mod, me, mod, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    env.DB.prepare(
      `SELECT COUNT(*) AS n FROM comments c WHERE ${scope} AND ${visibleThread}`,
    ).bind(...scopeArgs, me, mod, me, mod),
    env.DB.prepare(
      `SELECT COUNT(*) AS n FROM comments c WHERE ${scope} AND c.status = 'published'`,
    ).bind(...scopeArgs),
  ]);

  const rows = threads.results as unknown as Row[];
  const ids = rows.map((row) => row.id);
  const replies = ids.length
    ? (
        await env.DB.prepare(
          `SELECT r.*, u.display_name, u.role AS author_role FROM comments r LEFT JOIN users u ON u.id = r.user_id
           WHERE r.parent_id IN (${placeholders(ids.length)}) AND ${visibleReply}
           ORDER BY r.created_at, r.id`,
        )
          .bind(...ids, me, mod)
          .all<Row>()
      ).results
    : [];

  const threadCount = Number(count.results[0]?.n ?? 0);
  return json({
    page,
    pages: Math.max(1, Math.ceil(threadCount / PAGE_SIZE)),
    threads: threadCount,
    total: Number(total.results[0]?.n ?? 0),
    signedIn: me !== -1,
    moderator: mod === 1,
    open: settings.commentsOpen || mod === 1,
    maxLength: mod === 1 ? COMMENT_MAX : settings.commentMaxLength,
    comments: rows.map((row) => ({
      ...serialize(row, me, mod === 1),
      replies: replies
        .filter((reply) => reply.parent_id === row.id)
        .slice(0, MAX_REPLIES)
        .map((reply) => serialize(reply, me, mod === 1)),
    })),
  });
}

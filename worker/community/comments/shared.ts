// Pieces every comment handler uses: limits, how a comment row is sent to the page,
// rate limits and pruning empty placeholders.

import { type Settings } from '../../admin/settings';
import { type Env, json } from '../../env';

export const PAGE_SIZE = 10;
export const MAX_REPLIES = 50;

export type Row = {
  id: number;
  project: string;
  version: string | null;
  parent_id: number | null;
  user_id: number | null;
  author: string | null;
  display_name: string | null;
  author_role: 'member' | 'owner' | null;
  body: string;
  moderation_reason: string | null;
  status: 'published' | 'held' | 'deleted' | 'removed';
  created_at: string;
  edited_at: string | null;
};

export type Allowed = (
  project: string,
  version: string | null,
) => Promise<boolean>;

export function serialize(row: Row, me: number, moderator = false) {
  const visible = row.status === 'published' || row.status === 'held';
  return {
    id: row.id,
    author: visible ? (row.display_name ?? row.author ?? null) : null,
    owner: visible && row.author_role === 'owner',
    mine: row.user_id !== null && row.user_id === me,
    reason: moderator && row.status === 'held' ? row.moderation_reason : null,
    state: row.status,
    body: visible ? row.body : null,
    version: row.version,
    createdAt: row.created_at,
    editedAt: row.edited_at,
  };
}

/** Visitor limits from /admin/manage/settings; the owner is exempt. */
export async function limitError(
  env: Env,
  settings: Settings,
  userId: number,
  message: string,
  isNew: boolean,
) {
  if (message.length > settings.commentMaxLength)
    return json({ error: 'too_long', max: settings.commentMaxLength }, 400);
  if (isNew && settings.commentsPerHour > 0) {
    const since = new Date(Date.now() - 3600_000)
      .toISOString()
      .replace(/\.\d+Z$/, 'Z');
    const row = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created_at > ?',
    )
      .bind(userId, since)
      .first<{ n: number }>();
    if (Number(row?.n ?? 0) >= settings.commentsPerHour)
      return json({ error: 'hourly_limit' }, 429);
  }
  return null;
}

export const placeholders = (count: number) =>
  Array(count).fill('?').join(', ');

/** Removes deleted/removed placeholders that no longer have any replies. */
export async function prune(env: Env, ids: number[]) {
  if (!ids.length) return;
  await env.DB.prepare(
    `DELETE FROM comments WHERE id IN (${placeholders(ids.length)})
     AND status IN ('deleted', 'removed')
     AND NOT EXISTS (SELECT 1 FROM comments r WHERE r.parent_id = comments.id)`,
  )
    .bind(...ids)
    .run();
}

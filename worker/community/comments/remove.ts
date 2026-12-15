// Removing comments, used by the admin panel and when an account is deleted.

import { type Env } from '../../env';
import { prune } from './shared';

/** Author delete ('deleted') or owner delete ('removed'). */
export async function removeComment(
  env: Env,
  id: number,
  status: 'deleted' | 'removed',
) {
  const row = await env.DB.prepare(
    `SELECT id, parent_id, (SELECT COUNT(*) FROM comments r WHERE r.parent_id = c.id) AS replies
     FROM comments c WHERE id = ?`,
  )
    .bind(id)
    .first<{ id: number; parent_id: number | null; replies: number }>();
  if (!row) return;
  if (row.replies > 0)
    await env.DB.prepare(
      `UPDATE comments SET status = ?, body = '', moderation_reason = NULL, edited_at = NULL
       WHERE id = ?`,
    )
      .bind(status, id)
      .run();
  else {
    await env.DB.prepare('DELETE FROM comments WHERE id = ?').bind(id).run();
    if (row.parent_id) await prune(env, [row.parent_id]);
  }
}

/** Account deletion: drop the user's text everywhere, keep others' threads. */
export async function deleteUserComments(env: Env, userId: number) {
  const { results: replies } = await env.DB.prepare(
    'SELECT DISTINCT parent_id FROM comments WHERE user_id = ? AND parent_id IS NOT NULL',
  )
    .bind(userId)
    .all<{ parent_id: number }>();
  await env.DB.batch([
    env.DB.prepare(
      'DELETE FROM comments WHERE user_id = ? AND parent_id IS NOT NULL',
    ).bind(userId),
    env.DB.prepare(
      `UPDATE comments SET status = 'deleted', body = '', user_id = NULL, author = NULL,
         moderation_reason = NULL, edited_at = NULL
       WHERE user_id = ? AND parent_id IS NULL
         AND EXISTS (SELECT 1 FROM comments r WHERE r.parent_id = comments.id)`,
    ).bind(userId),
    env.DB.prepare(
      'DELETE FROM comments WHERE user_id = ? AND parent_id IS NULL',
    ).bind(userId),
  ]);
  await prune(
    env,
    replies.map(({ parent_id }) => parent_id),
  );
}

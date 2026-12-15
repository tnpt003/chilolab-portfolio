// Every change the owner can make from the panel: one entry per operation.

import { deleteUserComments, removeComment } from '../../community/comments';
import { deleteUpload } from '../../community/files';
import { type Env } from '../../env';
import { type Admin } from '../manage-ui';
import { stamp } from './shared';

type Op = {
  label: string;
  /** Asks "are you sure?" first. */
  destructive?: boolean;
  /** May be applied to several ticked rows at once. */
  bulk?: boolean;
  /** Returns a short description for the log, or null when nothing changed. */
  run: (env: Env, id: number, admin: Admin) => Promise<string | null>;
};

const setFeedback =
  (status: 'new' | 'progress' | 'done') => async (env: Env, id: number) => {
    const done = await env.DB.prepare(
      'UPDATE feedback SET status = ? WHERE id = ? AND status <> ?',
    )
      .bind(status, id, status)
      .run();
    return done.meta.changes ? `góp ý #${id}` : null;
  };

const setCrash = (status: 'new' | 'done') => async (env: Env, id: number) => {
  const done = await env.DB.prepare(
    'UPDATE crash_reports SET status = ? WHERE id = ? AND status <> ?',
  )
    .bind(status, id, status)
    .run();
  return done.meta.changes ? `báo lỗi #${id}` : null;
};

export const ops: Record<string, Op> = {
  'notice-stop': {
    label: 'Dừng gửi email bản mới',
    run: async (env, id) => {
      const row = await env.DB.prepare(
        `UPDATE release_notices SET finished_at = ? WHERE id = ? AND finished_at IS NULL
         RETURNING project, version`,
      )
        .bind(stamp(), id)
        .first<{ project: string; version: string }>();
      return row ? `${row.project} v${row.version}` : null;
    },
  },
  'crash-done': { label: 'Đánh dấu đã xem', bulk: true, run: setCrash('done') },
  'crash-new': { label: 'Đánh dấu chưa xem', bulk: true, run: setCrash('new') },
  'crash-delete': {
    label: 'Xóa vĩnh viễn báo lỗi',
    destructive: true,
    bulk: true,
    run: async (env, id) => {
      const done = await env.DB.prepare(
        'DELETE FROM crash_reports WHERE id = ?',
      )
        .bind(id)
        .run();
      return done.meta.changes ? `báo lỗi #${id}` : null;
    },
  },
  approve: {
    label: 'Cho hiện bình luận',
    bulk: true,
    run: async (env, id) => {
      const done = await env.DB.prepare(
        `UPDATE comments SET status = 'published', moderation_reason = NULL
         WHERE id = ? AND status = 'held'`,
      )
        .bind(id)
        .run();
      return done.meta.changes ? `bình luận #${id}` : null;
    },
  },
  remove: {
    label: 'Gỡ bình luận',
    destructive: true,
    bulk: true,
    run: async (env, id) => {
      const row = await env.DB.prepare(
        `SELECT status, substr(body, 1, 120) AS body FROM comments WHERE id = ?`,
      )
        .bind(id)
        .first<{ status: string; body: string }>();
      if (!row || !['published', 'held'].includes(row.status)) return null;
      await removeComment(env, id, 'removed');
      return `bình luận #${id}: ${row.body}`;
    },
  },
  'fb-new': { label: 'Mở lại góp ý', bulk: true, run: setFeedback('new') },
  'fb-progress': {
    label: 'Chuyển góp ý sang đang xử lý',
    bulk: true,
    run: setFeedback('progress'),
  },
  'fb-done': {
    label: 'Đánh dấu góp ý đã xử lý',
    bulk: true,
    run: setFeedback('done'),
  },
  'fb-delete': {
    label: 'Xóa vĩnh viễn góp ý',
    destructive: true,
    bulk: true,
    run: async (env, id) => {
      const row = await env.DB.prepare(
        'DELETE FROM feedback WHERE id = ? RETURNING file_key',
      )
        .bind(id)
        .first<{ file_key: string | null }>();
      if (!row) return null;
      await deleteUpload(env, row.file_key);
      return `góp ý #${id}`;
    },
  },
  'user-signout': {
    label: 'Đăng xuất khỏi mọi thiết bị',
    run: async (env, id, admin) => {
      if (id === admin.userId) return null;
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?')
        .bind(id)
        .run();
      return `tài khoản #${id}`;
    },
  },
  'user-block': {
    label: 'Khóa tài khoản',
    destructive: true,
    run: async (env, id) => {
      const [done] = await env.DB.batch([
        env.DB.prepare(
          `UPDATE users SET blocked_at = ? WHERE id = ? AND role <> 'owner' AND blocked_at IS NULL`,
        ).bind(stamp(), id),
        env.DB.prepare(
          `DELETE FROM sessions WHERE user_id = ? AND user_id IN (SELECT id FROM users WHERE role <> 'owner')`,
        ).bind(id),
      ]);
      return done!.meta.changes ? `tài khoản #${id}` : null;
    },
  },
  'user-unblock': {
    label: 'Mở khóa tài khoản',
    run: async (env, id) => {
      const done = await env.DB.prepare(
        'UPDATE users SET blocked_at = NULL WHERE id = ? AND blocked_at IS NOT NULL',
      )
        .bind(id)
        .run();
      return done.meta.changes ? `tài khoản #${id}` : null;
    },
  },
  'user-delete': {
    label: 'Xóa vĩnh viễn tài khoản',
    destructive: true,
    run: async (env, id) => {
      // Owner accounts cannot be deleted here, so the panel never locks itself out.
      const target = await env.DB.prepare(
        'SELECT role, email FROM users WHERE id = ?',
      )
        .bind(id)
        .first<{ role: string; email: string }>();
      if (!target || target.role === 'owner') return null;
      await deleteUserComments(env, id);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id),
        env.DB.prepare('DELETE FROM subscriptions WHERE user_id = ?').bind(id),
        env.DB.prepare('DELETE FROM notice_deliveries WHERE user_id = ?').bind(
          id,
        ),
        env.DB.prepare(
          'UPDATE feedback SET user_id = NULL WHERE user_id = ?',
        ).bind(id),
        env.DB.prepare(
          `DELETE FROM users WHERE id = ? AND role <> 'owner'`,
        ).bind(id),
      ]);
      return `tài khoản #${id}`;
    },
  },
};

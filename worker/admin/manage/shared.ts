// Pieces every admin page uses: the admin log, comment rows and the menu badges.

import { type Env } from '../../env';
import {
  type Admin,
  type Badges,
  button,
  checkbox,
  escape,
  reasons,
  type Row,
  when,
} from '../manage-ui';

export const stamp = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');

export const actionLabels: Record<string, string> = {
  approve: 'Cho hiện bình luận',
  remove: 'Gỡ bình luận',
  reply: 'Trả lời bình luận',
  'fb-new': 'Góp ý → chưa xử lý',
  'fb-progress': 'Góp ý → đang xử lý',
  'fb-done': 'Góp ý → đã xử lý',
  'fb-delete': 'Xóa góp ý',
  note: 'Ghi chú góp ý',
  'user-signout': 'Đăng xuất người dùng',
  'user-block': 'Khóa tài khoản',
  'user-unblock': 'Mở khóa tài khoản',
  'user-delete': 'Xóa tài khoản',
  'notice-send': 'Gửi email báo bản mới',
  'notice-stop': 'Dừng gửi email bản mới',
  'crash-done': 'Báo lỗi app → đã xem',
  'crash-new': 'Báo lỗi app → chưa xem',
  'crash-delete': 'Xóa báo lỗi app',
  settings: 'Đổi cài đặt',
  export: 'Xuất CSV',
  'content-publish': 'Xuất bản chỗ sửa trên trang',
  'content-discard': 'Bỏ chỗ sửa trên trang',
  'block-add': 'Thêm khối nội dung',
  'block-move': 'Đổi vị trí khối',
  'block-delete': 'Xóa khối nội dung',
  'media-upload': 'Tải ảnh lên thư viện',
};

export async function log(
  env: Env,
  admin: Admin,
  action: string,
  target: string,
  detail = '',
) {
  try {
    await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO admin_log (actor, action, target, detail) VALUES (?, ?, ?, ?)',
      ).bind(admin.name, action, target, detail.slice(0, 500)),
      env.DB.prepare(
        `DELETE FROM admin_log WHERE at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-365 days')`,
      ),
    ]);
  } catch (error) {
    // Before migration 0006 the table does not exist; the action still ran.
    console.error('admin_log', error);
  }
}

export const commentSelect = `SELECT c.*, u.display_name, u.email, u.role AS author_role
  FROM comments c LEFT JOIN users u ON u.id = c.user_id`;

export function where(row: Row) {
  const target = row.version
    ? `/${row.project}/versions/${row.version}`
    : `/${row.project}`;
  return `<a href="${escape(target)}#comments">${escape(row.project)}${row.version ? ` v${escape(row.version)}` : ''}</a>${row.parent_id ? '<br><small>trả lời</small>' : ''}`;
}

export function who(row: Row) {
  if (!row.display_name) return escape(row.author ?? '—');
  const name = row.user_id
    ? `<a href="/admin/manage/users/${escape(row.user_id)}">${escape(row.display_name)}</a>`
    : escape(row.display_name);
  return `${name}${row.author_role === 'owner' ? ' <span class="tag ok">Tác giả</span>' : ''}<br><small>${escape(row.email)}</small>`;
}

export const reasonTag = (row: Row) =>
  row.moderation_reason
    ? `<span class="tag">${escape(reasons[String(row.moderation_reason)] ?? row.moderation_reason)}</span> `
    : '';

export function commentRow(row: Row, pick = true) {
  const held = row.status === 'held';
  const ops =
    (held ? button(`approve:${row.id}`, 'Cho hiện') : '') +
    `<a class="button-link ghost" href="/admin/manage/comments/${escape(row.id)}">Luồng / trả lời</a>` +
    button(`remove:${row.id}`, 'Gỡ…', 'danger');
  return `<tr${held ? ' class="held"' : ''}>${pick ? `<td class="pick">${checkbox(row.id, `Chọn bình luận #${row.id}`)}</td>` : ''}<td>${held ? '<span class="tag warn">Bị giữ</span><br>' : ''}${when(row.created_at)}${row.edited_at ? '<br><small>đã sửa</small>' : ''}</td><td>${where(row)}</td><td>${who(row)}</td><td class="body">${reasonTag(row)}${escape(row.body)}</td><td class="ops">${ops}</td></tr>`;
}

export const commentHeadings = (pick = true) => [
  ...(pick ? ['<span class="sr-only">Chọn</span>'] : []),
  'Thời gian',
  'Ở đâu',
  'Người viết',
  'Nội dung (lý do)',
  '',
];

export async function badges(env: Env): Promise<Badges> {
  const row = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM comments WHERE status = 'held') AS held,
            (SELECT COUNT(*) FROM feedback WHERE status = 'new') AS newFeedback`,
  ).first<Badges>();
  // Before migration 0007 the table is missing; the panel still opens.
  const crashes = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM crash_reports WHERE status = 'new'",
  )
    .first<{ n: number }>()
    .catch(() => null);
  return {
    held: Number(row?.held ?? 0),
    newFeedback: Number(row?.newFeedback ?? 0),
    newCrashes: Number(crashes?.n ?? 0),
  };
}

export const count = (rows: Row[], key: string, field = 'status') =>
  Number(rows.find((row) => row[field] === key)?.n ?? 0);

// Accounts list and one account (/admin/manage/users).

import { type Env } from '../../env';
import {
  type Admin,
  button,
  escape,
  feedbackStates,
  filters,
  formStart,
  kinds,
  pageNumber,
  pager,
  PER_PAGE,
  query,
  type Row,
  searchField,
  table,
  tabs,
  when,
} from '../manage-ui';
import { commentHeadings, commentRow, commentSelect, count } from './shared';

export async function usersPage(env: Env, url: URL) {
  const page = pageNumber(url);
  const q = query(url);
  const state =
    ['all', 'blocked'].find(
      (value) => value === url.searchParams.get('state'),
    ) ?? 'all';
  const parts: string[] = [];
  const args: string[] = [];
  if (q) {
    parts.push(
      '(instr(lower(u.email), lower(?)) > 0 OR instr(lower(u.display_name), lower(?)) > 0)',
    );
    args.push(q, q);
  }
  if (state === 'blocked') parts.push('u.blocked_at IS NOT NULL');
  const filter = parts.length ? `WHERE ${parts.join(' AND ')}` : '';
  const [rows, total, blocked] = await env.DB.batch<Row>([
    env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.role, u.blocked_at, u.google_sub IS NOT NULL AS google,
              u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id AND c.status IN ('published', 'held')) AS comments
       FROM users u ${filter}
       ORDER BY u.role = 'owner' DESC, u.created_at DESC LIMIT ? OFFSET ?`,
    ).bind(...args, PER_PAGE, (page - 1) * PER_PAGE),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM users u ${filter}`).bind(...args),
    env.DB.prepare(
      'SELECT COUNT(*) AS n, (SELECT COUNT(*) FROM users) AS everyone FROM users WHERE blocked_at IS NOT NULL',
    ),
  ]);
  const body = rows.results.map(
    (row) =>
      `<tr><td><a href="/admin/manage/users/${escape(row.id)}">${escape(row.display_name)}</a><br><small>${escape(row.email)}</small></td><td>${row.role === 'owner' ? '<span class="tag ok">Chủ site</span>' : 'Thành viên'}${row.blocked_at ? ' <span class="tag">Đã khóa</span>' : ''}</td><td>${row.google ? 'Google' : 'Mã email'}</td><td>${when(row.created_at)}</td><td>${when(row.last_login_at)}</td><td>${escape(row.comments)}</td><td class="ops"><a class="button-link ghost" href="/admin/manage/users/${escape(row.id)}">Chi tiết</a></td></tr>`,
  );
  const b = blocked.results[0] ?? {};
  return `<h1>Người dùng</h1>
<p class="intro">Tài khoản tạo khi khách đăng nhập lần đầu (Google hoặc mã email). Mở một tài khoản để xem bình luận, góp ý, đăng xuất, khóa hoặc xóa. Quyền chủ site chỉ đặt được bằng SQL (xem <code>docs/data/DATABASE.md</code>).</p>
<div class="toolbar">${tabs(url, 'state', state, [
    ['all', 'Tất cả', Number(b.everyone ?? 0)],
    ['blocked', 'Đã khóa', Number(b.n ?? 0)],
  ])}${filters(url, ['state'], searchField(url, 'Tìm theo tên hoặc email…'))}</div>
${table(
  [
    'Tên / email',
    'Vai trò',
    'Đăng nhập bằng',
    'Tạo lúc',
    'Lần đăng nhập cuối',
    'Bình luận',
    '',
  ],
  body,
  q ? 'Không tìm thấy tài khoản nào.' : 'Chưa có tài khoản nào ở mục này.',
)}
${pager(url, page, Number(total.results[0]?.n ?? 0))}`;
}

export async function userPage(
  env: Env,
  id: number,
  back: string,
  admin: Admin,
) {
  const user = await env.DB.prepare(
    `SELECT u.*, u.google_sub IS NOT NULL AS google,
       (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) AS sessions
     FROM users u WHERE u.id = ?`,
  )
    .bind(id)
    .first<Row>();
  if (!user) return null;
  const [comments, feedback, counts] = await env.DB.batch<Row>([
    env.DB.prepare(
      `${commentSelect} WHERE c.user_id = ? AND c.status IN ('published', 'held') ORDER BY c.created_at DESC LIMIT 50`,
    ).bind(id),
    env.DB.prepare(
      'SELECT * FROM feedback WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
    ).bind(id),
    env.DB.prepare(
      `SELECT status, COUNT(*) AS n FROM comments WHERE user_id = ? GROUP BY status`,
    ).bind(id),
  ]);
  const owner = user.role === 'owner';
  const self = admin.userId === id;
  const ops = [
    !self && Number(user.sessions) > 0
      ? button(`user-signout:${id}`, 'Đăng xuất mọi thiết bị', 'ghost')
      : '',
    !owner && !user.blocked_at
      ? button(`user-block:${id}`, 'Khóa tài khoản…', 'danger')
      : '',
    !owner && user.blocked_at ? button(`user-unblock:${id}`, 'Mở khóa') : '',
    !owner ? button(`user-delete:${id}`, 'Xóa vĩnh viễn…', 'danger') : '',
  ].join('');
  return `<p><a href="/admin/manage/users">← Người dùng</a></p>
<h1>${escape(user.display_name)}</h1>
${user.blocked_at ? `<div class="notice danger"><p>Tài khoản bị khóa từ ${when(user.blocked_at)}: không đăng nhập hay bình luận được. Bình luận cũ vẫn giữ nguyên.</p></div>` : ''}
<div class="columns">
<section class="box"><h2>Thông tin</h2><dl class="facts">
<dt>Email</dt><dd>${escape(user.email)}</dd>
<dt>Vai trò</dt><dd>${owner ? '<span class="tag ok">Chủ site</span>' : 'Thành viên'}${self ? ' <small>(bạn)</small>' : ''}</dd>
<dt>Đăng nhập bằng</dt><dd>${user.google ? 'Google' : 'Mã email'}</dd>
<dt>Tạo lúc</dt><dd>${when(user.created_at)}</dd>
<dt>Đăng nhập cuối</dt><dd>${when(user.last_login_at)}</dd>
<dt>Phiên còn hạn</dt><dd>${escape(user.sessions)}</dd>
<dt>Bình luận</dt><dd>${count(counts.results, 'published')} đang hiện · ${count(counts.results, 'held')} bị giữ</dd>
</dl></section>
<section class="box"><h2>Thao tác</h2>${
    owner
      ? '<p class="muted">Tài khoản chủ site không khóa hay xóa được từ đây, để trang quản trị không tự khóa mình.</p>'
      : '<p class="hint">Khóa: không đăng nhập, không bình luận, mọi phiên bị đăng xuất; dữ liệu vẫn giữ và mở khóa được. Xóa: mất tài khoản và nội dung mọi bình luận của người này.</p>'
  }${formStart(back, 'user-ops')}${ops || '<p class="empty">Không có thao tác nào.</p>'}</form></section>
</div>
<section class="box"><h2>Bình luận gần đây</h2>${formStart(back)}${table(
    commentHeadings(false),
    comments.results.map((row) => commentRow(row, false)),
    'Người này chưa có bình luận nào.',
  )}</form></section>
<section class="box"><h2>Góp ý đã gửi khi đăng nhập</h2>${
    feedback.results.length
      ? `<ul class="list">${feedback.results.map((row) => `<li><strong>${escape(row.summary || kinds[String(row.kind)])}</strong> <small>· ${escape(row.project)} · ${feedbackStates[String(row.status)] ?? ''} · ${when(row.created_at)}</small></li>`).join('')}</ul>`
      : '<p class="empty">Không có góp ý nào gắn với tài khoản này.</p>'
  }</section>`;
}

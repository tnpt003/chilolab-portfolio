// Overview (/admin/manage), service status with sign-in counters, and the admin log.

import { type AuthEvent, authLabels } from '../../account/security';
import { type Env } from '../../env';
import { getStats } from '../../services/github';
import { mailEnabled } from '../../services/mail';
import {
  type Admin,
  barChart,
  button,
  escape,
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
  when,
} from '../manage-ui';
import { getSettings } from '../settings';
import {
  actionLabels,
  commentHeadings,
  commentRow,
  commentSelect,
} from './shared';

export async function dashboard(env: Env, ctx: ExecutionContext, back: string) {
  const [stats, held, feedback, daily] = await env.DB.batch<Row>([
    env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM users) AS users,
              (SELECT COUNT(*) FROM users WHERE created_at >= date('now', '-6 days')) AS newUsers,
              (SELECT COUNT(*) FROM comments WHERE status = 'published') AS published,
              (SELECT COUNT(*) FROM comments WHERE created_at >= date('now', '-6 days') AND status IN ('published', 'held')) AS newComments,
              (SELECT COUNT(*) FROM comments WHERE status = 'held') AS held,
              (SELECT COUNT(*) FROM feedback WHERE status = 'new') AS feedback,
              (SELECT COUNT(*) FROM feedback WHERE status = 'progress') AS progress,
              (SELECT COALESCE(SUM(count), 0) FROM downloads WHERE day >= date('now', '-29 days')) AS clicks`,
    ),
    env.DB.prepare(
      `${commentSelect} WHERE c.status = 'held' ORDER BY c.created_at LIMIT 5`,
    ),
    env.DB.prepare(
      `SELECT * FROM feedback WHERE status = 'new' ORDER BY created_at DESC LIMIT 5`,
    ),
    env.DB.prepare(
      `SELECT day, SUM(count) AS total FROM downloads WHERE day >= date('now', '-29 days') GROUP BY day`,
    ),
  ]);
  // admin_log arrives with migration 0006; the dashboard works without it.
  const recent = await env.DB.prepare(
    'SELECT * FROM admin_log ORDER BY id DESC LIMIT 6',
  )
    .all<Row>()
    .catch(() => ({ results: [] as Row[] }));
  const s = stats.results[0] ?? {};
  const github = await getStats('pet-desktop', ctx);
  const card = (
    label: string,
    value: unknown,
    href: string,
    note = '',
    alert = false,
  ) =>
    `<a class="card${alert ? ' alert' : ''}" href="${href}"><span class="value">${escape(value ?? 0)}</span><span class="label">${label}</span>${note ? `<small>${note}</small>` : ''}</a>`;
  const settings = await getSettings(env);
  const flags = [
    !settings.commentsOpen && 'Bình luận mới đang <strong>tắt</strong>.',
    settings.moderation === 'manual' &&
      'Mọi bình luận đang được <strong>giữ chờ duyệt</strong>.',
    !settings.feedbackOpen && 'Form góp ý đang <strong>tắt</strong>.',
    !settings.signups && 'Đang <strong>không nhận</strong> tài khoản mới.',
  ].filter(Boolean);
  return `<h1>Tổng quan</h1>
<p class="intro">Tình hình website và những việc đang chờ bạn.</p>
${flags.length ? `<div class="notice warn"><p>${flags.join(' ')} <a href="/admin/manage/settings">Đổi trong Cài đặt</a></p></div>` : ''}
<section class="cards" aria-label="Số liệu chính">
${card('Bình luận chờ duyệt', s.held, '/admin/manage/comments?status=held', '', Number(s.held) > 0)}
${card('Góp ý chưa xử lý', s.feedback, '/admin/manage/feedback', `${escape(s.progress ?? 0)} đang xử lý`, Number(s.feedback) > 0)}
${card('Bình luận đang hiện', s.published, '/admin/manage/comments?status=published', `+${escape(s.newComments ?? 0)} trong 7 ngày`)}
${card('Tài khoản khách', s.users, '/admin/manage/users', `+${escape(s.newUsers ?? 0)} trong 7 ngày`)}
${card('Lượt tải Desktop Pet', github ? github.total : '—', '/admin/manage/downloads', 'Theo GitHub Releases')}
${card('Lượt bấm tải (30 ngày)', s.clicks, '/admin/manage/downloads', 'Trên chilolab.com')}
</section>
<div class="columns">
<section class="box wide"><h2>Bình luận chờ duyệt</h2>${formStart(back, 'held')}${table(
    commentHeadings(false),
    held.results.map((row) => commentRow(row, false)),
    'Không có bình luận nào đang bị giữ.',
  )}</form><p><a href="/admin/manage/comments?status=held">Xem tất cả</a></p></section>
<section class="box"><h2>Góp ý mới</h2>${
    feedback.results.length
      ? `<ul class="list">${feedback.results.map((row) => `<li><strong>${escape(row.summary || kinds[String(row.kind)])}</strong> <small>· ${escape(row.project)} · ${when(row.created_at)}</small></li>`).join('')}</ul>`
      : '<p class="empty">Không có góp ý mới.</p>'
  }<p><a href="/admin/manage/feedback">Xem tất cả</a></p></section>
<section class="box"><h2>Lượt bấm tải trên site, 30 ngày</h2>${barChart(30, daily.results, 'Lượt bấm tải mỗi ngày')}</section>
<section class="box"><h2>Hoạt động quản trị gần đây</h2>${
    recent.results.length
      ? `<ul class="list">${recent.results.map((row) => `<li>${escape(actionLabels[String(row.action)] ?? row.action)} <small>· ${escape(row.target)} · ${when(row.at)}</small></li>`).join('')}</ul>`
      : '<p class="empty">Chưa có hoạt động nào.</p>'
  }<p><a href="/admin/manage/log">Xem nhật ký</a></p></section>
</div>`;
}

export async function logPage(env: Env, url: URL) {
  const page = pageNumber(url);
  const q = query(url);
  const filter = q
    ? 'WHERE instr(lower(action || target || detail), lower(?)) > 0'
    : '';
  const args = q ? [q] : [];
  const [rows, total] = await env.DB.batch<Row>([
    env.DB.prepare(
      `SELECT * FROM admin_log ${filter} ORDER BY id DESC LIMIT ? OFFSET ?`,
    ).bind(...args, PER_PAGE, (page - 1) * PER_PAGE),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM admin_log ${filter}`).bind(
      ...args,
    ),
  ]);
  return `<h1>Nhật ký quản trị</h1>
<p class="intro">Mọi thao tác trong trang này: ai làm, làm gì, lúc nào. Không lưu IP. Tự xóa sau một năm.</p>
<div class="toolbar"><span></span>${filters(url, [], searchField(url, 'Tìm trong nhật ký…'))}</div>
${table(
  ['Thời gian', 'Người làm', 'Thao tác', 'Đối tượng', 'Chi tiết'],
  rows.results.map(
    (row) =>
      `<tr><td>${when(row.at)}</td><td>${escape(row.actor)}</td><td>${escape(actionLabels[String(row.action)] ?? row.action)}</td><td>${escape(row.target)}</td><td class="body">${escape(row.detail)}</td></tr>`,
  ),
  'Chưa có hoạt động nào.',
)}
${pager(url, page, Number(total.results[0]?.n ?? 0))}`;
}

/** Sign-in counters (worker/account/security.ts) and this owner's sessions. */
export async function signInSection(env: Env, admin: Admin, back: string) {
  const [hours, sessions] = await env.DB.batch<Row>([
    env.DB.prepare(
      `SELECT kind,
              SUM(CASE WHEN hour >= ? THEN count ELSE 0 END) AS day,
              SUM(count) AS week,
              MAX(CASE WHEN hour >= ? THEN count ELSE 0 END) AS peak
         FROM auth_stats WHERE hour >= ? GROUP BY kind`,
    ).bind(
      new Date(Date.now() - 86400_000).toISOString().slice(0, 13),
      new Date(Date.now() - 86400_000).toISOString().slice(0, 13),
      new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 13),
    ),
    env.DB.prepare(
      'SELECT created_at, expires_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC',
    ).bind(admin.userId ?? -1),
  ]);
  const byKind = new Map(hours!.results.map((row) => [row.kind, row]));
  const rows = (Object.keys(authLabels) as AuthEvent[]).map((kind) => {
    const row = byKind.get(kind);
    return `<tr><td>${authLabels[kind]}</td><td>${escape(row?.day ?? 0)}</td><td>${escape(row?.peak ?? 0)}</td><td>${escape(row?.week ?? 0)}</td></tr>`;
  });
  const own = sessions!.results;
  return `<section class="box" id="auth"><h2>Đăng nhập</h2><p class="hint">Chỉ đếm theo giờ, không lưu email hay IP. Email báo chủ site khi một loại vượt ngưỡng trong một giờ (ví dụ 20 lần nhập sai mã).</p>${table(
    ['Sự kiện', '24 giờ qua', 'Cao nhất 1 giờ', '7 ngày qua'],
    rows,
    '',
  )}</section>
<section class="box" id="sessions"><h2>Phiên đăng nhập của bạn</h2>${
    admin.userId === null
      ? '<p class="hint">Đang mở bằng chế độ dev trên máy, không có phiên.</p>'
      : `<p>Tài khoản này đang đăng nhập ở <strong>${own.length}</strong> nơi (tính cả trình duyệt này). Mỗi phiên chủ site hết hạn sau 7 ngày.</p>${table(
          ['Bắt đầu', 'Hết hạn'],
          own.map(
            (row) =>
              `<tr><td>${when(row.created_at)}</td><td>${when(row.expires_at)}</td></tr>`,
          ),
          '',
        )}${own.length > 1 ? `${formStart(back, 'sessions-form')}${button('signout-others', 'Đăng xuất mọi thiết bị khác', 'danger')}</form>` : ''}`
  }</section>`;
}

export async function statusPage(env: Env, ctx: ExecutionContext) {
  const service = (ok: boolean, label: string, hint: string) =>
    `<tr><td>${label}</td><td>${ok ? '<span class="tag ok">Đã cấu hình</span>' : '<span class="tag">Chưa có</span>'}</td><td><small>${hint}</small></td></tr>`;
  const schema = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'settings') AS settings,
            (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'admin_log') AS adminLog,
            (SELECT COUNT(*) FROM pragma_table_info('users') WHERE name = 'blocked_at') AS blocked,
            (SELECT COUNT(*) FROM pragma_table_info('feedback') WHERE name = 'note') AS note,
            (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name IN ('subscriptions', 'release_notices', 'notice_deliveries', 'crash_reports')) AS phase2,
            (SELECT COUNT(*) FROM pragma_table_info('feedback') WHERE name = 'file_key') AS files,
            (SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'auth_stats') AS authStats`,
  ).first<Row>();
  const migrated = (value: unknown) => Number(value) > 0;
  const github = await getStats('pet-desktop', ctx);
  return `<h1>Tình trạng dịch vụ</h1>
<p class="intro">Chỉ đọc. Secret đặt bằng <code>npx wrangler secret put …</code> hoặc trong Cloudflare Dashboard, không lưu ở đây.</p>
<section class="box"><h2>Dịch vụ bên ngoài</h2>${table(
    ['Dịch vụ', 'Trạng thái', 'Ghi chú'],
    [
      service(
        Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
        'Đăng nhập Google',
        'GOOGLE_CLIENT_ID (vars) + GOOGLE_CLIENT_SECRET (secret)',
      ),
      service(
        mailEnabled(env),
        'Gửi email (Resend)',
        'RESEND_API_KEY (secret), người gửi MAIL_FROM',
      ),
      service(
        Boolean(env.TURNSTILE_SECRET),
        'Chống spam (Turnstile)',
        'TURNSTILE_SECRET (secret)',
      ),
      `<tr><td>Lượt tải GitHub</td><td>${github ? (github.stale ? '<span class="tag warn">Đang dùng số cũ</span>' : '<span class="tag ok">Hoạt động</span>') : '<span class="tag">Không lấy được</span>'}</td><td><small>API công khai của GitHub, không cần token; giới hạn 60 lượt/giờ nên có cache 1 phút.</small></td></tr>`,
    ],
    '',
  )}</section>
<section class="box"><h2>Cơ sở dữ liệu (D1)</h2>${table(
    ['Migration', 'Trạng thái'],
    [
      `<tr><td>0005 · Cài đặt site</td><td>${migrated(schema?.settings) ? '<span class="tag ok">Đã chạy</span>' : '<span class="tag">Chưa chạy</span>'}</td></tr>`,
      `<tr><td>0006 · Khóa tài khoản, ghi chú góp ý, nhật ký</td><td>${migrated(schema?.adminLog) && migrated(schema?.blocked) && migrated(schema?.note) ? '<span class="tag ok">Đã chạy</span>' : '<span class="tag">Chưa chạy</span>'}</td></tr>`,
      `<tr><td>0007 · Email bản mới, báo lỗi app</td><td>${Number(schema?.phase2) === 4 ? '<span class="tag ok">Đã chạy</span>' : '<span class="tag">Chưa chạy</span>'}</td></tr>`,
      `<tr><td>0008 · Ảnh đính kèm góp ý</td><td>${migrated(schema?.files) ? '<span class="tag ok">Đã chạy</span>' : '<span class="tag">Chưa chạy</span>'}</td></tr>`,
      `<tr><td>0009 · Số liệu đăng nhập</td><td>${migrated(schema?.authStats) ? '<span class="tag ok">Đã chạy</span>' : '<span class="tag">Chưa chạy</span>'}</td></tr>`,
    ],
    '',
  )}<p class="hint">Chưa chạy thì: <code>npm run db:migrate:remote</code>.</p></section>`;
}

import { ADMIN_HINT, cookie, endSession } from '../account/session';
import { serveUpload } from '../community/files';
import { type Env, sameOrigin } from '../env';
import { contentPage, libraryImage } from './manage-content';
import { crashesPage, releasesPage } from './manage-phase2';
import { type Admin, escape, htmlHeaders, layout } from './manage-ui';
import { commentsPage, threadPage } from './manage/comments';
import {
  dashboard,
  logPage,
  signInSection,
  statusPage,
} from './manage/dashboard';
import { downloadsPage } from './manage/downloads';
import { exportCsv } from './manage/export';
import { feedbackPage } from './manage/feedback';
import { notices, warnings } from './manage/notices';
import { post } from './manage/post';
import { settingsPage } from './manage/settings';
import { badges } from './manage/shared';
import { userPage, usersPage } from './manage/users';

// Owner admin panel at /admin/manage/*. index.ts lets a request in only after it
// confirms an owner account session (or the localhost dev bypass); anything
// else fails closed. The old /manage address redirects here.
// No JavaScript: every write is a same-origin POST, destructive operations
// ask for confirmation first, and each change is written to admin_log.

export type { Admin };

export async function manage(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  admin: Admin,
) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/admin/manage';
  // Lets the public site show the owner bar; /api/me still decides.
  const hint: Record<string, string> =
    admin.userId !== null
      ? {
          'Set-Cookie': `${ADMIN_HINT}=1; Path=/; Max-Age=${30 * 86400}; Secure; SameSite=Lax`,
        }
      : {};
  const render = async (
    title: string,
    content: string,
    notice = '',
    menuPath = path,
  ) =>
    new Response(
      layout(title, menuPath, admin, await badges(env), notice, content),
      { headers: { ...htmlHeaders, ...hint } },
    );

  if (path === '/admin/manage/logout') {
    if (request.method !== 'POST' || !sameOrigin(request))
      return new Response('Method not allowed', { status: 405 });
    const headers = new Headers({ Location: '/', 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', await endSession(request, env));
    headers.append(
      'Set-Cookie',
      cookie(ADMIN_HINT, '', 0).replace('; HttpOnly', ''),
    );
    return new Response(null, { status: 303, headers });
  }

  if (request.method === 'POST' && path === '/admin/manage') {
    const result = await post(request, env, ctx, admin);
    if (result instanceof Response) return result;
    return render(
      'Xác nhận',
      result.confirm,
      '',
      new URL(result.back, 'https://admin.invalid').pathname,
    );
  }
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response('Method not allowed', { status: 405 });

  const exportMatch = /^\/admin\/manage\/export\/([a-z]+)\.csv$/.exec(path);
  if (exportMatch) {
    const response = await exportCsv(env, exportMatch[1]!, admin);
    if (response) return response;
  }

  const file = /^\/admin\/manage\/files\/(\d{1,12})$/.exec(path);
  if (file) {
    const row = await env.DB.prepare(
      'SELECT file_key, file_type FROM feedback WHERE id = ?',
    )
      .bind(Number(file[1]))
      .first<{ file_key: string | null; file_type: string | null }>();
    return (
      (await serveUpload(env, row?.file_key, row?.file_type)) ??
      new Response('Not found', { status: 404, headers: htmlHeaders })
    );
  }

  if (path === '/admin/manage/content/media') return libraryImage(env, url);

  const back =
    path +
    url.search.replace(/([?&])notice=[^&]*&?/, '$1').replace(/[?&]$/, '');
  const detail = /^\/admin\/manage\/(comments|users)\/(\d{1,12})$/.exec(path);
  const pages: Record<string, [string, () => Promise<string | null>]> = {
    '/admin/manage': ['Tổng quan', () => dashboard(env, ctx, back)],
    '/admin/manage/comments': ['Bình luận', () => commentsPage(env, url, back)],
    '/admin/manage/feedback': ['Góp ý', () => feedbackPage(env, url, back)],
    '/admin/manage/downloads': ['Lượt tải', () => downloadsPage(env, ctx)],
    '/admin/manage/users': ['Người dùng', () => usersPage(env, url)],
    '/admin/manage/releases': ['Email bản mới', () => releasesPage(env, back)],
    '/admin/manage/content': ['Nội dung', () => contentPage(env, back)],
    '/admin/manage/crashes': ['Báo lỗi app', () => crashesPage(env, url, back)],
    '/admin/manage/settings': ['Cài đặt', () => settingsPage(env, url)],
    '/admin/manage/log': ['Nhật ký', () => logPage(env, url)],
    '/admin/manage/status': [
      'Tình trạng dịch vụ',
      async () =>
        (await statusPage(env, ctx)) +
        (await signInSection(env, admin, back).catch(
          () =>
            '<section class="box"><h2>Đăng nhập</h2><p class="hint">Chưa có số liệu: chạy migration 0009 (<code>npm run db:migrate:remote</code>).</p></section>',
        )),
    ],
  };
  const entry: [string, () => Promise<string | null>] | undefined = detail
    ? detail[1] === 'comments'
      ? [
          'Luồng bình luận',
          () => threadPage(env, Number(detail[2]), back, admin),
        ]
      : ['Người dùng', () => userPage(env, Number(detail[2]), back, admin)]
    : pages[path];
  const notFound = () =>
    new Response('Not found', { status: 404, headers: htmlHeaders });
  if (!entry) return notFound();

  let content: string | null;
  try {
    content = await entry[1]();
  } catch (error) {
    // Most often: the code is newer than the database (migration not run).
    console.error('manage page', path, error);
    content = `<h1>${escape(entry[0])}</h1><div class="notice danger"><p>Không tải được trang này. Nếu vừa cập nhật code, có thể database chưa chạy migration mới: <code>npm run db:migrate:remote</code>. Xem <a href="/admin/manage/status">Tình trạng dịch vụ</a>.</p></div>`;
  }
  if (content === null) {
    if (!detail) return notFound();
    // A stale link to a removed comment or a deleted account.
    const page = await render(
      entry[0],
      `<h1>Không tìm thấy</h1><p class="intro">Mục này không còn: đã bị gỡ hoặc xóa.</p><p><a class="button-link" href="/admin/manage/${detail[1]}">← Về danh sách</a></p>`,
    );
    return new Response(page.body, { status: 404, headers: page.headers });
  }

  const code = url.searchParams.get('notice') ?? '';
  const notice = notices[code]
    ? `<div class="notice${warnings.has(code) ? ' warn' : ''}" role="status"><p>${notices[code]}</p></div>`
    : '';
  return render(entry[0], content, notice);
}

// Private feedback list (/admin/manage/feedback).

import { type Env } from '../../env';
import {
  bulkBar,
  button,
  checkbox,
  escape,
  feedbackStates,
  filters,
  formStart,
  kinds,
  pageNumber,
  pager,
  PER_PAGE,
  type Row,
  select,
  table,
  tabs,
  when,
} from '../manage-ui';
import { count } from './shared';

export async function feedbackPage(env: Env, url: URL, back: string) {
  const status =
    ['new', 'progress', 'done', 'all'].find(
      (value) => value === url.searchParams.get('status'),
    ) ?? 'new';
  const page = pageNumber(url);
  const project = url.searchParams.get('project') ?? '';
  const kind = url.searchParams.get('kind') ?? '';
  const parts = [status === 'all' ? '1 = 1' : 'f.status = ?'];
  const args: string[] = status === 'all' ? [] : [status];
  if (project) {
    parts.push('f.project = ?');
    args.push(project);
  }
  if (kind && kinds[kind]) {
    parts.push('f.kind = ?');
    args.push(kind);
  }
  const filter = parts.join(' AND ');
  const [rows, total, groups, projects] = await env.DB.batch<Row>([
    env.DB.prepare(
      `SELECT f.*, u.display_name FROM feedback f LEFT JOIN users u ON u.id = f.user_id
       WHERE ${filter} ORDER BY f.created_at DESC LIMIT ? OFFSET ?`,
    ).bind(...args, PER_PAGE, (page - 1) * PER_PAGE),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM feedback f WHERE ${filter}`).bind(
      ...args,
    ),
    env.DB.prepare(
      `SELECT status, COUNT(*) AS n FROM feedback GROUP BY status`,
    ),
    env.DB.prepare(`SELECT DISTINCT project FROM feedback ORDER BY project`),
  ]);
  const body = rows.results.map((row) => {
    const moves = (['new', 'progress', 'done'] as const)
      .filter((state) => state !== row.status)
      .map((state) =>
        button(
          `fb-${state}:${row.id}`,
          state === 'new' ? 'Mở lại' : feedbackStates[state]!,
          state === 'done' ? '' : 'ghost',
        ),
      )
      .join('');
    const note = `<details class="note"><summary>${row.note ? 'Sửa ghi chú' : 'Thêm ghi chú'}</summary><label class="sr-only" for="note-${row.id}">Ghi chú nội bộ</label><textarea id="note-${row.id}" name="note-${row.id}" rows="3" maxlength="2000">${escape(row.note)}</textarea><br>${button(`note:${row.id}`, 'Lưu ghi chú', 'ghost')}</details>`;
    const file = row.file_key
      ? `\n<a href="/admin/manage/files/${escape(row.id)}" target="_blank" rel="noopener">Ảnh đính kèm (${Math.max(1, Math.round(Number(row.file_bytes) / 1024))} KB)</a>`
      : '';
    const from = row.user_id
      ? `<br><small>Tài khoản: <a href="/admin/manage/users/${escape(row.user_id)}">${escape(row.display_name ?? `#${row.user_id}`)}</a></small>`
      : '';
    return `<tr class="${row.status === 'done' ? 'done' : ''}"><td class="pick">${checkbox(row.id, `Chọn góp ý #${row.id}`)}</td><td>${when(row.created_at)}<br><span class="tag ${row.status === 'new' ? 'warn' : row.status === 'progress' ? 'info' : 'ok'}">${feedbackStates[String(row.status)] ?? escape(row.status)}</span></td><td>${escape(row.project)} · ${escape(row.locale)}<br><small>${escape(kinds[String(row.kind)] ?? row.kind)}</small></td><td class="body">${row.summary ? `<strong>${escape(row.summary)}</strong>\n` : ''}${escape(row.message)}${row.note ? `\n<small>Ghi chú: ${escape(row.note)}</small>` : ''}${file}${note}</td><td>${escape(row.app_version)}${row.os ? ` · ${escape(row.os)}` : ''}</td><td>${escape(row.contact)}${from}</td><td class="ops">${moves}${button(`fb-delete:${row.id}`, 'Xóa…', 'danger')}</td></tr>`;
  });
  const n = (key: string) => count(groups.results, key);
  return `<h1>Góp ý và báo lỗi</h1>
<p class="intro">Gửi từ form <code>/&lt;dự-án&gt;/feedback</code>. Không hiện công khai; ghi chú chỉ bạn thấy. <a href="/admin/manage/export/feedback.csv">Xuất CSV</a></p>
<div class="toolbar">${tabs(url, 'status', status, [
    ['new', 'Chưa xử lý', n('new')],
    ['progress', 'Đang xử lý', n('progress')],
    ['done', 'Đã xử lý', n('done')],
    ['all', 'Tất cả', n('new') + n('progress') + n('done')],
  ])}${filters(
    url,
    ['status'],
    select(
      'project',
      'Dự án',
      project,
      projects.results.map((row) => [String(row.project), String(row.project)]),
    ) +
      select('kind', 'Loại', kind, Object.entries(kinds) as [string, string][]),
  )}</div>
${formStart(back)}${bulkBar([
    ['fb-progress', 'Chuyển sang đang xử lý'],
    ['fb-done', 'Đánh dấu đã xử lý'],
    ['fb-new', 'Mở lại (chưa xử lý)'],
    ['fb-delete', 'Xóa'],
  ])}${table(
    [
      '<span class="sr-only">Chọn</span>',
      'Thời gian',
      'Dự án',
      'Tiêu đề / nội dung',
      'Phiên bản · Windows',
      'Liên hệ',
      '',
    ],
    body,
    'Không có góp ý nào ở mục này.',
  )}</form>
${pager(url, page, Number(total.results[0]?.n ?? 0))}`;
}

// Comments list and one comment thread (/admin/manage/comments).

import { type Env } from '../../env';
import {
  type Admin,
  bulkBar,
  button,
  escape,
  filters,
  formStart,
  pageNumber,
  pager,
  PER_PAGE,
  query,
  reasons,
  type Row,
  searchField,
  select,
  table,
  tabs,
  when,
} from '../manage-ui';
import { COMMENT_MAX } from '../settings';
import {
  commentHeadings,
  commentRow,
  commentSelect,
  count,
  reasonTag,
  where,
  who,
} from './shared';

export async function commentsPage(env: Env, url: URL, back: string) {
  const status =
    ['held', 'published', 'all'].find(
      (value) => value === url.searchParams.get('status'),
    ) ?? 'held';
  const page = pageNumber(url);
  const q = query(url);
  const place = url.searchParams.get('where') ?? '';
  const reason = url.searchParams.get('reason') ?? '';
  const parts = [
    status === 'all' ? `c.status IN ('published', 'held')` : `c.status = ?`,
  ];
  const args: (string | number)[] = status === 'all' ? [] : [status];
  if (q) {
    parts.push('instr(lower(c.body), lower(?)) > 0');
    args.push(q);
  }
  if (place) {
    const [project, version] = place.split('@');
    parts.push(version ? 'c.project = ? AND c.version = ?' : 'c.project = ?');
    args.push(...(version ? [project!, version] : [project!]));
  }
  if (reason && reasons[reason]) {
    parts.push('c.moderation_reason = ?');
    args.push(reason);
  }
  const filter = parts.join(' AND ');
  const order = status === 'held' ? 'c.created_at' : 'c.created_at DESC';
  const [rows, total, groups, places] = await env.DB.batch<Row>([
    env.DB.prepare(
      `${commentSelect} WHERE ${filter} ORDER BY ${order}, c.id LIMIT ? OFFSET ?`,
    ).bind(...args, PER_PAGE, (page - 1) * PER_PAGE),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM comments c WHERE ${filter}`).bind(
      ...args,
    ),
    env.DB.prepare(
      `SELECT status, COUNT(*) AS n FROM comments GROUP BY status`,
    ),
    env.DB.prepare(
      `SELECT DISTINCT project, version FROM comments WHERE status IN ('published', 'held') ORDER BY project, version`,
    ),
  ]);
  const projects = [
    ...new Set(places.results.map((row) => String(row.project))),
  ];
  const placeOptions: [string, string][] = projects.flatMap((project) => [
    [project, `${project} (mọi phiên bản)`] as [string, string],
    ...places.results
      .filter((row) => row.project === project && row.version)
      .map(
        (row) =>
          [`${project}@${row.version}`, `${project} v${row.version}`] as [
            string,
            string,
          ],
      ),
  ]);
  const held = count(groups.results, 'held');
  const published = count(groups.results, 'published');
  return `<h1>Bình luận</h1>
<p class="intro">AI hoặc danh sách từ cấm giữ lại bình luận có dấu hiệu xúc phạm; chỉ người viết thấy chúng cho tới khi bạn "Cho hiện". Cách kiểm duyệt đổi ở <a href="/admin/manage/settings">Cài đặt</a>. <a href="/admin/manage/export/comments.csv">Xuất CSV</a></p>
<div class="toolbar">${tabs(url, 'status', status, [
    ['held', 'Chờ duyệt', held],
    ['published', 'Đang hiện', published],
    ['all', 'Tất cả', held + published],
  ])}${filters(
    url,
    ['status'],
    select('where', 'Ở đâu', place, placeOptions) +
      select(
        'reason',
        'Lý do',
        reason,
        Object.entries(reasons) as [string, string][],
      ) +
      searchField(url, 'Tìm trong nội dung…'),
  )}</div>
${formStart(back)}${bulkBar([
    ['approve', 'Cho hiện'],
    ['remove', 'Gỡ'],
  ])}${table(
    commentHeadings(),
    rows.results.map((row) => commentRow(row)),
    q || place || reason
      ? 'Không tìm thấy bình luận nào khớp bộ lọc.'
      : 'Không có bình luận nào ở mục này.',
  )}</form>
${pager(url, page, Number(total.results[0]?.n ?? 0))}`;
}

export async function threadPage(
  env: Env,
  id: number,
  back: string,
  admin: Admin,
) {
  const first = await env.DB.prepare(`${commentSelect} WHERE c.id = ?`)
    .bind(id)
    .first<Row>();
  if (!first) return null;
  const top = first.parent_id
    ? await env.DB.prepare(`${commentSelect} WHERE c.id = ?`)
        .bind(first.parent_id)
        .first<Row>()
    : first;
  if (!top) return null;
  const { results: replies } = await env.DB.prepare(
    `${commentSelect} WHERE c.parent_id = ? ORDER BY c.created_at, c.id`,
  )
    .bind(top.id)
    .all<Row>();
  const item = (row: Row) => {
    const gone = row.status === 'deleted' || row.status === 'removed';
    const state =
      row.status === 'held'
        ? '<span class="tag warn">Bị giữ</span>'
        : row.status === 'deleted'
          ? '<span class="tag info">Người viết đã xóa</span>'
          : row.status === 'removed'
            ? '<span class="tag">Đã gỡ</span>'
            : '';
    const ops = gone
      ? ''
      : (row.status === 'held' ? button(`approve:${row.id}`, 'Cho hiện') : '') +
        button(`remove:${row.id}`, 'Gỡ…', 'danger');
    return `<div class="meta"><strong>${who(row)}</strong> · ${when(row.created_at)}${row.edited_at ? ' · đã sửa' : ''} ${state} ${reasonTag(row)}${row.id === id ? '<span class="tag info">Đang xem</span>' : ''}</div>${gone ? '<p class="text muted">(không còn nội dung)</p>' : `<p class="text">${escape(row.body)}</p>`}${ops}`;
  };
  const canReply = admin.userId !== null && top.status === 'published';
  return `<p><a href="/admin/manage/comments">← Bình luận</a></p>
<h1>Luồng bình luận</h1>
<p class="intro">Ở ${where(top)}. Trả lời ở đây đăng dưới tên tài khoản chủ site, kèm nhãn "Tác giả", không qua kiểm duyệt.</p>
${formStart(back)}<ol class="thread"><li>${item(top)}${
    replies.length
      ? `<ol class="replies">${replies.map((row) => `<li>${item(row)}</li>`).join('')}</ol>`
      : ''
  }</li></ol>
${
  canReply
    ? `<div class="box"><div class="field"><label for="reply">Trả lời luồng này</label><textarea id="reply" name="reply" rows="4" maxlength="${COMMENT_MAX}"></textarea></div>${button(`reply:${top.id}`, 'Đăng trả lời')}</div>`
    : `<p class="muted">${admin.userId === null ? 'Đang mở bằng chế độ dev trên máy, không có tài khoản để đăng trả lời.' : 'Chỉ trả lời được luồng đang hiện công khai.'}</p>`
}</form>`;
}

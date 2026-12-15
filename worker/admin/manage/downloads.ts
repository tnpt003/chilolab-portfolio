// Download counts per app and version (/admin/manage/downloads).

import { type Env } from '../../env';
import { getStats, statsProjects } from '../../services/github';
import { barChart, escape, type Row, table, when } from '../manage-ui';

export async function downloadsPage(env: Env, ctx: ExecutionContext) {
  const [totals, daily] = await env.DB.batch<Row>([
    env.DB.prepare(
      `SELECT project, version, kind, SUM(count) AS total FROM downloads GROUP BY project, version, kind`,
    ),
    env.DB.prepare(
      `SELECT day, SUM(count) AS total FROM downloads WHERE day >= date('now', '-29 days') GROUP BY day`,
    ),
  ]);
  const github = await Promise.all(
    statsProjects.map(
      async (project) => [project, await getStats(project, ctx)] as const,
    ),
  );
  const rows = totals.results.sort(
    (a, b) =>
      String(a.project).localeCompare(String(b.project)) ||
      String(b.version).localeCompare(String(a.version), 'en', {
        numeric: true,
      }),
  );
  return `<h1>Lượt tải</h1>
<p class="intro">Hai nguồn khác nhau: <strong>GitHub</strong> đếm số lần file thật sự được tải (cũng là số hiện công khai trên trang dự án); <strong>bấm tải trên site</strong> chỉ đếm lượt bấm nút trên chilolab.com. <a href="/admin/manage/export/downloads.csv">Xuất CSV</a></p>
<div class="columns">
${github
  .map(
    ([project, stats]) =>
      `<section class="box"><h2>${escape(project)} · GitHub Releases</h2>${
        stats
          ? `<p class="big">${escape(stats.total)}</p><dl class="facts">${Object.entries(
              stats.files,
            )
              .map(
                ([file, n]) =>
                  `<dt>${file === 'setup' ? 'Bộ cài (Setup.exe)' : file === 'portable' ? 'Portable (.zip)' : escape(file)}</dt><dd>${escape(n)}</dd>`,
              )
              .join(
                '',
              )}<dt>Kiểm tra lúc</dt><dd>${when(stats.checkedAt)}${stats.stale ? ' <span class="tag warn">GitHub chưa trả lời, đang dùng số cũ</span>' : ''}</dd></dl><p class="hint">Không tính file cập nhật tự động (.nupkg, RELEASES). Cập nhật tối đa mỗi phút.</p>`
          : '<p class="empty">Chưa lấy được số từ GitHub.</p>'
      }</section>`,
  )
  .join('')}
<section class="box"><h2>Bấm tải trên site, 30 ngày</h2>${barChart(30, daily.results, 'Lượt bấm tải mỗi ngày')}</section>
</div>
<section class="box"><h2>Bấm tải trên site, theo phiên bản</h2>${table(
    ['Dự án', 'Phiên bản', 'Loại', 'Tổng'],
    rows.map(
      (row) =>
        `<tr><td>${escape(row.project)}</td><td>${escape(row.version)}</td><td>${row.kind === 'setup' ? 'Bộ cài' : 'Portable'}</td><td>${escape(row.total)}</td></tr>`,
    ),
    'Chưa có lượt bấm tải nào được ghi nhận.',
  )}</section>`;
}

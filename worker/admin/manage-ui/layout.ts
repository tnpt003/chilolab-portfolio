// The page frame: side menu with badges, favicon, and the HTML headers.

import { baseHeaders } from '../../env';
import { type Admin, escape } from './format';
import { css } from './styles';

export type Badges = { held: number; newFeedback: number; newCrashes: number };

type Item = [href: string, label: string, badge?: keyof Badges];
const menu: [group: string, items: Item[]][] = [
  ['', [['/admin/manage', 'Tổng quan']]],
  ['Nội dung', [['/admin/manage/content', 'Sửa trang, khối, ảnh']]],
  [
    'Kiểm duyệt',
    [
      ['/admin/manage/comments', 'Bình luận', 'held'],
      ['/admin/manage/feedback', 'Góp ý', 'newFeedback'],
      ['/admin/manage/crashes', 'Báo lỗi app', 'newCrashes'],
    ],
  ],
  [
    'Cộng đồng',
    [
      ['/admin/manage/users', 'Người dùng'],
      ['/admin/manage/releases', 'Email bản mới'],
    ],
  ],
  ['Thống kê', [['/admin/manage/downloads', 'Lượt tải']]],
  [
    'Hệ thống',
    [
      ['/admin/manage/settings', 'Cài đặt'],
      ['/admin/manage/log', 'Nhật ký'],
      ['/admin/manage/status', 'Tình trạng dịch vụ'],
    ],
  ],
];

const favicon = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#f5b545"/><path d="M16 7l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9v-6z" fill="none" stroke="#14181b" stroke-width="2.4" stroke-linejoin="round"/></svg>',
)}`;

export function layout(
  title: string,
  path: string,
  admin: Admin,
  badges: Badges,
  notice: string,
  content: string,
) {
  const active = (href: string) =>
    href === '/admin/manage'
      ? path === href
      : path === href || path.startsWith(`${href}/`);
  const nav = menu
    .map(
      ([group, items]) =>
        `${group ? `<li class="group" aria-hidden="true">${group}</li>` : ''}${items
          .map(([href, label, key]) => {
            const count = key ? badges[key] : 0;
            return `<li><a href="${href}"${active(href) ? ' aria-current="page"' : ''}>${label}${count ? ` <span class="badge" aria-label="${count} mục cần xử lý">${count}</span>` : ''}</a></li>`;
          })
          .join('')}`,
    )
    .join('');
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f5b545">
<link rel="icon" href="${favicon}">
<title>${escape(title)} · Quản trị ChiloLab</title>
<style>${css}</style>
</head>
<body>
<a class="skip" href="#main">Bỏ qua tới nội dung</a>
<header class="topbar"><div class="mode">QUẢN TRỊ <span>chilolab.com · chỉ chủ site thấy trang này</span></div><div class="who"><a href="/">Xem website ↗</a><span>${escape(admin.name)}</span>${admin.userId !== null ? `<form method="post" action="/admin/manage/logout"><button>Đăng xuất</button></form>` : ''}</div></header>
<div class="shell">
<nav class="side" aria-label="Quản trị"><ul>${nav}</ul><hr><ul><li><a href="/admin/">Nội dung dự án (CMS)</a></li><li><a href="/user/account">Tài khoản của tôi</a></li></ul></nav>
<main id="main" tabindex="-1">
${notice}
${content}
</main>
</div>
</body>
</html>`;
}

export const htmlHeaders = {
  ...baseHeaders,
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Robots-Tag': 'noindex, nofollow',
};

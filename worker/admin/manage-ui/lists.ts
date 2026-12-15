// List pieces: tables, tabs, paging, filters, search and the small bar chart.

import { escape, PER_PAGE } from './format';

export function table(headings: string[], rows: string[], empty: string) {
  if (!rows.length) return `<p class="empty">${empty}</p>`;
  return `<div class="table"><table><thead><tr>${headings.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

export function tabs(
  url: URL,
  key: string,
  current: string,
  items: [string, string, number | null][],
) {
  return `<ul class="tabs">${items
    .map(([value, label, count]) => {
      const next = new URL(url);
      next.searchParams.set(key, value);
      for (const drop of ['page', 'notice', 'confirm'])
        next.searchParams.delete(drop);
      return `<li><a href="${escape(next.pathname + next.search)}"${value === current ? ' aria-current="page"' : ''}>${label}${count === null ? '' : ` <span class="count">${count}</span>`}</a></li>`;
    })
    .join('')}</ul>`;
}

export function pager(url: URL, page: number, total: number) {
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (pages <= 1) return '';
  const link = (target: number, label: string) => {
    const next = new URL(url);
    next.searchParams.set('page', String(target));
    next.searchParams.delete('notice');
    return `<a href="${escape(next.pathname + next.search)}">${label}</a>`;
  };
  return `<nav class="pager" aria-label="Phân trang">${page > 1 ? link(page - 1, '‹ Trước') : ''}<span>Trang ${page}/${pages}</span>${page < pages ? link(page + 1, 'Sau ›') : ''}</nav>`;
}

/** GET filter form; keeps the current tab and resets paging. */
export function filters(url: URL, keep: string[], fields: string) {
  const hidden = keep
    .map((key) => {
      const value = url.searchParams.get(key);
      return value
        ? `<input type="hidden" name="${key}" value="${escape(value)}">`
        : '';
    })
    .join('');
  return `<form class="filters" method="get" action="${escape(url.pathname)}" role="search">${hidden}${fields}<button class="ghost">Lọc</button></form>`;
}

export function select(
  name: string,
  label: string,
  current: string,
  options: [string, string][],
) {
  return `<label class="sr-only" for="f-${name}">${label}</label><select id="f-${name}" name="${name}"><option value="">${label}: tất cả</option>${options
    .map(
      ([value, text]) =>
        `<option value="${escape(value)}"${value === current ? ' selected' : ''}>${escape(text)}</option>`,
    )
    .join('')}</select>`;
}

export const searchField = (url: URL, placeholder: string) =>
  `<label class="sr-only" for="q">Tìm kiếm</label><input id="q" name="q" type="search" maxlength="100" value="${escape(url.searchParams.get('q') ?? '')}" placeholder="${placeholder}">`;

export const pageNumber = (url: URL) =>
  Math.max(1, Math.min(10_000, Number(url.searchParams.get('page')) || 1));

export const query = (url: URL) =>
  (url.searchParams.get('q') ?? '').trim().slice(0, 100);

/** Vertical bar chart drawn with CSS; days with no data show as empty. */
export function barChart(
  days: number,
  rows: Record<string, unknown>[],
  label: string,
) {
  const values = new Map(
    rows.map((row) => [String(row.day), Number(row.total)]),
  );
  const list: [string, number][] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    list.push([day, values.get(day) ?? 0]);
  }
  const max = Math.max(1, ...list.map(([, n]) => n));
  const sum = list.reduce((total, [, n]) => total + n, 0);
  return `<figure class="chart"><div class="bars" role="img" aria-label="${escape(`${label}: tổng ${sum} trong ${days} ngày`)}">${list
    .map(
      ([day, n]) =>
        `<span class="bar" style="--h:${Math.round((n / max) * 100)}%" title="${day}: ${n}"></span>`,
    )
    .join(
      '',
    )}</div><figcaption><span>${list[0]![0]}</span><span>Tổng ${sum} · cao nhất ${max === 1 && sum === 0 ? 0 : max}/ngày</span><span>${list[list.length - 1]![0]}</span></figcaption></figure>`;
}

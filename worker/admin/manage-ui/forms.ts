// Form pieces: buttons, the form start, row checkboxes and the bulk bar.

import { escape } from './format';

/** A submit button; `value` is "op:id" or "bulk". */
export const button = (
  value: string,
  label: string,
  style: '' | 'danger' | 'ghost' = '',
) =>
  `<button name="do" value="${escape(value)}"${style ? ` class="${style}"` : ''}>${label}</button>`;

/** Opens the single POST form that wraps a page's rows and bulk bar. */
export const formStart = (back: string, id = 'rows') =>
  `<form id="${id}" method="post" action="/admin/manage"><input type="hidden" name="back" value="${escape(back)}">`;

export const checkbox = (id: unknown, label: string) =>
  `<input type="checkbox" name="ids" value="${escape(id)}" aria-label="${escape(label)}">`;

/** Bulk bar: choose an operation, then apply it to the ticked rows. */
export function bulkBar(options: [string, string][]) {
  return `<div class="bulk"><label for="bulk-op">Với các mục đã chọn</label><select id="bulk-op" name="bulk"><option value="">Chọn thao tác…</option>${options
    .map(([value, label]) => `<option value="${value}">${label}</option>`)
    .join('')}</select>${button('bulk', 'Áp dụng', 'ghost')}</div>`;
}

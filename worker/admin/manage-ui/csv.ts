// CSV download of a table.

import { baseHeaders } from '../../env';
import { type Row } from './format';

/** One CSV cell; formula-looking text is prefixed so spreadsheets show it as text. */
const cell = (value: unknown) => {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function csv(name: string, headings: string[], rows: Row[]) {
  const lines = [
    headings.join(','),
    ...rows.map((row) => headings.map((key) => cell(row[key])).join(',')),
  ];
  return new Response(`﻿${lines.join('\r\n')}\r\n`, {
    headers: {
      ...baseHeaders,
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="chilolab-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

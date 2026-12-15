// CSV export (/admin/manage/export/<name>.csv).

import { type Env } from '../../env';
import { type Admin, csv, type Row } from '../manage-ui';
import { log } from './shared';

export async function exportCsv(env: Env, name: string, admin: Admin) {
  const queries: Record<string, [string, string[]]> = {
    comments: [
      `SELECT c.id, c.created_at, c.edited_at, c.project, c.version, c.parent_id, c.status, c.moderation_reason, c.locale, u.display_name AS author, c.body
       FROM comments c LEFT JOIN users u ON u.id = c.user_id
       WHERE c.status IN ('published', 'held') ORDER BY c.id`,
      [
        'id',
        'created_at',
        'edited_at',
        'project',
        'version',
        'parent_id',
        'status',
        'moderation_reason',
        'locale',
        'author',
        'body',
      ],
    ],
    feedback: [
      `SELECT id, created_at, project, kind, status, summary, message, note, app_version, os, contact, locale FROM feedback ORDER BY id`,
      [
        'id',
        'created_at',
        'project',
        'kind',
        'status',
        'summary',
        'message',
        'note',
        'app_version',
        'os',
        'contact',
        'locale',
      ],
    ],
    downloads: [
      `SELECT day, project, version, kind, count FROM downloads ORDER BY day, project, version, kind`,
      ['day', 'project', 'version', 'kind', 'count'],
    ],
  };
  const entry = queries[name];
  if (!entry) return null;
  const { results } = await env.DB.prepare(entry[0]).all<Row>();
  await log(env, admin, 'export', `${name}.csv`, `${results.length} dòng`);
  return csv(name, entry[1], results);
}

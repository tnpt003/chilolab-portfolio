// Handling a POST from the panel: confirm destructive operations, run them,
// log them and return to the right page.

import { sessionHash } from '../../account/security';
import { catalog, deliverNotices } from '../../community/releases';
import { type Env, redirect, sameOrigin, text } from '../../env';
import { contentAction } from '../manage-content';
import {
  type Admin,
  button,
  escape,
  formStart,
  kinds,
  type Row,
  when,
} from '../manage-ui';
import { COMMENT_MAX, saveSettings, type Settings } from '../settings';
import { ops } from './operations';
import { readSetting, settingKeys, type Tab } from './settings';
import { commentSelect, log } from './shared';

/** Lines describing what a destructive operation is about to touch. */
async function describe(env: Env, op: string, ids: number[]) {
  const marks = ids.map(() => '?').join(', ');
  if (op === 'remove') {
    const { results } = await env.DB.prepare(
      `${commentSelect} WHERE c.id IN (${marks})`,
    )
      .bind(...ids)
      .all<Row>();
    return results.map(
      (row) =>
        `<li><strong>${escape(row.display_name ?? row.author ?? '—')}</strong> ở ${escape(row.project)}${row.version ? ` v${escape(row.version)}` : ''}: ${escape(String(row.body).slice(0, 160))}</li>`,
    );
  }
  if (op === 'crash-delete') {
    const { results } = await env.DB.prepare(
      `SELECT * FROM crash_reports WHERE id IN (${marks})`,
    )
      .bind(...ids)
      .all<Row>();
    return results.map(
      (row) =>
        `<li><strong>${escape(row.kind)}</strong> · ${escape(row.project)} v${escape(row.app_version)} · ${when(row.created_at)}</li>`,
    );
  }
  if (op === 'fb-delete') {
    const { results } = await env.DB.prepare(
      `SELECT * FROM feedback WHERE id IN (${marks})`,
    )
      .bind(...ids)
      .all<Row>();
    return results.map(
      (row) =>
        `<li><strong>${escape(row.summary || kinds[String(row.kind)])}</strong> · ${escape(row.project)} · ${when(row.created_at)}</li>`,
    );
  }
  const { results } = await env.DB.prepare(
    `SELECT id, display_name, email FROM users WHERE id IN (${marks})`,
  )
    .bind(...ids)
    .all<Row>();
  return results.map(
    (row) =>
      `<li><strong>${escape(row.display_name)}</strong> (${escape(row.email)})</li>`,
  );
}

const consequences: Record<string, string> = {
  remove:
    'Nội dung bị xóa khỏi cơ sở dữ liệu. Bình luận có người trả lời sẽ còn dòng "đã bị quản trị viên gỡ".',
  'fb-delete':
    'Góp ý (và ảnh đính kèm, nếu có) bị xóa vĩnh viễn, không khôi phục được.',
  'crash-delete': 'Báo lỗi bị xóa vĩnh viễn, không khôi phục được.',
  'user-block':
    'Người này bị đăng xuất khỏi mọi thiết bị, không đăng nhập hay bình luận được nữa. Dữ liệu vẫn giữ; mở khóa được bất cứ lúc nào.',
  'user-delete':
    'Tài khoản và nội dung mọi bình luận của người này bị xóa vĩnh viễn. Bình luận có người trả lời sẽ còn dòng "đã bị xóa".',
};

/** Only return to an admin page after a POST. */
function backTo(value: unknown, notice: string) {
  const raw = typeof value === 'string' ? value : '';
  const target = new URL(
    /^\/admin\/manage(\/[a-z]+(\/\d{1,12})?)?(\?[^#\\]*)?$/.test(raw)
      ? raw
      : '/admin/manage',
    'https://admin.invalid',
  );
  target.searchParams.delete('confirm');
  target.searchParams.set('notice', notice);
  return target.pathname + target.search;
}

export async function post(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  admin: Admin,
): Promise<Response | { confirm: string; back: string }> {
  if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });
  const form = await request.formData();
  const back = form.get('back');
  const action = String(form.get('do') ?? '');
  const bad = () => new Response('Bad request', { status: 400 });

  if (action.startsWith('settings:')) {
    const tab = action.slice(9) as Tab;
    const keys = settingKeys[tab];
    if (!keys) return bad();
    const changes = Object.fromEntries(
      keys.map((key) => [key, readSetting(form, key)]),
    ) as Partial<Settings>;
    const changed = await saveSettings(env, changes);
    if (changed.length)
      await log(env, admin, 'settings', tab, changed.join(', '));
    return redirect(backTo(back, changed.length ? 'saved' : 'unchanged'), 303);
  }

  // Ends every session of this owner account except the one in use, e.g.
  // after a sign-in alert email the owner did not expect.
  if (action === 'signout-others') {
    const current = await sessionHash(request);
    if (admin.userId === null || !current) return bad();
    const done = await env.DB.prepare(
      'DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?',
    )
      .bind(admin.userId, current)
      .run();
    await log(
      env,
      admin,
      'signout-others',
      `tài khoản #${admin.userId}`,
      `${done.meta.changes ?? 0} phiên`,
    );
    return redirect(backTo(back, 'signout-others'), 303);
  }

  if (action.startsWith('content-')) {
    const result = await contentAction(
      env,
      action,
      form,
      typeof back === 'string' ? back : '/admin/manage/content',
      (what, target, detail) => log(env, admin, what, target, detail),
    );
    if ('page' in result)
      return { confirm: result.page, back: '/admin/manage/content' };
    return redirect(
      backTo(back, 'notice' in result ? result.notice : result.error),
      303,
    );
  }

  if (action.startsWith('notice-send:')) {
    const [project = '', version = ''] = action.slice(12).split('@');
    const names = (await catalog(env))[project];
    if (!names?.releases.some((release) => release.version === version))
      return bad();
    const created = await env.DB.prepare(
      'INSERT OR IGNORE INTO release_notices (project, version) VALUES (?, ?)',
    )
      .bind(project, version)
      .run();
    if (!created.meta.changes)
      return redirect(backTo(back, 'notice-exists'), 303);
    await log(env, admin, 'notice-send', `${project} v${version}`);
    ctx.waitUntil(
      deliverNotices(env)
        .then((result) => console.log('release notices', result))
        .catch((error) => console.error('release notices', error)),
    );
    return redirect(backTo(back, 'notice-send'), 303);
  }

  const [name, rawId] = action.split(':');
  const single = Number(rawId);

  if (name === 'reply' || name === 'note') {
    if (!Number.isSafeInteger(single) || single < 1) return bad();
    if (name === 'note') {
      const note = text(form.get(`note-${single}`) ?? '', 0, 2000) ?? '';
      await env.DB.prepare('UPDATE feedback SET note = ? WHERE id = ?')
        .bind(note || null, single)
        .run();
      await log(env, admin, 'note', `góp ý #${single}`, note.slice(0, 200));
      return redirect(backTo(back, 'note'), 303);
    }
    const body = text(form.get('reply'), 1, COMMENT_MAX);
    if (!body || admin.userId === null)
      return redirect(backTo(back, 'reply-empty'), 303);
    const top = await env.DB.prepare(
      'SELECT id, project, version, locale, status, parent_id FROM comments WHERE id = ?',
    )
      .bind(single)
      .first<Row>();
    if (!top || top.parent_id !== null || top.status !== 'published')
      return bad();
    await env.DB.prepare(
      `INSERT INTO comments (project, version, parent_id, user_id, body, locale, status)
       VALUES (?, ?, ?, ?, ?, ?, 'published')`,
    )
      .bind(top.project, top.version, top.id, admin.userId, body, top.locale)
      .run();
    await log(env, admin, 'reply', `bình luận #${single}`, body.slice(0, 200));
    return redirect(backTo(back, 'reply'), 303);
  }

  const bulk = action === 'bulk';
  const opName = bulk ? String(form.get('bulk') ?? '') : (name ?? '');
  const op = ops[opName];
  const ids = bulk
    ? [
        ...new Set(
          form
            .getAll('ids')
            .map(Number)
            .filter((id) => Number.isSafeInteger(id) && id > 0),
        ),
      ].slice(0, 100)
    : Number.isSafeInteger(single) && single > 0
      ? [single]
      : [];
  if (bulk && (!op || !ids.length))
    return redirect(backTo(back, 'nothing-selected'), 303);
  if (!op || !ids.length || (bulk && !op.bulk)) return bad();

  if (op.destructive && form.get('confirmed') !== '1') {
    const items = await describe(env, opName, ids);
    if (!items.length) return redirect(backTo(back, 'nothing-selected'), 303);
    const safeBack = backTo(back, '').replace(/[?&]notice=$/, '');
    const confirm = `<section class="confirm"><h1>Xác nhận: ${op.label.toLowerCase()}</h1>
<div class="notice danger"><p>${consequences[opName] ?? ''}</p></div>
<p>${items.length} mục sẽ bị ảnh hưởng:</p><ul class="list">${items.join('')}</ul>
${formStart(safeBack)}<input type="hidden" name="confirmed" value="1">${
      bulk
        ? `<input type="hidden" name="bulk" value="${escape(opName)}">${ids.map((id) => `<input type="hidden" name="ids" value="${id}">`).join('')}${button('bulk', `Có, ${op.label.toLowerCase()}`, 'danger')}`
        : button(
            `${opName}:${ids[0]}`,
            `Có, ${op.label.toLowerCase()}`,
            'danger',
          )
    } <a class="button-link ghost" href="${escape(safeBack)}">Hủy</a></form></section>`;
    return { confirm, back: safeBack };
  }

  const done: string[] = [];
  for (const id of ids) {
    const result = await op.run(env, id, admin);
    if (result) done.push(result);
  }
  if (done.length)
    await log(
      env,
      admin,
      opName,
      done.length === 1 ? done[0]! : `${done.length} mục`,
      done.length === 1 ? '' : done.join('; '),
    );
  return redirect(
    backTo(
      await landing(env, back, opName, ids),
      done.length ? opName : 'unchanged',
    ),
    303,
  );
}

/** Which detail page an operation can make disappear. */
const removes: Record<string, 'comments' | 'users'> = {
  remove: 'comments',
  'user-delete': 'users',
};

/**
 * After an operation, return to the page it came from, unless that page was
 * the detail of a record that is now gone: then go to its list, not a 404.
 */
async function landing(env: Env, back: unknown, opName: string, ids: number[]) {
  const raw = typeof back === 'string' ? back : '';
  const detail = /^\/admin\/manage\/(comments|users)\/(\d{1,12})(?:\?|$)/.exec(
    raw,
  );
  if (!detail) return back;
  const kind = detail[1] as 'comments' | 'users';
  const id = Number(detail[2]);
  const list = `/admin/manage/${kind}`;
  if (removes[opName] === kind && ids.includes(id)) return list;
  // Removing a reply can also prune the thread being viewed.
  const still = await env.DB.prepare(`SELECT 1 FROM ${kind} WHERE id = ?`)
    .bind(id)
    .first();
  return still ? back : list;
}

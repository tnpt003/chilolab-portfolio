// The Nội dung page: pending on-page edits, the blocks of each page and the add-block form.

import { imageUrl } from '../../editing/live';
import { listFiles } from '../../editing/repo';
import { type Env } from '../../env';
import { button, escape, formStart, table, when } from '../manage-ui';
import { librarySection } from './library';
import {
  type Block,
  type BlockType,
  LIBRARY,
  loadBlocks,
  placeLabel,
  places,
  TYPES,
} from './model';

function editsSection(
  rows: {
    file: string;
    path: string;
    kind: string;
    value: string;
    updated_at: string;
    published_sha: string | null;
  }[],
  back: string,
) {
  const pending = rows.filter((row) => !row.published_sha).length;
  const list = table(
    ['Chỗ sửa', 'Giá trị mới', 'Lúc', 'Trạng thái', ''],
    rows.map((row) => {
      const key = `${row.file}#${row.path}`;
      const value =
        row.kind === 'image'
          ? `<img src="${escape(imageUrl(row.value))}" alt="Ảnh mới cho ${escape(key)}" style="max-width:9rem;max-height:6rem;border-radius:.3rem">`
          : escape(row.value);
      return `<tr><td><code>${escape(row.file.replace(/^src\/content\//, ''))}</code><br><small>${escape(row.path)}</small></td><td class="body">${value}</td><td>${when(row.updated_at)}</td><td>${row.published_sha ? `<span class="tag info">Đã xuất bản, chờ build</span>` : '<span class="tag warn">Chưa xuất bản</span>'}</td><td class="ops">${row.published_sha ? '' : button(`content-discard:${key}`, 'Bỏ', 'ghost')}</td></tr>`;
    }),
    'Chưa có chỗ nào được sửa trên trang. Mở một trang của site, bấm “Sửa trên trang” ở dải vàng.',
  );
  return `<section class="box wide" id="edits"><h2>Sửa trên trang</h2>
<p class="hint">Chữ và ảnh anh sửa trực tiếp trên site. Khách đã thấy các thay đổi này; Xuất bản ghi chúng vào file nội dung (một commit) để bản build sau có sẵn.</p>
${formStart(back, 'edits-form')}${list}
${pending ? `<p>${button('content-publish', `Xuất bản ${pending} thay đổi`)} <details class="note" style="display:inline-block"><summary>Bỏ tất cả…</summary><p class="hint">Trang trở về bản đang có. Không lấy lại được.</p>${button('content-discard-all', `Có, bỏ ${pending} thay đổi`, 'danger')}</details></p>` : ''}
</form></section>`;
}

function blockRow(block: Block) {
  const heading = (lang: 'vi' | 'en') => escape(block[lang].heading ?? '—');
  const placeOptions = places()
    .map(
      ([value, label]) =>
        `<option value="${value}"${value === `${block.page}:${block.after}` ? ' selected' : ''}>${escape(label)}</option>`,
    )
    .join('');
  const id = escape(block.id);
  return `<tr id="block-${id}"><td><strong>${heading('vi')}</strong><br><small>EN: ${heading('en')}</small><br><span class="tag info">${escape(TYPES[block.type as BlockType] ?? block.type)}</span>${block.draft ? ' <span class="tag warn">Nháp</span>' : ''}</td>
<td>${escape(placeLabel(block.page, block.after))}<br><small>Thứ tự ${block.order}</small></td>
<td class="ops"><details class="note"><summary>Đổi vị trí…</summary>
<label class="label" for="place-${id}">Vị trí</label><select id="place-${id}" name="place-${id}">${placeOptions}</select>
<label class="label" for="order-${id}">Thứ tự (nhỏ đứng trước)</label><input type="number" id="order-${id}" name="order-${id}" value="${block.order}" min="-99" max="999">
<p class="field check"><input type="checkbox" id="draft-${id}" name="draft-${id}"${block.draft ? ' checked' : ''}><label for="draft-${id}">Nháp (ẩn khỏi site)</label></p>
${button(`content-block-move:${block.id}`, 'Lưu vị trí')}</details>
<details class="note"><summary>Xóa…</summary><p class="hint">Xóa khối ở cả hai ngôn ngữ. Ảnh của khối vẫn ở thư viện.</p>${button(`content-block-delete:${block.id}`, 'Có, xóa khối', 'danger')}</details></td></tr>`;
}

const field = (
  name: string,
  label: string,
  values: FormData | null,
  options: { long?: boolean; hint?: string; type?: string } = {},
) => {
  const value = escape(values?.get(name) ?? '');
  const input = options.long
    ? `<textarea id="f-${name}" name="${name}" rows="3" maxlength="1000">${value}</textarea>`
    : `<input type="${options.type ?? 'text'}" id="f-${name}" name="${name}" value="${value}" maxlength="${options.type === 'url' ? 300 : 200}">`;
  return `<div class="field"><label for="f-${name}">${label}</label>${input}${options.hint ? `<p class="hint">${options.hint}</p>` : ''}</div>`;
};
const pair = (
  name: string,
  label: string,
  values: FormData | null,
  options: { long?: boolean; hint?: string } = {},
) =>
  `<div class="form-grid">${field(`${name}Vi`, `${label} (VI)`, values, options)}${field(`${name}En`, `${label} (EN)`, values, options)}</div>`;

export function addForm(
  back: string,
  library: string[],
  values: FormData | null = null,
  errors: string[] = [],
) {
  const chosen = (name: string, value: string) =>
    values?.get(name) === value ? ' selected' : '';
  const buttons = [1, 2]
    .map(
      (n) =>
        `<fieldset class="sub"><legend>Nút ${n}${n === 1 ? ' (nút chính)' : ' (nút phụ)'}</legend>${pair(`button${n}Label`, 'Chữ trên nút', values)}${pair(`button${n}Href`, 'Link', values, { hint: 'Trong site bắt đầu bằng /, bản EN dùng /en/…; hoặc https://… hay mailto:…' })}</fieldset>`,
    )
    .join('');
  const cards = [1, 2, 3, 4]
    .map(
      (n) =>
        `<fieldset class="sub"><legend>Thẻ ${n}</legend>${pair(`card${n}Title`, 'Tiêu đề', values)}${pair(`card${n}Text`, 'Mô tả', values, { long: true })}${pair(`card${n}Href`, 'Link (không bắt buộc)', values)}</fieldset>`,
    )
    .join('');
  return `<form method="post" action="/admin/manage" enctype="multipart/form-data" class="settings" id="add-block">
<input type="hidden" name="back" value="${escape(back)}">
<h2>Thêm khối</h2>
${errors.length ? `<div class="notice danger" role="alert"><p>Chưa thêm được khối:</p><ul class="list">${errors.map((error) => `<li>${escape(error)}</li>`).join('')}</ul></div>` : ''}
<div class="form-grid">
<div class="field"><label for="f-type">Loại khối</label><select id="f-type" name="type">${Object.entries(
    TYPES,
  )
    .map(
      ([value, label]) =>
        `<option value="${value}"${chosen('type', value)}>${label}</option>`,
    )
    .join('')}</select></div>
<div class="field"><label for="f-place">Vị trí</label><select id="f-place" name="place">${places()
    .map(
      ([value, label]) =>
        `<option value="${value}"${chosen('place', value)}>${escape(label)}</option>`,
    )
    .join('')}</select></div>
</div>
${pair('heading', 'Tiêu đề', values)}
${pair('text', 'Đoạn văn', values, { long: true, hint: 'Bắt buộc với Chữ và Ảnh + chữ. Một đoạn, không xuống dòng.' })}
<fieldset class="sub"><legend>Ảnh (chỉ cho Ảnh + chữ)</legend>
<div class="form-grid">
<div class="field"><label for="f-image">Tải ảnh mới</label><input type="file" id="f-image" name="image" accept="image/png,image/jpeg,image/webp"><p class="hint">PNG, JPEG hoặc WebP, tối đa 8 MB. Che thông tin cá nhân trước khi tải.</p></div>
<div class="field"><label for="f-libraryImage">Hoặc chọn ảnh có sẵn</label><select id="f-libraryImage" name="libraryImage"><option value="">—</option>${library
    .map(
      (path) =>
        `<option value="${escape(path)}"${chosen('libraryImage', path)}>${escape(path.replace(/^src\/assets\//, ''))}</option>`,
    )
    .join('')}</select></div>
</div>
${pair('imageAlt', 'Mô tả ảnh cho người không xem được ảnh', values)}
</fieldset>
<details class="note"${values && [1, 2].some((n) => values.get(`button${n}LabelVi`)) ? ' open' : ''}><summary>Nút (bắt buộc ít nhất một với Kêu gọi hành động)</summary>${buttons}</details>
<details class="note"${values && [1, 2, 3, 4].some((n) => values.get(`card${n}TitleVi`)) ? ' open' : ''}><summary>Thẻ (2–4 thẻ, cho Danh sách thẻ)</summary>${cards}</details>
<p class="hint">Khối mới cần một lần build (1–3 phút) mới hiện trên site. Sau đó chữ trong khối sửa trực tiếp trên trang được.</p>
${button('content-block-add', 'Thêm khối')}
</form>`;
}

export async function contentPage(env: Env, back: string) {
  const edits = await env.DB.prepare(
    'SELECT file, path, kind, value, updated_at, published_sha FROM live_edits ORDER BY updated_at DESC',
  ).all<Parameters<typeof editsSection>[0][number]>();
  let repo = '';
  if (!env.CMS_GITHUB_TOKEN)
    repo = `<div class="notice warn"><p>Chưa có <code>CMS_GITHUB_TOKEN</code> trên Worker nên chưa quản lý được khối và thư viện ảnh (docs/content/CMS.md).</p></div>`;
  else
    try {
      const { head, blocks } = await loadBlocks(env);
      const library = (await listFiles(env, head))
        .filter((path) => LIBRARY.test(path))
        .sort();
      repo = `<section class="box wide" id="blocks"><h2>Khối nội dung</h2>
<p class="hint">Khối tự thêm vào trang chủ và trang Về mình, giống block của Drupal: đặt sau một phần có sẵn hoặc ở cuối trang. Đổi vị trí, thêm hay xóa khối cần một lần build (1–3 phút).</p>
${formStart(back, 'blocks-form')}${table(['Khối', 'Vị trí', ''], blocks.map(blockRow), 'Chưa có khối nào.')}</form>
${addForm(back, library)}</section>
${librarySection(back, library)}`;
    } catch (error) {
      console.error('content page', error);
      repo = `<div class="notice danger"><p>Không đọc được repository trên GitHub (${escape(error instanceof Error ? error.message : 'lỗi')}). Kiểm tra CMS_GITHUB_TOKEN ở <a href="/admin/manage/status">Tình trạng dịch vụ</a>.</p></div>`;
    }
  return `<h1>Nội dung</h1>
<p class="intro">Sửa chữ và ảnh ngay trên site (dải vàng → Sửa trên trang), rồi xuất bản ở đây. Thân bài Markdown và các trường khác vẫn sửa trong <a href="/admin/">CMS</a>.</p>
${editsSection(edits.results, back)}
${repo}`;
}

import { parseDocument, stringify } from 'yaml';
import { randomToken, type Env } from '../env';
import { sniff } from '../community/files';
import {
  discardEdits,
  imageUrl,
  MAX_IMAGE,
  publishEdits,
  relativePath,
} from '../editing/live';
import { button, escape, formStart, table, when } from './manage-ui';
import {
  commit,
  headSha,
  listFiles,
  readBytes,
  readFolders,
  RepoError,
  toBase64,
  utf8,
  type Addition,
} from '../editing/repo';

// Admin "Nội dung" page (/admin/manage/content), WordPress-style: the owner's
// pending on-page edits with Publish/Discard, the content blocks of the
// homepage and About page (add, move, delete; Drupal-style blocks placed
// after a section), and the picture library (src/assets, upload). Blocks and
// pictures are files in the repository, written by one commit each through
// worker/editing/repo.ts; the site shows them after its build (1–3 minutes). The text
// inside a block is then edited on the page like any other (worker/editing/live.ts).
// No JavaScript, like the rest of the panel: every write is a POST to
// /admin/manage handled by contentAction().

// Keep in step with pageSections in src/content.config.ts.
const SECTIONS = {
  home: ['hero', 'projects', 'me', 'about'],
  about: [
    'hero',
    'experience',
    'how',
    'skills',
    'journey',
    'courses',
    'built',
    'languages',
    'contact',
  ],
} as const;
type Page = keyof typeof SECTIONS;
const PAGE_NAMES: Record<Page, string> = {
  home: 'Trang chủ',
  about: 'Trang Về mình',
};
const SECTION_NAMES: Record<string, string> = {
  hero: 'Đầu trang',
  projects: 'Dự án',
  me: 'Về mình (tóm tắt)',
  about: 'Về ChiloLab',
  experience: 'Kinh nghiệm',
  how: 'Mình làm việc thế nào',
  skills: 'Kỹ năng',
  journey: 'Nhật ký',
  courses: 'Khóa học',
  built: 'Mình tự làm',
  languages: 'Ngoại ngữ',
  contact: 'Liên hệ',
};
const TYPES = {
  text: 'Chữ (tiêu đề + đoạn văn)',
  media: 'Ảnh + chữ',
  cta: 'Kêu gọi hành động (nút)',
  cards: 'Danh sách thẻ',
} as const;
type BlockType = keyof typeof TYPES;

const BLOCK_DIR = 'src/content/blocks';
const UPLOAD_DIR = 'src/assets/live';
// Pictures the library shows and blocks may use. Certificates stay out: they
// hold personal details (src/assets/certificates/README.md).
const LIBRARY =
  /^src\/assets\/(?!certificates\/)[\w./-]+\.(?:png|jpe?g|webp)$/i;
const LINK = /^(\/|https:\/\/|mailto:)/;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const places = () =>
  (Object.keys(SECTIONS) as Page[]).flatMap((page) =>
    [...SECTIONS[page], 'end'].map(
      (section) =>
        [
          `${page}:${section}`,
          `${PAGE_NAMES[page]} → ${section === 'end' ? 'cuối trang' : `sau “${SECTION_NAMES[section]}”`}`,
        ] as const,
    ),
  );
const placeLabel = (page: string, after: string) =>
  places().find(([value]) => value === `${page}:${after}`)?.[1] ??
  `${page}:${after}`;

type Block = {
  id: string;
  page: string;
  after: string;
  order: number;
  draft: boolean;
  type: string;
  vi: Record<string, unknown>;
  en: Record<string, unknown>;
  files: { vi: string; en: string };
};

/** Blocks on main, both languages joined by id. */
async function loadBlocks(env: Env) {
  const { head, folders } = await readFolders(env, [
    `${BLOCK_DIR}/vi`,
    `${BLOCK_DIR}/en`,
  ]);
  const parse = (text: string) => {
    const value = parseDocument(text).toJS() as unknown;
    return value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {};
  };
  const en = new Map(
    folders[1]!
      .filter((file) => file.path.endsWith('.yml'))
      .map((file) => [file.path.split('/').pop()!, file]),
  );
  const blocks: Block[] = [];
  for (const file of folders[0]!) {
    const name = file.path.split('/').pop()!;
    if (!name.endsWith('.yml')) continue;
    const vi = parse(file.text);
    const other = en.get(name);
    blocks.push({
      id: String(vi.id ?? name.replace(/\.yml$/, '')),
      page: String(vi.page ?? ''),
      after: String(vi.after ?? ''),
      order: Number(vi.order ?? 0),
      draft: vi.draft === true,
      type: String(vi.type ?? ''),
      vi,
      en: other ? parse(other.text) : {},
      files: {
        vi: file.path,
        en: other?.path ?? `${BLOCK_DIR}/en/${name}`,
      },
    });
  }
  blocks.sort(
    (a, b) =>
      a.page.localeCompare(b.page) ||
      a.after.localeCompare(b.after) ||
      a.order - b.order,
  );
  return { head, blocks, texts: folders.flat() };
}

// ---------- page ----------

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

function addForm(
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

function librarySection(back: string, library: string[]) {
  const items = library
    .map(
      (path) =>
        `<li><figure><img src="/admin/manage/content/media?path=${encodeURIComponent(path)}" alt="" loading="lazy"><figcaption>${escape(path.replace(/^src\/assets\//, ''))}</figcaption></figure></li>`,
    )
    .join('');
  return `<section class="box wide" id="media"><h2>Thư viện ảnh</h2>
<p class="hint">Ảnh trong <code>src/assets</code> (trừ chứng chỉ). Ảnh tải lên vào <code>src/assets/live/</code> bằng một commit; chọn nó khi thêm khối Ảnh + chữ, hoặc thay ảnh trên trang bằng nút “Thay ảnh”.</p>
<form method="post" action="/admin/manage" enctype="multipart/form-data"><input type="hidden" name="back" value="${escape(back)}">
<label class="label" for="f-upload">Tải ảnh lên thư viện</label><input type="file" id="f-upload" name="upload" accept="image/png,image/jpeg,image/webp" required> ${button('content-media-upload', 'Tải lên')}</form>
${items ? `<ul class="media-grid">${items}</ul>` : '<p class="empty">Chưa có ảnh.</p>'}</section>`;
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

/** A picture from the library, for the panel's thumbnails. Owner only. */
export async function libraryImage(env: Env, url: URL) {
  const path = url.searchParams.get('path') ?? '';
  if (!LIBRARY.test(path) || path.includes('..'))
    return new Response('Not found', { status: 404 });
  const bytes = await readBytes(env, path, 'main').catch(() => null);
  const kind = bytes && sniff(bytes);
  if (!bytes || !kind) return new Response('Not found', { status: 404 });
  return new Response(bytes, {
    headers: {
      'Content-Type': kind.type,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'private, max-age=600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

// ---------- writes ----------

/** One line of text: whitespace runs become one space. */
const oneLine = (value: File | string | null, max: number) => {
  if (typeof value !== 'string') return '';
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : null;
};

function slug(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
}

async function readImage(value: File | string | null) {
  if (!value || typeof value === 'string' || !value.size) return null;
  if (value.size > MAX_IMAGE) return 'too_large' as const;
  const bytes = new Uint8Array(await value.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return 'bad_file' as const;
  return {
    bytes,
    path: `${UPLOAD_DIR}/${new Date().toISOString().slice(0, 10)}-${randomToken(
      9,
    )
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')}.${kind.ext}`,
  };
}

const yamlOptions = { lineWidth: 0, singleQuote: true } as const;
const fileText = (data: Record<string, unknown>) =>
  `# Khối nội dung, tạo ở /admin/manage/content. Chữ sửa được trên trang.\n${stringify(data, yamlOptions)}`;

type Outcome =
  { notice: string } | { page: string; title: string } | { error: string };

async function addBlock(env: Env, form: FormData, back: string) {
  const errors: string[] = [];
  const type = String(form.get('type') ?? '') as BlockType;
  const [page, after] = String(form.get('place') ?? '').split(':') as [
    Page,
    string,
  ];
  if (!TYPES[type]) errors.push('Chọn loại khối.');
  if (
    !SECTIONS[page] ||
    !(after === 'end' || (SECTIONS[page] as readonly string[]).includes(after))
  )
    errors.push('Chọn vị trí.');

  const both = (name: string, label: string, max: number, need: boolean) => {
    const vi = oneLine(form.get(`${name}Vi`), max);
    const en = oneLine(form.get(`${name}En`), max);
    if (vi === null || en === null)
      errors.push(`${label}: tối đa ${max} ký tự.`);
    else if (need && (!vi || !en))
      errors.push(`${label}: cần cả tiếng Việt và tiếng Anh.`);
    else if (!need && Boolean(vi) !== Boolean(en))
      errors.push(`${label}: điền cả hai ngôn ngữ hoặc bỏ trống cả hai.`);
    return { vi: vi || '', en: en || '' };
  };
  const link = (value: string, label: string) => {
    if (value && !LINK.test(value))
      errors.push(`${label}: link phải bắt đầu bằng /, https:// hoặc mailto:.`);
  };

  const heading = both('heading', 'Tiêu đề', 200, true);
  const text = both(
    'text',
    'Đoạn văn',
    1000,
    type === 'text' || type === 'media',
  );

  const buttons: { vi: Record<string, string>; en: Record<string, string> }[] =
    [];
  for (const n of [1, 2]) {
    const anything = ['LabelVi', 'LabelEn', 'HrefVi', 'HrefEn'].some((part) =>
      oneLine(form.get(`button${n}${part}`), 300),
    );
    if (!anything) continue;
    const label = both(`button${n}Label`, `Nút ${n}, chữ`, 60, true);
    const href = both(`button${n}Href`, `Nút ${n}, link`, 300, true);
    link(href.vi, `Nút ${n} (VI)`);
    link(href.en, `Nút ${n} (EN)`);
    buttons.push({
      vi: { label: label.vi, href: href.vi },
      en: { label: label.en, href: href.en },
    });
  }
  if (type === 'cta' && !buttons.length)
    errors.push('Kêu gọi hành động cần ít nhất một nút.');

  const cards: { vi: Record<string, string>; en: Record<string, string> }[] =
    [];
  if (type === 'cards') {
    for (const n of [1, 2, 3, 4]) {
      const anything = ['TitleVi', 'TitleEn', 'TextVi', 'TextEn'].some((part) =>
        oneLine(form.get(`card${n}${part}`), 1000),
      );
      if (!anything) continue;
      const title = both(`card${n}Title`, `Thẻ ${n}, tiêu đề`, 120, true);
      const body = both(`card${n}Text`, `Thẻ ${n}, mô tả`, 400, true);
      const href = both(`card${n}Href`, `Thẻ ${n}, link`, 300, false);
      link(href.vi, `Thẻ ${n} (VI)`);
      link(href.en, `Thẻ ${n} (EN)`);
      const card = (lang: 'vi' | 'en') => ({
        title: title[lang],
        text: body[lang],
        ...(href[lang] ? { href: href[lang] } : {}),
      });
      cards.push({ vi: card('vi'), en: card('en') });
    }
    if (cards.length < 2) errors.push('Danh sách thẻ cần 2 đến 4 thẻ.');
  }

  let upload: Awaited<ReturnType<typeof readImage>> = null;
  let imagePath = '';
  let alt = { vi: '', en: '' };
  if (type === 'media') {
    upload = await readImage(form.get('image'));
    const picked = String(form.get('libraryImage') ?? '');
    if (upload === 'too_large') errors.push('Ảnh lớn hơn 8 MB.');
    else if (upload === 'bad_file')
      errors.push('Ảnh phải là PNG, JPEG hoặc WebP.');
    else if (upload) imagePath = upload.path;
    else if (LIBRARY.test(picked) && !picked.includes('..')) imagePath = picked;
    else errors.push('Ảnh + chữ cần một ảnh: tải lên hoặc chọn ảnh có sẵn.');
    alt = both('imageAlt', 'Mô tả ảnh', 200, true);
  }

  const { head, blocks } = await loadBlocks(env);
  if (imagePath && !upload && !(await listFiles(env, head)).includes(imagePath))
    errors.push('Ảnh đã chọn không còn trong repository.');
  if (errors.length) {
    const library = (await listFiles(env, head))
      .filter((path) => LIBRARY.test(path))
      .sort();
    return {
      title: 'Thêm khối',
      page: `<h1>Thêm khối</h1><p><a href="/admin/manage/content">← Về trang Nội dung</a></p>${addForm(back, library, form, errors)}`,
    };
  }

  let id = slug(heading.vi) || 'khoi';
  const taken = new Set(blocks.map((block) => block.id));
  id = `${id}-${
    randomToken(6)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 4) || 'x'
  }`;
  if (!ID.test(id) || taken.has(id)) return { error: 'block-invalid' };
  const order =
    Math.max(
      0,
      ...blocks
        .filter((block) => block.page === page && block.after === after)
        .map((block) => block.order),
    ) + 1;

  const additions: Addition[] = [];
  if (upload && typeof upload === 'object')
    additions.push({ path: upload.path, contents: toBase64(upload.bytes) });
  for (const lang of ['vi', 'en'] as const) {
    const file = `${BLOCK_DIR}/${lang}/${id}.yml`;
    const data: Record<string, unknown> = {
      id,
      locale: lang,
      page,
      after,
      order,
      draft: false,
      type,
      heading: heading[lang],
    };
    if (text[lang]) data.text = text[lang];
    if (imagePath) {
      data.image = relativePath(file, imagePath);
      data.imageAlt = alt[lang];
    }
    if (buttons.length) data.buttons = buttons.map((button) => button[lang]);
    if (cards.length) data.cards = cards.map((card) => card[lang]);
    additions.push({ path: file, contents: utf8(fileText(data)) });
  }
  await commit(
    env,
    head,
    { headline: `Add content block ${id}` },
    { additions },
  );
  return { notice: 'block-added' };
}

async function moveBlock(env: Env, form: FormData, id: string) {
  const { head, blocks, texts } = await loadBlocks(env);
  const block = blocks.find((item) => item.id === id);
  if (!block) return { error: 'block-missing' };
  const [page, after] = String(form.get(`place-${id}`) ?? '').split(':') as [
    Page,
    string,
  ];
  const order = Number(form.get(`order-${id}`));
  if (
    !SECTIONS[page] ||
    !(
      after === 'end' || (SECTIONS[page] as readonly string[]).includes(after)
    ) ||
    !Number.isInteger(order) ||
    order < -99 ||
    order > 999
  )
    return { error: 'block-invalid' };
  const draft = form.get(`draft-${id}`) !== null;
  const additions: Addition[] = [];
  for (const path of [block.files.vi, block.files.en]) {
    const source = texts.find((file) => file.path === path)?.text;
    if (source === undefined) return { error: 'block-missing' };
    const doc = parseDocument(source);
    doc.set('page', page);
    doc.set('after', after);
    doc.set('order', order);
    doc.set('draft', draft);
    additions.push({ path, contents: utf8(doc.toString(yamlOptions)) });
  }
  await commit(
    env,
    head,
    { headline: `Move content block ${id}` },
    { additions },
  );
  return { notice: 'block-moved' };
}

async function deleteBlock(env: Env, id: string) {
  const { head, blocks, texts } = await loadBlocks(env);
  const block = blocks.find((item) => item.id === id);
  if (!block) return { error: 'block-missing' };
  const files = [block.files.vi, block.files.en];
  // Only files that exist: deleting a missing one fails the whole commit.
  const present = files.filter((path) =>
    texts.some((file) => file.path === path),
  );
  await commit(
    env,
    head,
    { headline: `Delete content block ${id}` },
    { deletions: present },
  );
  await discardEdits(env, { files });
  return { notice: 'block-deleted' };
}

async function uploadPicture(env: Env, form: FormData) {
  const upload = await readImage(form.get('upload'));
  if (!upload) return { error: 'media-empty' };
  if (upload === 'too_large') return { error: 'media-too-large' };
  if (upload === 'bad_file') return { error: 'media-type' };
  const head = await headSha(env);
  await commit(
    env,
    head,
    { headline: `Add picture ${upload.path.split('/').pop()}` },
    { additions: [{ path: upload.path, contents: toBase64(upload.bytes) }] },
  );
  return { notice: 'media-uploaded' };
}

/**
 * Handles a "content-…" action posted to /admin/manage. Returns a notice
 * code for the redirect, or a page to show (the add form with its errors).
 */
export async function contentAction(
  env: Env,
  action: string,
  form: FormData,
  back: string,
  log: (action: string, target: string, detail?: string) => Promise<void>,
): Promise<Outcome> {
  try {
    if (action === 'content-publish') {
      const { sha, count } = await publishEdits(env);
      if (!sha) return { notice: 'content-nothing' };
      await log('content-publish', `${count} chỗ sửa`, sha.slice(0, 12));
      return { notice: 'content-published' };
    }
    if (action === 'content-discard-all') {
      const count = await discardEdits(env);
      await log('content-discard', 'tất cả', `${count ?? 0} chỗ`);
      return { notice: 'content-discarded' };
    }
    if (action.startsWith('content-discard:')) {
      const key = action.slice('content-discard:'.length);
      if ((await discardEdits(env, { key })) === null)
        return { error: 'block-invalid' };
      await log('content-discard', key);
      return { notice: 'content-discarded' };
    }
    if (action === 'content-block-add') {
      const result = await addBlock(env, form, back);
      if ('notice' in result)
        await log('block-add', String(form.get('headingVi') ?? ''));
      return result;
    }
    const target = action.split(':')[1] ?? '';
    if (action.startsWith('content-block-move:') && ID.test(target)) {
      const result = await moveBlock(env, form, target);
      if ('notice' in result) await log('block-move', target);
      return result;
    }
    if (action.startsWith('content-block-delete:') && ID.test(target)) {
      const result = await deleteBlock(env, target);
      if ('notice' in result) await log('block-delete', target);
      return result;
    }
    if (action === 'content-media-upload') {
      const result = await uploadPicture(env, form);
      if ('notice' in result) await log('media-upload', 'thư viện ảnh');
      return result;
    }
    return { error: 'block-invalid' };
  } catch (error) {
    if (!(error instanceof RepoError)) throw error;
    console.error('content action', action, error.code, error.message);
    return {
      error:
        error.code === 'commit_failed'
          ? 'content-conflict'
          : error.code === 'no_token'
            ? 'content-token'
            : error.code === 'field'
              ? 'content-field'
              : 'content-github',
    };
  }
}

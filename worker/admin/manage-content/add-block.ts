// Adding a block: reading the form, then one commit with the new file (and its picture).

import { relativePath } from '../../editing/live';
import {
  type Addition,
  commit,
  listFiles,
  toBase64,
  utf8,
} from '../../editing/repo';
import { type Env, randomToken } from '../../env';
import { readImage } from './library';
import {
  BLOCK_DIR,
  type BlockType,
  fileText,
  ID,
  LIBRARY,
  LINK,
  loadBlocks,
  oneLine,
  type Page,
  SECTIONS,
  slug,
  TYPES,
} from './model';
import { addForm } from './page';

export type Outcome =
  { notice: string } | { page: string; title: string } | { error: string };

export async function addBlock(env: Env, form: FormData, back: string) {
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

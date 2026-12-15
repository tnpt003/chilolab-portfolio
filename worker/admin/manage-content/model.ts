// What a content block is, where it may go, reading the blocks from the
// repository and writing a block file.

import { parseDocument, stringify } from 'yaml';
import { readFolders } from '../../editing/repo';
import { type Env } from '../../env';

// Keep in step with pageSections in src/collections/shared.ts.
export const SECTIONS = {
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
export type Page = keyof typeof SECTIONS;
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
export const TYPES = {
  text: 'Chữ (tiêu đề + đoạn văn)',
  media: 'Ảnh + chữ',
  cta: 'Kêu gọi hành động (nút)',
  cards: 'Danh sách thẻ',
} as const;
export type BlockType = keyof typeof TYPES;

export const BLOCK_DIR = 'src/content/blocks';
export const UPLOAD_DIR = 'src/assets/live';
// Pictures the library shows and blocks may use. Certificates stay out: they
// hold personal details (src/assets/certificates/README.md).
export const LIBRARY =
  /^src\/assets\/(?!certificates\/)[\w./-]+\.(?:png|jpe?g|webp)$/i;
export const LINK = /^(\/|https:\/\/|mailto:)/;
export const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const places = () =>
  (Object.keys(SECTIONS) as Page[]).flatMap((page) =>
    [...SECTIONS[page], 'end'].map(
      (section) =>
        [
          `${page}:${section}`,
          `${PAGE_NAMES[page]} → ${section === 'end' ? 'cuối trang' : `sau “${SECTION_NAMES[section]}”`}`,
        ] as const,
    ),
  );
export const placeLabel = (page: string, after: string) =>
  places().find(([value]) => value === `${page}:${after}`)?.[1] ??
  `${page}:${after}`;

export type Block = {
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
export async function loadBlocks(env: Env) {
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

/** One line of text: whitespace runs become one space. */
export const oneLine = (value: File | string | null, max: number) => {
  if (typeof value !== 'string') return '';
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : null;
};

export function slug(text: string) {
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

export const yamlOptions = { lineWidth: 0, singleQuote: true } as const;
export const fileText = (data: Record<string, unknown>) =>
  `# Khối nội dung, tạo ở /admin/manage/content. Chữ sửa được trên trang.\n${stringify(data, yamlOptions)}`;

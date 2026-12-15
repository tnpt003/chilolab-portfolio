// Which fields can be edited on the page: reading a data-cms key, checking
// and cleaning a change.

import { isScalar, parseDocument, stringify } from 'yaml';

const MAX_TEXT = 2000;
export const MAX_IMAGE = 8 * 1024 * 1024;
export const IMAGE_PREFIX = 'cms/';
export const ASSET_DIR = 'src/assets/live';

// Only content files, never code or config.
const FILE =
  /^src\/content\/(?:(?:ui|profile)\/(?:vi|en)\.yml|(?:projects|notes)\/(?:vi|en)\/[a-z0-9-]+\.md|versions\/(?:vi|en)\/[a-z0-9-]+\/[a-z0-9.-]+\.md|blocks\/(?:vi|en)\/[a-z0-9-]+\.yml)$/;
const SEGMENT = /^(?:[A-Za-z_][A-Za-z0-9_]*|\d{1,3})$/;
// Values that are not prose: identifiers, states, dates and links stay in
// the CMS form, where their rules are checked.
const LOCKED =
  /^(?:id|locale|slug|kind|type|page|after|order|draft|status|version|project|part|updated|releasedAt|publishedAt|featuredVersion|toeicScore|toeicYear|video|href|.*Url)$/;
const IMAGE_FIELD = /^(?:image|portrait|shareImage)$/;

export type Kind = 'text' | 'image';
export type Field = {
  file: string;
  path: string;
  segments: (string | number)[];
};

/** "<file>#<path>" from a data-cms attribute, checked; null when invalid. */
export function parseKey(key: unknown, kind: Kind): Field | null {
  if (typeof key !== 'string' || key.length > 300) return null;
  const at = key.indexOf('#');
  if (at < 0) return null;
  const file = key.slice(0, at);
  const path = key.slice(at + 1);
  const parts = path.split('.');
  if (!FILE.test(file) || !parts.every((part) => SEGMENT.test(part)))
    return null;
  if (/^\d/.test(parts[0]!)) return null;
  const last = parts.at(-1)!;
  if (parts.some((part) => LOCKED.test(part))) return null;
  if ((kind === 'image') !== IMAGE_FIELD.test(last)) return null;
  return {
    file,
    path,
    segments: parts.map((part) => (/^\d+$/.test(part) ? Number(part) : part)),
  };
}

/** The same file in the other language (pictures are shared by both). */
export function otherLanguage(file: string) {
  return file.replace(/(\/|^)(vi|en)(\/|\.yml$)/, (_, before, lang, after) =>
    [before, lang === 'vi' ? 'en' : 'vi', after].join(''),
  );
}

export class LiveError extends Error {}

/**
 * Sets one text value in a YAML file or a Markdown file's front matter,
 * changing only that value's characters, so comments, quotes and layout of
 * the rest of the file stay exactly as they were.
 */
export function setField(
  source: string,
  file: string,
  segments: (string | number)[],
  value: string,
) {
  let offset = 0;
  let yaml = source;
  if (file.endsWith('.md')) {
    const match = /^---\r?\n([\s\S]*?\r?\n)?---(?:\r?\n|$)/.exec(source);
    if (!match) throw new LiveError(`${file}: no front matter`);
    offset = match[0].indexOf('\n') + 1;
    yaml = match[1] ?? '';
  }
  const doc = parseDocument(yaml);
  if (doc.errors.length) throw new LiveError(`${file}: YAML does not parse`);
  const node = doc.getIn(segments, true);
  const where = `${file}#${segments.join('.')}`;
  if (!isScalar(node) || typeof node.value !== 'string' || !node.range)
    throw new LiveError(`${where} is not a text field`);
  const [start, end] = node.range;
  const old = yaml.slice(start, end);
  const scalar = stringify(value, { lineWidth: 0, singleQuote: true }).replace(
    /\n$/,
    '',
  );
  if (scalar.includes('\n')) throw new LiveError(`${where}: one line only`);
  // A block scalar's range ends with its newline; keep it.
  const tail = old.slice(old.trimEnd().length);
  return (
    source.slice(0, offset + start) + scalar + tail + source.slice(offset + end)
  );
}

/** One line of plain text: control characters and line breaks removed. */
export function cleanText(value: unknown) {
  if (typeof value !== 'string') return null;
  const clean = value
    // Control characters, then any run of whitespace (\s also matches line
    // breaks and the Unicode line separators) becomes one space.
    .replace(/[\x00-\x1f\x7f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length >= 1 && clean.length <= MAX_TEXT ? clean : null;
}

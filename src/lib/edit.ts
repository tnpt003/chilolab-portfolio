import type { Locale } from './content';

// Links from the public pages into Sveltia CMS (/admin), used by the owner
// bar and the per-section edit buttons in Base.astro. They only appear for
// a confirmed owner session; /admin itself stays owner-only (worker/editing/cms.ts).
// Collection and file names must match public/admin/config/*.yml. Each entry
// holds both languages (Sveltia i18n), so the link is the same for VI and EN;
// the locale argument is kept for callers and future per-language links.

const cms = (collection: string, entry: string) =>
  `/admin#/collections/${collection}/entries/${encodeURIComponent(entry)}`;

/** Interface text: homepage, menu, footer, buttons. */
export const editUi = (_locale: Locale) => cms('ui', 'ui');

/** About page and the homepage teaser and facts. */
export const editProfile = (_locale: Locale) => cms('profile', 'profile');

/** A project page and its homepage row. */
export const editProject = (_locale: Locale, slug: string) =>
  cms('projects', slug);

/** CMS collection per project for version notes. */
const versionCollections: Record<string, string> = {
  'pet-desktop': 'pet_versions',
  'pagespeed-auth-auditor': 'auditor_versions',
};

/** A version note; undefined for a project without a CMS collection. */
export function editVersion(_locale: Locale, project: string, id: string) {
  const collection = versionCollections[project];
  // Entry ids are "<locale>/<project>/<file>"; the CMS names entries by file.
  return collection ? cms(collection, id.split('/').pop()!) : undefined;
}

/** A note at /notes/<slug>; the CMS names entries by file (the slug). */
export const editNote = (_locale: Locale, slug: string) => cms('notes', slug);

// On-page editing (worker/editing/live.ts): an element whose whole content is one
// text field carries data-cms="<file>#<path>", so the owner can type into it
// and the Worker can write the new text into every page at once. Put it only
// on an element holding nothing but that text (no icons, no other words).
// Pictures use data-cms-image on the <img>. The path is the field's place in
// the YAML (dots, list items by number), e.g. "menu.header.0.label".

export const uiFile = (locale: Locale) => `src/content/ui/${locale}.yml`;
export const profileFile = (locale: Locale) =>
  `src/content/profile/${locale}.yml`;

/** Attributes for an element showing one text field. */
export const field = (file: string | undefined, path: string) =>
  file ? { 'data-cms': `${file}#${path}` } : {};

/** Attributes for an <img> showing one picture field. */
export const imageField = (file: string | undefined, path: string) =>
  file ? { 'data-cms-image': `${file}#${path}` } : {};

/** The privacy policy: the website, Desktop Pet or Auditor part. */
export const editPrivacy = (
  _locale: Locale,
  part: 'site' | 'app' | 'auditor',
) => cms('privacy', `privacy_${part}`);

/** The terms of use. */
export const editTerms = (_locale: Locale) => cms('terms', 'terms');

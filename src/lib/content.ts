import { getCollection } from 'astro:content';
export type Locale = 'vi' | 'en';
export const locales: Locale[] = ['vi', 'en'];
export function pathFor(locale: Locale, slug = '') {
  const base = locale === 'en' ? '/en' : '';
  return slug ? `${base}/${slug}` : base || '/';
}
// Keep CMS/loading decisions here, outside page templates.
export async function listProjects(locale: Locale) {
  const all = await getCollection('projects');
  const published = all.filter(({ data }) => !data.draft);
  for (const { data } of published) {
    for (const translation of locales) {
      const matches = published.filter(
        ({ data: candidate }) =>
          candidate.slug === data.slug && candidate.locale === translation,
      );
      if (matches.length !== 1)
        throw new Error(
          `Project ${data.slug} must have exactly one published ${translation} translation.`,
        );
    }
  }
  const entries = published.filter(({ data }) => data.locale === locale);
  return entries.sort((a, b) => a.data.order - b.data.order);
}

/**
 * The website itself (kind "site") is a project entry for its comments and
 * feedback, but its page is /about (About this website), not /<slug>, and it
 * is not listed among the apps (owner's choice, 2026-12-02).
 */
export function projectPath(
  locale: Locale,
  project: { slug: string; kind: string },
) {
  return pathFor(locale, project.kind === 'site' ? 'about' : project.slug);
}

/** The apps shown as projects: every project except the website itself. */
export async function listApps(locale: Locale) {
  return (await listProjects(locale)).filter(
    ({ data }) => data.kind !== 'site',
  );
}

/** The website's own entry (src/content/projects/<locale>/*.md, kind site). */
export async function getSiteProject(locale: Locale) {
  const site = (await listProjects(locale)).filter(
    ({ data }) => data.kind === 'site',
  );
  if (site.length !== 1)
    throw new Error('Exactly one project must have kind "site" (/about).');
  return site[0]!;
}

/** About-page copy for a locale, from src/content/profile/<locale>.yml. */
export async function getProfile(locale: Locale) {
  const entries = await getCollection('profile');
  for (const language of locales)
    if (entries.filter(({ data }) => data.locale === language).length !== 1)
      throw new Error(`Profile needs exactly one ${language} file.`);
  const [vi, en] = locales.map(
    (language) => entries.find(({ data }) => data.locale === language)!.data,
  );
  if (vi.toeicScore !== en.toeicScore || vi.toeicYear !== en.toeicYear)
    throw new Error('TOEIC score and year must match in both profile files.');
  const badges = (data: typeof vi) =>
    data.credentials.map(({ url }) => url).join();
  if (badges(vi) !== badges(en))
    throw new Error('Credentials must match in both profile files.');
  return entries.find(({ data }) => data.locale === locale)!.data;
}

/**
 * Interface text for a locale, from src/content/ui/<locale>.yml (CMS:
 * Chữ giao diện). Placeholders such as {n} must be the same in both languages.
 */
export async function getUi(locale: Locale) {
  const entries = await getCollection('ui');
  const byLocale = (language: Locale) => {
    const found = entries.filter(({ data }) => data.locale === language);
    if (found.length !== 1)
      throw new Error(`Interface text needs exactly one ${language} file.`);
    return found[0].data;
  };
  const marks = (text: string) => [...text.matchAll(/\{\w+\}/g)].sort().join();
  const compare = (vi: unknown, en: unknown, path: string) => {
    if (typeof vi === 'string' && typeof en === 'string') {
      if (marks(vi) !== marks(en))
        throw new Error(`Placeholders differ between vi and en at ${path}.`);
    } else if (vi && en && typeof vi === 'object' && typeof en === 'object')
      for (const key of Object.keys(vi))
        compare(
          (vi as Record<string, unknown>)[key],
          (en as Record<string, unknown>)[key],
          `${path}.${key}`,
        );
  };
  compare(byLocale('vi'), byLocale('en'), 'ui');
  return byLocale(locale);
}

/**
 * The privacy policy for a locale (src/content/privacy/<locale>/site.md,
 * app.md and auditor.md). Both languages must carry the same `updated` date.
 */
export async function getPrivacy(locale: Locale) {
  const entries = await getCollection('privacy');
  const find = (language: Locale, part: 'site' | 'app' | 'auditor') => {
    const found = entries.filter(
      ({ data }) => data.locale === language && data.part === part,
    );
    if (found.length !== 1)
      throw new Error(
        `Privacy policy needs exactly one ${language} ${part} part.`,
      );
    return found[0];
  };
  for (const language of locales) {
    find(language, 'app');
    find(language, 'auditor');
  }
  if (find('vi', 'site').data.updated !== find('en', 'site').data.updated)
    throw new Error(
      'Privacy policy: the updated date must match in vi and en.',
    );
  return {
    site: find(locale, 'site'),
    app: find(locale, 'app'),
    auditor: find(locale, 'auditor'),
  };
}

/**
 * The terms of use for a locale (src/content/terms/<locale>/terms.md). Both
 * languages must carry the same `updated` date.
 */
export async function getTerms(locale: Locale) {
  const entries = await getCollection('terms');
  const find = (language: Locale) => {
    const found = entries.filter(({ data }) => data.locale === language);
    if (found.length !== 1)
      throw new Error(`Terms of use need exactly one ${language} file.`);
    return found[0];
  };
  if (find('vi').data.updated !== find('en').data.updated)
    throw new Error('Terms of use: the updated date must match in vi and en.');
  return find(locale);
}

/**
 * Content blocks for a page (src/content/blocks, added at
 * /admin/manage/content): after(section) gives the blocks that follow a
 * section, end(shown) those for the end of the page, including any whose
 * section is hidden in the layout. Every block needs both languages, agreeing on everything
 * but the text.
 */
export async function listBlocks(locale: Locale, page: 'home' | 'about') {
  const all = await getCollection('blocks');
  const shared = (data: (typeof all)[number]['data']) =>
    JSON.stringify([
      data.page,
      data.after,
      data.order,
      data.type,
      data.draft,
      data.image?.src ?? null,
      data.buttons.length,
      data.cards.length,
    ]);
  for (const { data } of all) {
    const pair = locales.map((language) =>
      all.filter(
        ({ data: other }) => other.id === data.id && other.locale === language,
      ),
    );
    if (pair.some((found) => found.length !== 1))
      throw new Error(`Block ${data.id} needs exactly one vi and one en file.`);
    if (shared(pair[0]![0]!.data) !== shared(pair[1]![0]!.data))
      throw new Error(
        `Block ${data.id}: vi and en differ in page, place, order, type, draft, picture or number of buttons/cards.`,
      );
  }
  const blocks = all
    .filter(
      ({ data }) => data.locale === locale && data.page === page && !data.draft,
    )
    .sort(
      (a, b) =>
        a.data.order - b.data.order || a.data.id.localeCompare(b.data.id),
    );
  return {
    after: (section: string) =>
      blocks.filter(({ data }) => data.after === section),
    end: (shown: readonly string[]) =>
      blocks.filter(
        ({ data }) => data.after === 'end' || !shown.includes(data.after),
      ),
  };
}

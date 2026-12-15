import { getCollection } from 'astro:content';
import { listProjects, locales, pathFor, type Locale } from './content';

export function versionPath(locale: Locale, project: string, version?: string) {
  return pathFor(locale, `${project}/versions${version ? `/${version}` : ''}`);
}

export async function listVersions(locale: Locale, project: string) {
  const entries = (await getCollection('versions')).filter(
    ({ data }) => !data.draft,
  );
  const projects = await listProjects(locale);
  for (const { data } of entries) {
    if (
      !projects.some(({ data: candidate }) => candidate.slug === data.project)
    )
      throw new Error(`Unknown project in version note: ${data.project}`);
    for (const language of locales) {
      const matches = entries.filter(
        ({ data: candidate }) =>
          candidate.project === data.project &&
          candidate.version === data.version &&
          candidate.locale === language,
      );
      if (matches.length !== 1)
        throw new Error(
          `${data.project} ${data.version} needs exactly one published ${language} version note.`,
        );
      if (
        matches[0].data.status !== data.status ||
        matches[0].data.order !== data.order ||
        matches[0].data.releasedAt !== data.releasedAt
      )
        throw new Error(
          `Version metadata differs between translations: ${data.project} ${data.version}`,
        );
    }
  }
  return entries
    .filter(({ data }) => data.locale === locale && data.project === project)
    .sort(
      (a, b) =>
        b.data.order - a.data.order ||
        b.data.version.localeCompare(a.data.version, 'en', { numeric: true }),
    );
}

/** Newest published release that offers a download, for the product page. */
export async function latestDownload(locale: Locale, project: string) {
  return (await listVersions(locale, project)).find(
    ({ data }) => data.status === 'released' && data.downloadUrl,
  );
}

/**
 * Release shown in the project's download panel: the version chosen in the CMS
 * (featuredVersion), otherwise the newest published release with a download.
 */
export async function featuredDownload(
  locale: Locale,
  project: string,
  featured?: string,
) {
  if (!featured) return latestDownload(locale, project);
  const entry = (await listVersions(locale, project)).find(
    ({ data }) => data.version === featured,
  );
  if (!entry || entry.data.status !== 'released' || !entry.data.downloadUrl)
    throw new Error(
      `${project}: featuredVersion ${featured} must be a released version with a download link.`,
    );
  return entry;
}

/**
 * Turn a pinned GitHub release asset link into the always-latest form, so the
 * download buttons follow new releases without a site rebuild. Version posts
 * keep their pinned links; only the buttons use this. Requires the asset name
 * to stay the same across releases (PetComputer-win-Setup.exe, ...).
 */
export function alwaysLatest(url: string) {
  return url.replace(
    /^(https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/)download\/[^/]+\//,
    '$1latest/download/',
  );
}

// Sections shown under "What's new" on the project page, in order of
// preference: the highlights, or the fixes for a fix-only release. The
// version page keeps the same section open (src/components/versions/VersionTopics.astro).
export const highlightHeadings = [
  ['Highlights', 'Điểm mới nổi bật'],
  ['Fixes', 'Sửa lỗi'],
];

/**
 * The highlights of a version post as HTML: the body of its "Highlights"
 * section (or "Fixes"), which holds bullet lists and short paragraphs with
 * **bold**, `code` and [links](...). Empty when the post has neither.
 */
export function versionHighlights(body: string) {
  const sections = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const line of body.split(/\r?\n/)) {
    const heading = /^## (.+?)\s*$/.exec(line);
    if (heading) sections.set(heading[1]!, (current = []));
    else current?.push(line);
  }
  const lines = highlightHeadings
    .map((names) => names.map((name) => sections.get(name)).find(Boolean))
    .find(Boolean);
  if (!lines) return '';
  const inline = (text: string) =>
    text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(
        /\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]+)\)/g,
        '<a href="$2">$1</a>',
      );
  const html: string[] = [];
  let list = false;
  for (const line of lines) {
    const item = /^[-*] (.+)$/.exec(line);
    if (item) {
      if (!list) html.push('<ul>');
      list = true;
      html.push(`<li>${inline(item[1]!)}</li>`);
      continue;
    }
    if (list) html.push('</ul>');
    list = false;
    if (line.trim()) html.push(`<p>${inline(line.trim())}</p>`);
  }
  if (list) html.push('</ul>');
  return html.join('');
}

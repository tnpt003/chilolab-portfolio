import { getCollection } from 'astro:content';
import { locales, pathFor, type Locale } from './content';

export function notePath(locale: Locale, slug?: string) {
  return pathFor(locale, `notes${slug ? `/${slug}` : ''}`);
}

/**
 * Notes for one language, newest first. Drafts appear only in `npm run dev`,
 * so the owner can read them locally before publishing. Every note needs its
 * translation with the same slug, draft flag and date.
 */
export async function listNotes(locale: Locale) {
  const entries = (await getCollection('notes')).filter(
    ({ data }) => import.meta.env.DEV || !data.draft,
  );
  for (const { data } of entries) {
    for (const language of locales) {
      const matches = entries.filter(
        ({ data: candidate }) =>
          candidate.slug === data.slug && candidate.locale === language,
      );
      if (matches.length !== 1)
        throw new Error(
          `Note ${data.slug} needs exactly one ${language} translation.`,
        );
      if (
        matches[0].data.draft !== data.draft ||
        matches[0].data.publishedAt !== data.publishedAt
      )
        throw new Error(
          `Note metadata differs between translations: ${data.slug}`,
        );
    }
  }
  return entries
    .filter(({ data }) => data.locale === locale)
    .sort(
      (a, b) =>
        (b.data.publishedAt ?? '9999').localeCompare(
          a.data.publishedAt ?? '9999',
        ) || a.data.slug.localeCompare(b.data.slug),
    );
}

// Pieces used by more than one collection: icons, menu links, the sections
// of each page (blocks are placed after one of them).

import { z } from 'zod';

// Icons the CMS may pick for About-page items (names from Icon.astro).
export const icon = z.enum([
  'briefcase',
  'graduation',
  'testing',
  'code',
  'phone',
  'database',
  'braces',
  'terminal',
  'chip',
  'globe',
  'award',
  'download',
  'archive',
  'history',
  'message',
  'shield',
  'user',
  'folder',
  'sparkle',
  'branch',
  'cat',
  'image',
  'mail',
  'login',
  'network',
]);
export const line = z.string().min(1);
// A menu link: a path inside the site, an https:// link or a mailto: address.
export const menuLink = z.object({
  label: line,
  href: z
    .string()
    .regex(/^(\/|https:\/\/|mailto:)/, 'Use /path, https://… or mailto:…'),
});

// An ordered list of page sections: each at most once, the hero required.
export const sectionList = <const T extends readonly [string, ...string[]]>(
  names: T,
) =>
  z
    .array(z.enum(names))
    .min(1)
    .refine((list) => new Set(list).size === list.length, 'Each section once.')
    .refine((list) => list.includes('hero' as T[number]), 'Keep the hero.');

// Content blocks the owner adds from /admin/manage/content (Drupal-style):
// one YAML file per block and locale (src/content/blocks/<locale>/<id>.yml),
// shown on the homepage or the About page after one of its sections, or at
// the end. Both languages share id, page, place, order, type, draft and the
// picture (checked in src/lib/content.ts); the text is per language.
export const pageSections = {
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
export const blockLink = z
  .string()
  .regex(/^(\/|https:\/\/|mailto:)/, 'Use /path, https://… or mailto:…');

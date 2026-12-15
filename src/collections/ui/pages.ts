// Menu, page layouts (which sections show, in which order), version
// and note pages, and the slime's lines.
import { z } from 'zod';
import { line, menuLink, sectionList } from '../shared';

export const menu = z.object({
  header: z.array(menuLink).min(1),
  projectsTitle: line,
  footer: z.array(z.object({ title: line, links: z.array(menuLink).min(1) })),
});
// Which sections the homepage and About page show, in order. The hero
// holds the page heading, so it must stay.

export const layout = z.object({
  home: sectionList(['hero', 'projects', 'me', 'about']),
  about: sectionList([
    'hero',
    'experience',
    'how',
    'skills',
    'journey',
    'courses',
    'built',
    'languages',
    'contact',
  ]),
});
// Version index, version notes and download panels.

export const versions = z.object({
  heading: line,
  intro: line,
  all: line,
  read: line,
  empty: line,
  back: line,
  source: line,
  downloadLatest: line,
  portable: line,
  latestHeading: line,
  latestInstaller: line,
  feedback: line,
  discuss: line,
  latestNotes: line,
  /** Newest release on the project page; {version} e.g. 1.5.2. */
  whatsNew: line,
  whatsNewIntro: line,
  date: line,
  pending: line,
  released: line,
  preview: line,
  development: line,
});
// The notes index (/notes) and each note page.

export const notes = z.object({
  heading: line,
  intro: line,
  empty: line,
  all: line,
  read: line,
  published: line,
  draft: line,
});
// The slime host's lines (SlimeHost.astro): alt text and one greeting per
// page. project: {title} is the project's name.

export const slime = z.object({
  alt: line,
  home: line,
  about: line,
  project: line,
  notes: line,
  note: line,
  versions: line,
  feedback: line,
  privacy: line,
});

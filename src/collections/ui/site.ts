// Homepage and site-wide text (ui.site).
import { z } from 'zod';
import { line } from '../shared';

export const site = z.object({
  projects: line,
  me: line,
  about: line,
  switch: line,
  homeTitle: line,
  title: line,
  intro: line,
  metaDescription: line,
  explore: line,
  aboutCta: line,
  hello: line,
  stack: line,
  skillsHeading: line,
  portraitAlt: line,
  selected: line,
  detail: line,
  back: line,
  aboutText: line,
  /** Link from the home page's About section to /about. */
  aboutSite: line,
  preview: line,
  footer: line,
  /** Footer copyright line; {year} is the current year. */
  copyright: line,
  /** Brand name beside the logo (header and footer). */
  brand: line,
  demo: line,
  repo: line,
  download: line,
});

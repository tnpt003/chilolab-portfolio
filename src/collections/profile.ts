// The owner's profile, used by the About page and homepage.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';
import { icon, line } from './shared';

// The About page and the homepage teaser, one YAML file per locale
// (src/content/profile/<locale>.yml), edited in the CMS.
export const profile = defineCollection({
  loader: glob({
    pattern: '*.yml',
    base: './src/content/profile',
    generateId: ({ entry }) => entry.replace(/\.yml$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      locale: z.enum(['vi', 'en']),
      pageTitle: line,
      metaDescription: line,
      // Full name, shown small above the About heading.
      fullName: line.optional(),
      heading: line,
      lead: line,
      teaser: line,
      readMore: line,
      facts: z.array(z.object({ icon, text: line })).min(1),
      emailMe: line,
      seeProjects: line,
      github: line,
      linkedin: line,
      petAlt: line,
      /** Portrait on the homepage and the About page; alt is site.portraitAlt. */
      portrait: image(),
      experienceTitle: line,
      role: line,
      /** Employer name; left out on purpose (owner's choice 2026-12-15). */
      company: line.optional(),
      jobPeriod: line,
      current: line,
      duties: z.array(line).default([]),
      educationTitle: line,
      education: line,
      educationPeriod: line,
      howTitle: line,
      howIntro: line,
      steps: z.array(z.object({ icon, title: line, text: line })).default([]),
      skillsTitle: line,
      skillsIntro: line,
      skills: z
        .array(z.object({ icon, name: line, items: z.array(line).min(1) }))
        .default([]),
      journeyTitle: line,
      journeyKinds: z.object({ study: line, work: line, release: line }),
      journey: z
        .array(
          z.object({
            kind: z.enum(['study', 'work']),
            year: z.number().int().min(1990).max(2100),
            // YYYY-MM or YYYY-MM-DD when the month is known. The CMS may
            // write an unquoted date, which the parser turns into Date.
            date: z.preprocess(
              (value) =>
                value instanceof Date
                  ? value.toISOString().slice(0, 10)
                  : value,
              z
                .string()
                .regex(/^\d{4}-\d{2}(?:-\d{2})?$/)
                .optional(),
            ),
            label: line.optional(),
            title: line,
            text: line.optional(),
          }),
        )
        .default([]),
      releaseTitle: line,
      releaseCount: line,
      coursesTitle: line,
      /** Certificates with a badge and a public page that verifies them. */
      credentials: z
        .array(
          z.object({
            name: line,
            issuer: line,
            text: line,
            image: image(),
            url: z.url({ protocol: /^https$/ }),
          }),
        )
        .default([]),
      credentialVerify: line,
      courses: z.array(line).default([]),
      coursesNote: line,
      builtTitle: line,
      builtIntro: line,
      // One line per project on what the owner did, by project slug.
      builtRoles: z.array(z.object({ project: line, text: line })).default([]),
      languagesTitle: line,
      english: line,
      // TOEIC: leave empty until the owner has the real certificate. Must be
      // the same in both languages (checked in src/lib/content.ts).
      toeicScore: z.number().int().min(10).max(990).optional(),
      toeicYear: z.number().int().min(2000).max(2100).optional(),
      toeicLabel: line,
      toeicAlt: line,
      toeicOpen: line,
      contactTitle: line,
      contactText: line,
    }),
});

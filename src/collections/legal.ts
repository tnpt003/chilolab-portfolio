// Privacy policy and terms of use (src/content/privacy, src/content/terms).

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';
import { line } from './shared';

// The privacy policy (/privacy), edited in the CMS: per locale a site part
// (title, intro, date), an app part shown under #desktop-pet, the section
// the app's EULA points to, and an auditor part under #pagespeed-auth-auditor.
// src/content/privacy/<locale>/<part>.md.
export const privacy = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/privacy',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z
    .object({
      locale: z.enum(['vi', 'en']),
      part: z.enum(['site', 'app', 'auditor']),
      title: line,
      description: line.optional(),
      lead: line.optional(),
      updatedLabel: line.optional(),
      updated: z.preprocess(
        (value) =>
          value instanceof Date ? value.toISOString().slice(0, 10) : value,
        z.iso.date().optional(),
      ),
    })
    .superRefine((data, ctx) => {
      if (
        data.part === 'site' &&
        !(data.description && data.lead && data.updatedLabel && data.updated)
      )
        ctx.addIssue({
          code: 'custom',
          message:
            'The site part needs description, lead, updatedLabel and updated.',
        });
    }),
});

// The website's terms of use (/terms), edited in the CMS:
// src/content/terms/<locale>/terms.md. Both languages share the updated date.
export const terms = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/terms',
    generateId: ({ entry }) => entry.replace(/.md$/, ''),
  }),
  schema: z.object({
    locale: z.enum(['vi', 'en']),
    title: line,
    description: line,
    lead: line,
    updatedLabel: line,
    updated: z.preprocess(
      (value) =>
        value instanceof Date ? value.toISOString().slice(0, 10) : value,
      z.iso.date(),
    ),
  }),
});

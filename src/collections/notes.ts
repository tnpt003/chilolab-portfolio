// Notes / blog posts (src/content/notes).

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

// Short posts at /notes/<slug> (src/content/notes/<locale>/<slug>.md). A
// draft shows only in `npm run dev`; a published note needs its date.
export const notes = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/notes',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z
    .object({
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      locale: z.enum(['vi', 'en']),
      title: z.string().min(1),
      summary: z.string().min(1),
      draft: z.boolean().default(false),
      // The CMS writes unquoted YAML dates, which the parser turns into Date.
      publishedAt: z.preprocess(
        (value) =>
          value instanceof Date ? value.toISOString().slice(0, 10) : value,
        z.iso.date().optional(),
      ),
    })
    .superRefine((data, ctx) => {
      if (!data.draft && !data.publishedAt)
        ctx.addIssue({
          code: 'custom',
          message: 'A published note needs publishedAt.',
        });
    }),
});

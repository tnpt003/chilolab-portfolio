// Version notes (src/content/versions/<locale>/<project>/<version>.md).

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

export const versions = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/versions',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: ({ image }) =>
    z
      .object({
        project: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        version: z.string().regex(/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/),
        locale: z.enum(['vi', 'en']),
        title: z.string().min(1),
        summary: z.string().min(1),
        status: z.enum(['released', 'preview', 'development']),
        order: z.number().int().nonnegative(),
        draft: z.boolean().default(false),
        // The CMS writes unquoted YAML dates, which the parser turns into Date.
        releasedAt: z.preprocess(
          (value) =>
            value instanceof Date ? value.toISOString().slice(0, 10) : value,
          z.iso.date().optional(),
        ),
        sourceUrl: z.url({ protocol: /^https?$/ }).optional(),
        downloadUrl: z.url({ protocol: /^https?$/ }).optional(),
        portableUrl: z.url({ protocol: /^https?$/ }).optional(),
        // Pictures of this version, shown with its notes and, for the newest
        // release, on the project page. caption says where a picture is from.
        media: z
          .array(
            z.object({
              image: image(),
              alt: z.string().min(1),
              caption: z.string().min(1).optional(),
            }),
          )
          .default([]),
      })
      .superRefine((data, ctx) => {
        if (
          data.status !== 'released' &&
          (data.releasedAt || data.downloadUrl || data.portableUrl)
        )
          ctx.addIssue({
            code: 'custom',
            message:
              'Only released versions may have a release date or download URL.',
          });
      }),
});

// Project pages (src/content/projects/<locale>/<slug>.md).

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

export const projects = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/projects',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      locale: z.enum(['vi', 'en']),
      description: z.string(),
      kind: z.enum(['pet', 'auditor', 'site']),
      order: z.number(),
      // Technologies shown as tags on the homepage and About page.
      stack: z.array(z.string().min(1)).default([]),
      draft: z.boolean().default(false),
      preview: z
        .object({
          image: image(),
          alt: z.string().min(1),
          caption: z.string().min(1).optional(),
        })
        .optional(),
      video: z
        .string()
        .regex(/^\/media\/[a-z0-9-]+\.mp4$/)
        .optional(),
      // The still shown before the video plays (a thumbnail, 16:9).
      videoPoster: image().optional(),
      // One short line under the Download button (e.g. SmartScreen).
      downloadNote: z.string().min(1).optional(),
      // Install guide shown as icon cards; **bold** marks button names.
      install: z
        .array(
          z.object({
            icon: z.enum([
              'download',
              'archive',
              'shield',
              'cat',
              'folder',
              'sparkle',
              'history',
              'message',
              'user',
              'login',
              'image',
            ]),
            title: z.string().min(1),
            text: z.string().min(1),
            // A drawing of the warning this step talks about (browser or
            // SmartScreen), or a real screenshot with its alt text.
            shot: z.enum(['keep', 'smartscreen']).optional(),
            image: image().optional(),
            imageAlt: z.string().min(1).optional(),
          }),
        )
        .default([]),
      // What the video is: length, sound, which build. Shown under it.
      videoCaption: z.string().min(1).optional(),
      // Real app captures, shown as a grid under the video.
      gallery: z
        .array(z.object({ image: image(), alt: z.string().min(1) }))
        .default([]),
      demoUrl: z.url({ protocol: /^https?$/ }).optional(),
      repoUrl: z.url({ protocol: /^https?$/ }).optional(),
      downloadUrl: z.url({ protocol: /^https?$/ }).optional(),
      // Version shown in the download panel; empty = newest release.
      featuredVersion: z
        .string()
        .regex(/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/)
        .optional(),
    }),
});

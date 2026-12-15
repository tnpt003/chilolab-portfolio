// Content blocks (src/content/blocks/<locale>/<id>.yml), placed after a page section.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';
import { blockLink, line, pageSections } from './shared';

export const blocks = defineCollection({
  loader: glob({
    pattern: '**/*.yml',
    base: './src/content/blocks',
    generateId: ({ entry }) => entry.replace(/\.yml$/, ''),
  }),
  schema: ({ image }) =>
    z
      .object({
        id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        locale: z.enum(['vi', 'en']),
        page: z.enum(['home', 'about']),
        /** A section of that page the block follows, or "end". */
        after: z.string(),
        order: z.number().int().default(0),
        draft: z.boolean().default(false),
        type: z.enum(['text', 'media', 'cta', 'cards']),
        heading: line,
        text: line.optional(),
        image: image().optional(),
        imageAlt: line.optional(),
        buttons: z
          .array(z.object({ label: line, href: blockLink }))
          .max(2)
          .default([]),
        cards: z
          .array(
            z.object({ title: line, text: line, href: blockLink.optional() }),
          )
          .max(4)
          .default([]),
      })
      .superRefine((data, ctx) => {
        const problem = (message: string) =>
          ctx.addIssue({ code: 'custom', message });
        const sections: readonly string[] = pageSections[data.page];
        if (data.after !== 'end' && !sections.includes(data.after))
          problem(`after must be "end" or one of: ${sections.join(', ')}`);
        if (data.type === 'text' && !data.text)
          problem('A text block needs text.');
        if (
          data.type === 'media' &&
          !(data.image && data.imageAlt && data.text)
        )
          problem('A picture block needs image, imageAlt and text.');
        if (data.type === 'cta' && !data.buttons.length)
          problem('A call-to-action block needs a button.');
        if (data.type === 'cards' && data.cards.length < 2)
          problem('A cards block needs 2 to 4 cards.');
      }),
});

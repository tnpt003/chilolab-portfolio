// Interface text: menu, buttons, footer, page layouts and every fixed label.
// Each group of labels lives in ./ui/; chrome stays here because it needs image().

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';
import { line } from './shared';
import { site } from './ui/site';
import { comments, feedback } from './ui/community';
import { user, updates } from './ui/account';
import { downloads, owner } from './ui/owner';
import { menu, layout, versions, notes, slime } from './ui/pages';

// Interface text: homepage, menu, footer, comments, feedback and sign-in
// (src/content/ui/<locale>.yml), edited in the CMS. Every key is required, so
// a missing label fails the build instead of showing an empty button.
export const ui = defineCollection({
  loader: glob({
    pattern: '*.yml',
    base: './src/content/ui',
    generateId: ({ entry }) => entry.replace(/.yml$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      locale: z.enum(['vi', 'en']),
      site,
      comments,
      feedback,
      user,
      updates,
      downloads,
      owner,
      chrome: z.object({
        /** Default link-preview picture (Facebook, Zalo…), in src/assets. */
        shareImage: image(),
        skip: line,
        mainNav: line,
        feedTitle: line,
        shareAlt: line,
        notFoundTitle: line,
        notFound: line,
        notFoundDescription: line,
        notFoundHome: line,
        gallery: line,
        galleryViewer: line,
        galleryPrevious: line,
        galleryNext: line,
        galleryClose: line,
        install: line,
        installSteps: line,
        // Drawings of the download and SmartScreen warnings in the install
        // steps (InstallSteps.astro). Button names stay as Windows and the
        // browser show them; note says the drawing is not a screenshot.
        shots: z.object({
          note: line,
          keepLabel: line,
          keepWarning: line,
          keep: line,
          delete: line,
          smartLabel: line,
          smartTitle: line,
          smartText: line,
          moreInfo: line,
          app: line,
          publisher: line,
          unknown: line,
          runAnyway: line,
          dontRun: line,
        }),
        video: line,
        openVideo: line,
        // Project page: hero link to the video, the video-and-pictures
        // heading, the download-and-install heading, the warning drawings.
        watchVideo: line,
        media: line,
        downloadInstall: line,
        showShots: line,
        // A long skill list shows a few items, then this to open the rest
        // ({count} is how many); the privacy page's jump list heading.
        moreItems: line,
        onThisPage: line,
      }),
      // Header menu and footer columns; the language switch and the
      // projects column are added by Base.astro.
      menu,
      layout,
      versions,
      notes,
      slime,
    }),
});

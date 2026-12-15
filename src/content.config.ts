import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

const projects = defineCollection({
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

const versions = defineCollection({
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

// Short posts at /notes/<slug> (src/content/notes/<locale>/<slug>.md). A
// draft shows only in `npm run dev`; a published note needs its date.
const notes = defineCollection({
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

// Icons the CMS may pick for About-page items (names from Icon.astro).
const icon = z.enum([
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
const line = z.string().min(1);
// A menu link: a path inside the site, an https:// link or a mailto: address.
const menuLink = z.object({
  label: line,
  href: z
    .string()
    .regex(/^(\/|https:\/\/|mailto:)/, 'Use /path, https://… or mailto:…'),
});

// An ordered list of page sections: each at most once, the hero required.
const sectionList = <const T extends readonly [string, ...string[]]>(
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
const pageSections = {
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
const blockLink = z
  .string()
  .regex(/^(\/|https:\/\/|mailto:)/, 'Use /path, https://… or mailto:…');
const blocks = defineCollection({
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

// The About page and the homepage teaser, one YAML file per locale
// (src/content/profile/<locale>.yml), edited in the CMS.
const profile = defineCollection({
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

// Interface text: homepage, menu, footer, comments, feedback and sign-in
// (src/content/ui/<locale>.yml), edited in the CMS. Every key is required, so
// a missing label fails the build instead of showing an empty button.
const ui = defineCollection({
  loader: glob({
    pattern: '*.yml',
    base: './src/content/ui',
    generateId: ({ entry }) => entry.replace(/.yml$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      locale: z.enum(['vi', 'en']),
      site: z.object({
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
      }),
      comments: z.object({
        heading: line,
        introProject: line,
        introVersion: line,
        loading: line,
        empty: line,
        loadFailed: line,
        signIn: line,
        signedInAs: line,
        placeholder: line,
        replyPlaceholder: line,
        post: line,
        cancel: line,
        save: line,
        reply: line,
        edit: line,
        remove: line,
        confirmRemove: line,
        edited: line,
        held: line,
        deleted: line,
        removed: line,
        formerUser: line,
        showReplies: line,
        hideReplies: line,
        previous: line,
        next: line,
        pageOf: line,
        pagination: line,
        count: line,
        /** The count when there is exactly one comment. */
        countOne: line,
        sending: line,
        failed: line,
        rateLimited: line,
        closed: line,
        tooLong: line,
        hourlyLimit: line,
        heldNotice: line,
        versionLabel: line,
        projectLabel: line,
        authorBadge: line,
        heldOther: line,
        approve: line,
        removeOther: line,
        confirmRemoveOther: line,
        reason_profanity: line,
        reason_insult: line,
        reason_hate: line,
        reason_sexual: line,
        reason_threat: line,
        reason_spam: line,
        reason_link: line,
        /** Box beside the comments: feedback form and new version emails. */
        asideTitle: line,
        asideText: line,
      }),
      feedback: z.object({
        title: line,
        intro: line,
        publicNote: line,
        kind: line,
        kinds: z.object({
          bug: line,
          idea: line,
          other: line,
        }),
        summary: line,
        summaryHint: line,
        message: line,
        messageHintBug: line,
        messageHintIdea: line,
        version: line,
        versionUnknown: line,
        os: line,
        osHint: line,
        contact: line,
        contactHint: line,
        send: line,
        sending: line,
        sent: line,
        verifying: line,
        failed: line,
        rateLimited: line,
        closed: line,
        noscript: line,
        screenshot: line,
        screenshotHint: line,
        fileTooLarge: line,
        fileType: line,
      }),
      user: z.object({
        loginTitle: line,
        loginHeading: line,
        loginIntro: line,
        google: line,
        or: line,
        emailLabel: line,
        emailPlaceholder: line,
        sendCode: line,
        codeSent: line,
        codeLabel: line,
        verify: line,
        changeEmail: line,
        resend: line,
        sending: line,
        verifying: line,
        emailErrors: z.object({
          invalid_email: line,
          invalid_code: line,
          too_many_attempts: line,
          rate_limited: line,
          verification_failed: line,
          unavailable: line,
          mail_failed: line,
          registration_closed: line,
          blocked: line,
        }),
        newAccount: line,
        agree: line,
        terms: line,
        and: line,
        privacy: line,
        unavailable: line,
        errors: z.object({
          cancelled: line,
          expired: line,
          google: line,
          unavailable: line,
          registration_closed: line,
          blocked: line,
        }),
        accountTitle: line,
        signedInAs: line,
        displayName: line,
        displayNameHint: line,
        save: line,
        saved: line,
        signOut: line,
        adminLink: line,
        deleteTitle: line,
        deleteIntro: line,
        deleteButton: line,
        deleteConfirm: line,
        deleted: line,
        failed: line,
      }),
      updates: z.object({
        projectLink: line,
        title: line,
        intro: line,
        note: line,
        saved: line,
        failed: line,
        unsubscribeTitle: line,
        unsubscribeIntro: line,
        unsubscribeButton: line,
        unsubscribed: line,
        unsubscribeInvalid: line,
        manage: line,
      }),
      downloads: z.object({
        count: line,
        source: line,
      }),
      // Owner bar and the per-section edit buttons (Base.astro).
      owner: z.object({
        mode: line,
        note: line,
        pending: line,
        manage: line,
        cms: line,
        editPage: line,
        edit: line,
        /** Deploy status after a CMS save; {minutes} since the commit. */
        deployBuilding: line,
        deployDone: line,
        deployReload: line,
        deploySlow: line,
        /** On-page editing (worker/editing/live.ts); {n} changes, {error} code. */
        live: z.object({
          edit: line,
          stop: line,
          hint: line,
          saved: line,
          failed: line,
          pending: line,
          publish: line,
          publishing: line,
          published: line,
          publishFailed: line,
          discard: line,
          discardConfirm: line,
          image: line,
          uploading: line,
          imageTooLarge: line,
          imageType: line,
        }),
      }),
      // Small interface text: skip link, 404, gallery, install steps, video.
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
      menu: z.object({
        header: z.array(menuLink).min(1),
        projectsTitle: line,
        footer: z.array(
          z.object({ title: line, links: z.array(menuLink).min(1) }),
        ),
      }),
      // Which sections the homepage and About page show, in order. The hero
      // holds the page heading, so it must stay.
      layout: z.object({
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
      }),
      // Version index, version notes and download panels.
      versions: z.object({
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
      }),
      // The notes index (/notes) and each note page.
      notes: z.object({
        heading: line,
        intro: line,
        empty: line,
        all: line,
        read: line,
        published: line,
        draft: line,
      }),
      // The slime host's lines (SlimeHost.astro): alt text and one greeting per
      // page. project: {title} is the project's name.
      slime: z.object({
        alt: line,
        home: line,
        about: line,
        project: line,
        notes: line,
        note: line,
        versions: line,
        feedback: line,
        privacy: line,
      }),
    }),
});

// The privacy policy (/privacy), edited in the CMS: per locale a site part
// (title, intro, date), an app part shown under #desktop-pet, the section
// the app's EULA points to, and an auditor part under #pagespeed-auth-auditor.
// src/content/privacy/<locale>/<part>.md.
const privacy = defineCollection({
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
const terms = defineCollection({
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

export const collections = {
  projects,
  blocks,
  versions,
  notes,
  profile,
  ui,
  privacy,
  terms,
};

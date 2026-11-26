---
title: chilolab.com
slug: chilolab-website
locale: en
description: The website you are reading, in two languages, with sign-in, comments and feedback. Every push runs 106 server tests and 55 browser scenarios, including WCAG 2.1 AA accessibility checks.
kind: site
order: 3
stack:
  [
    'Astro',
    'TypeScript',
    'Cloudflare Workers',
    'Cloudflare D1',
    'Playwright',
    'axe-core',
    'GitHub Actions',
  ]
preview:
  image: ../../../assets/chilolab-home.png
  alt: The chilolab.com homepage on a desktop screen, with the greeting, a portrait in a cat-ear frame and the project bar at the bottom.
---

This is where I publish the apps I make. What you see is a static, bilingual site. Behind it, a Cloudflare Worker handles sign-in with Google or a 6-digit email code, comments on each version, feedback with screenshots, download counts and an admin panel only I can open.

Testing is my job, so this page is about how I test the website itself.

The site's code and tests are written with Claude Code, an AI coding assistant. I set the requirements and decide what gets tested.

## How I test it

Every time code is pushed to GitHub, GitHub Actions runs, in order:

- **Format and types** (Prettier, strict TypeScript): the code is formatted and type-safe, both the pages and the Worker.
- **Build** (build check script): the site builds, and the build contains what it should.
- **Server** (node:test): 106 tests against a real SQLite database built from the migrations: admin access, sign-in, privacy rules for sessions and IPs, comments, feedback, new version emails, daily cleanup.
- **Browser** (Playwright): 55 scenarios, each run twice, on desktop and on an iPhone 13 sized screen.
- **Accessibility** (axe-core): 30 pages in both languages must have no WCAG 2.1 AA violations. Each must also have exactly one main heading, no sideways scrolling, and a keyboard-usable skip link.
- **Packaging** (Docker): the site is packed into a Docker image and given a quick smoke test.

Outside services (Google, email delivery, bot protection) are stubbed in the tests, so they send no real mail and need no real accounts.

Figures as of 26 November 2026.

## Bugs the tests caught

A test earns its place when it finds a bug. Three real ones, all fixed:

- **A button that would not hide.** The unsubscribe button stayed visible after being hidden, because the button's display style overrode the `hidden` attribute. The browser tests caught it; `hidden` now always hides.
- **Text too faint.** The year numbers on the About page's journey had a 1.62:1 contrast against the background. axe caught it; it is now 3.2:1, AA for large text, and still faded.
- **The hourly comment limit misread the time.** A regular expression was missing its `\` escapes and misread timestamps. The Worker tests caught it, and it is fixed.

## What is not tested yet

Saying where testing stops is part of testing:

- Browser tests run on Chromium only. The iPhone screen is a size emulation, not real Safari, and Firefox is not tested automatically.
- There are no automated load or performance tests yet.
- Outside services are stubbed, so a failure inside one of them only shows up in real use.

Found a bug on this site? [Send me feedback](/en/chilolab-website/feedback), with a screenshot if you can.

# ChiloLab

<!-- impeccable:product-schema 1 -->

A personal portfolio and product showcase, owned by Nguyễn Tấn Phát.

## Platform

web

## Users

Two audiences of equal weight (owner's answer, 2026-11-25):

- Recruiters and QA/BA leads assessing the owner as a candidate: they read the role-first homepage, the About page and the projects as proof of work.
- Windows users of Desktop Pet: they come to download the app, read version notes and leave comments or feedback.

Neither audience is secondary; a page that serves one must not get in the way of the other.

## Product Purpose

ChiloLab is where the owner, a BA/QC by trade, publishes software the owner builds. It doubles as the owner's CV portfolio and as the release home for those apps. Success: a recruiter leaves understanding what the owner does and that the projects are real, and a Desktop Pet user finds the current download, its notes and a place to report problems.

## Positioning

What a neighbouring IT portfolio cannot truthfully copy (owner's answer, 2026-11-25):

- Real products with real users: released Windows apps, versioned notes and a live public download count, not coursework.
- A QA's view of building: quality, release notes and fixes driven by feedback are part of the product.
- Transparent, never inflated: previews are labelled as previews, status comes from the version notes, and no scores, features or testimonials are invented.
- A small, friendly lab with personality: the ChiloLab cat is the mascot.

## Operating Context

Visitors arrive from links (CV, GitHub, social previews) and from Desktop Pet itself, whose EULA links to /privacy. The site is bilingual: Vietnamese lives at `/`, English at `/en/`, and visitors arriving from outside are sent to English unless they chose Vietnamese before (worker/site/locale.ts, owner's choice 2026-12-02; bots are never redirected). Signing in (Google or a 6-digit email code) is needed only to comment and to subscribe to new-version emails; feedback and bug reports need no account (Turnstile instead). The owner moderates from `/admin/manage`.

## Evidence on Hand

- Desktop Pet: real 1.5 development-preview captures (`src/assets/pet-desktop/pet-battle-hub.png`, `src/assets/pet-desktop/pet-on-desktop.png`), a 1:44 promo video with the owner's own synthesized music (`public/media/pet-promo.mp4`) and six gallery crops from it (`src/assets/pet-desktop/gallery/`); version notes in `src/content/versions/`; live GitHub download counts.
- PageSpeed-Auth-Auditor: one real main-screen capture from its user guide (`src/assets/pagespeed-auth-auditor/auditor-main-screen.png`) and a gallery of real captures taken while crawling chilolab.com (`src/assets/pagespeed-auth-auditor/gallery/`). Public downloads from 1.2.1 (2026-11-25) onward; the released versions are the posts in `src/content/versions/*/pagespeed-auth-auditor/`. No public source.
- Owner: real portrait (`src/assets/introduce/phat-portrait.jpg`) and the biography in `src/content/profile/{vi,en}.yml` (edited in the CMS).
- Absent, never to be fabricated: testimonials, client names (NDA), TOEIC score (pending from the owner), Auditor performance scores, any download or repository URL not listed under Content integrity.

## Product Principles

1. Show the real thing: real screenshots, real status, real counts; label anything provisional.
2. Serve both audiences on every page: the candidate story and the product release story stay findable within seconds.
3. Releases are honest records: a version post never promises a feature or a download that does not exist.
4. Friendly, not flashy: personality comes from the cat and the owner's own voice, not from decoration.
5. Free-first and owner-controlled: no paid services or account-dependent integrations without an explicit decision.

## Accessibility & Inclusion

WCAG 2.1 AA (owner's choice, 2026-11-25), checked by axe in the browser tests: keyboard focus, a skip link, reduced-motion support, and all content available without JavaScript. Vietnamese diacritics must render correctly in every typeface used.

## Confirmed

- Owner: Nguyễn Tấn Phát; GitHub: https://github.com/tnpt003.
- Domain: https://chilolab.com (bought at Porkbun, DNS on Cloudflare). `www.chilolab.com` redirects to the apex; the `workers.dev` address is disabled. See docs/deploy/DEPLOYMENT.md.
- Hosting: Cloudflare Worker `chilolab-portfolio` serving the Astro static build (static assets, Workers Builds from the GitHub repo `tnpt003/chilolab-portfolio`).
- Budget preference: free services for the first phase; a public GitHub repository is acceptable. Use Markdown as the active CMS (Sveltia at `/admin`). WordPress is deferred; do not add paid hosting or services without an explicit decision.
- Projects: Desktop Pet and PageSpeed-Auth-Auditor, plus chilolab.com itself (kind `site`, added 2026-11-26): a QA case study of this site's own tests, with no versions or downloads. Since 2026-12-02 it is the About this website page at `/about` (not listed among the projects); About me moved to `/introduce`, and `/chilolab-website` redirects to `/about`. Its test counts are dated; update them when the suites change.
- Bilingual Vietnamese and English. Vietnamese keeps the unprefixed URLs; English is shown first to visitors arriving from outside (owner's choice, 2026-12-02; see Operating Context).
- Each project has a permanent landing page, a version index and per-version notes.

## Visitor tasks

Discover projects, understand what they do, see actual work, download released builds, read version notes, and leave comments or feedback after signing in.

## Content integrity

Desktop Pet releases: https://github.com/tnpt003/Pet-Computer (public; the owner chose it on 2026-11-21 as the download home). A Windows desktop cat built with C#/WPF, plus optional adventures. Version posts exist from 1.4.0 onward (see `src/content/versions/*/pet-desktop/`); 1.5.2 and later have download links (per-tag Setup.exe and Portable.zip on Pet-Computer); older posts have no links because their binaries are no longer published. Download buttons use the releases/latest form (docs/content/VERSIONS.md). The project page and home row show a live public download count: GitHub's own download_count for PetComputer-win-Setup.exe + PetComputer-win-Portable.zip across every release home (owner's choice, 2026-12-02): Pet-Computer and Pet-desktop-share live, plus a 2026-12-02 snapshot of the private Pet-Computer-source (49 Setup, 12 Portable); not the site's click counter. Each project page shows the newest release's notes and pictures (`media` in the version post) under "What's new", following new releases by itself; no `featuredVersion` pin is set. 1.5.1 (2026-11-14) has a post without download links (its files are only in the private repo). The 1.5.2 picture is a capture from a later 1.5.3 development build, labelled as such; replace it with a real 1.5.2 capture when one exists. The SmartScreen and browser warnings in the install steps are drawings, labelled as such, until the owner adds real screenshots (`image` on the step). Verify release notes before promising a feature in a download. Download links depend on Pet-Computer's releases being public and keeping the asset names PetComputer-win-Setup.exe and PetComputer-win-Portable.zip.

Source move (decided 2026-11-18): Desktop Pet is now "all rights reserved" (1.5.1 and earlier stay MIT). Releases move to the public, code-free repo https://github.com/tnpt003/Pet-desktop-share; Done 2026-11-21: 1.5.2 (the bridge release) is on Pet-desktop-share; the source repository is private as Pet-Computer-source, and https://github.com/tnpt003/Pet-Computer is now a public bridge that only keeps 1.5.2 so old installs can update. Update 2026-11-21: the owner chose Pet-Computer, not Pet-desktop-share, as the repository the site links for downloads. Do not link the Pet source repository. The Desktop Pet privacy summary lives on /privacy#desktop-pet (the app's EULA links to /privacy).

PageSpeed-Auth-Auditor source is local at `C:/Project VS/PageSpeed-Auth-Auditor`, not uploaded according to the owner. Releases from 1.2.1 onward are public at https://github.com/tnpt003/pagespeed-auth-auditor-releases (releases only, no source; first published 2026-11-25; each public release has a version post with per-tag links, see docs/content/VERSIONS.md). Its README describes an Electron Windows QA app with manual URL health checks, crawling, PageSpeed/Lighthouse audits and Excel reports. It requires Windows 10+ and Chrome. Do not expose its .env, audit reports or session data. A GitHub release destination in package metadata does not establish a public source repo or available downloads.

Biography (confirmed 2026-11-18, lives in src/content/profile/{vi,en}.yml): HUFLIT, Information Technology, graduated 2026 (degree title not given); BA/QC since 08/2025. Do not name the employer on the site (owner's choice, 2026-12-15) or its clients or client contacts on the site (NDA); describe them by kind. The three Athena certificates (ACBN 07–08/2022, CCNA programme 01–03/2023, Linux Master 04–08/2023) are course completions from a training center, not Cisco/LPI vendor certifications; never publish the PDFs (date of birth, portrait, QR). Do not show course dates on the site (owner's request); link Athena to https://athena.edu.vn/. Google AI Fundamentals (Google, issued by Coursera) is a verifiable Credly badge, shown from `credentials` in the profile files with a self-hosted picture and a link; do not use the Credly embed script (blocked by the CSP). TOEIC score and image are pending from the owner. Public contact email is contact@chilolab.com (Cloudflare Email Routing to the owner's inbox; owner's choice, 2026-11-25). Do not publish the owner's personal Gmail. Pet media are real app captures of the 1.5 development preview; the Auditor image is a real main-screen capture from its user guide.

## Scope

Static Astro site plus a Cloudflare Worker (`worker/`) for visitor features: Google or email-code sign-in, threaded comments with AI moderation, feedback and download counts, stored in Cloudflare D1 (docs/data/DATABASE.md). `/admin/manage` is the owner admin panel (the old `/manage` redirects there), opened only by signing in at `/user/login` with the owner account; Cloudflare Access was removed on 2026-11-25. Cloudflare Web Analytics and Turnstile are the only third-party scripts.

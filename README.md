# ChiloLab portfolio

Source of https://chilolab.com: a bilingual Astro + TypeScript static site served by a Cloudflare Worker (`worker/`) that adds sign-in, comments, feedback, download counts, on-page editing and the owner admin panel, with data in Cloudflare D1 and R2.

## Folder layout

| Folder        | What is inside                                                                                                                         | Map                                                            |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `src/`        | The website: page layouts, text and pictures, styles                                                                                   | [src/README.md](src/README.md)                                 |
| `worker/`     | The server side on Cloudflare: sign-in, comments, feedback, download counts, on-page editing, the admin panel                          | [worker/README.md](worker/README.md)                           |
| `public/`     | Files served as they are: favicon, video, the `/admin` editor, redirects and headers                                                   |                                                                |
| `migrations/` | Database changes for Cloudflare D1, applied in number order (`npm run db:migrate:remote`); never edit old ones                         |                                                                |
| `tests/`      | Automatic checks: `tests/worker` for the server side (grouped like `worker/`), `tests/browser` for pages in a real browser             | [tests/README.md](tests/README.md)                             |
| `scripts/`    | Helper scripts: `verify-build.mjs` and `worker-imports.mjs` for `npm run verify`, `restore-backup.mjs` for restoring a database backup |                                                                |
| `docs/`       | Guides, grouped by task                                                                                                                | [docs/README.md](docs/README.md)                               |
| `devops-lab/` | Docker practice only (Dockerfile, Compose, Nginx and its two scripts); also used by one CI job. The live site does not use it          | [docs/devops-lab/DEVOPS-LAB.md](docs/devops-lab/DEVOPS-LAB.md) |

The files at the top level stay there because their tools look for them there: `package.json` (npm), `astro.config.mjs` (Astro), `wrangler.jsonc` (Cloudflare), `tsconfig.json` (TypeScript), `playwright.config.ts` (browser tests), and the dot files (`.github` CI, `.vscode` editor, `.prettierrc.json` formatting, `.nvmrc` Node version, `.env.*` and `.dev.vars.example` settings). `AGENTS.md`, `PRODUCT.md` and `DESIGN.md` are the rules and design notes read before every change; `.agents/` and `.impeccable/` belong to the design skills ([docs/tools/SKILLS.md](docs/tools/SKILLS.md)).

## Run locally

Node.js 24 LTS at a current patch version and npm are recommended (Astro's declared minimum is 22.23.4). The development machine uses Node 26; CI uses Node 24.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Astro. In PowerShell, use `npm.cmd` instead of `npm` if script execution policy blocks npm.ps1. `npm run dev` serves the static pages only; to run them with the Worker and a local D1, see [docs/data/DATABASE.md](docs/data/DATABASE.md) ("Chạy trên máy").

```sh
npm run format:check
npm run verify
npm run test:worker
npm run test:browser
```

`verify` checks Astro/TypeScript and the Worker types, builds static output, then validates generated bilingual routes, page links, metadata, sitemap and every on-page editable field. `test:worker` runs the Worker against a real SQLite database built from `migrations/`; `test:browser` runs Playwright with axe on desktop and mobile. CI (`.github/workflows/ci.yml`) runs all of them on every push.

## Routes

| Vietnamese                | English                      |
| ------------------------- | ---------------------------- |
| `/`                       | `/en/`                       |
| `/introduce` (About me)   | `/en/introduce`              |
| `/about` (this website)   | `/en/about`                  |
| `/pet-desktop`            | `/en/pet-desktop`            |
| `/pagespeed-auth-auditor` | `/en/pagespeed-auth-auditor` |
| `/notes`                  | `/en/notes`                  |
| `/privacy`, `/terms`      | `/en/privacy`, `/en/terms`   |

Each project also has `/versions`, `/versions/<version>` and `/feedback`. Sign-in pages live under `/user/`; `/admin` (Sveltia CMS) and `/admin/manage` (admin panel) open only for the owner. `public/_redirects` holds the retired routes (`/PageSpeed-Auth-Auditor`, `/chilolab-website`). Visitors arriving from outside are sent to English first (`worker/site/locale.ts`). Static output is in `dist/`.

## Find the code for a page

[src/README.md](src/README.md) maps every URL to its route file (`src/pages/`), its layout (`src/components/<page>/`) and its content files. Components are grouped by page: `home`, `introduce`, `project`, `versions`, `feedback`, `notes`, `legal`, `user`, and `shared` for parts used on several pages.

[worker/README.md](worker/README.md) does the same for the server side: which file answers each `/api/*` and `/admin/*` URL. Worker files are grouped by job: `account` (sign-in), `community` (comments, feedback, emails, crash reports), `admin` (the `/admin/manage` panel), `editing` (on-page editing, CMS, GitHub writes), `site` (language, video, scheduled upkeep) and `services` (Resend, GitHub, Turnstile); `index.ts` and `env.ts` stay at the top.

## Edit content

- On the live site: the owner edits text and pictures in place, or uses `/admin` and `/admin/manage/content`. See [docs/content/CMS.md](docs/content/CMS.md).
- `src/content/`: Markdown and YAML for projects, version notes, notes, the About me profile, interface text (`ui`), privacy and terms, one file per language.
- `src/content.config.ts` and `src/collections/`: validated schema, one file per collection; keep the CMS configuration in `public/admin/config/` in step with it.
- `src/lib/content.ts`: content loading and path helpers.
- `src/styles/`: `tokens.css` (colours, type, spacing); `global.css` only lists the other files in cascade order: `base.css`, `layout.css`, `pages/<page>.css` (one per folder in `src/components`), `shared/` (parts used on several pages) and `print.css`.
- `src/components/<page>/`: page layouts, one folder per page; `src/components/shared/`: parts used on several pages.

## Project guidance

Start at [docs/README.md](docs/README.md): it lists every guide by task.

- [Agent conventions](AGENTS.md)
- [Product context](PRODUCT.md)
- [Visual foundation](DESIGN.md)
- [Edit content step by step](docs/content/EDITING.md)
- [CMS](docs/content/CMS.md) and [CMS roadmap](docs/roadmap/CMS-ROADMAP.md)
- [Publish product version notes](docs/content/VERSIONS.md)
- [Visitor data and the Worker](docs/data/DATABASE.md)
- [Cloudflare deployment](docs/deploy/DEPLOYMENT.md)
- [Public repository rules](docs/deploy/PUBLIC-REPO.md)
- [DevOps hands-on lab](docs/devops-lab/DEVOPS-LAB.md)
- [Installed and optional skills](docs/tools/SKILLS.md)

## Status

Live at https://chilolab.com since the domain was connected (bought at Porkbun, DNS on Cloudflare). The repository is public at https://github.com/tnpt003/chilolab-portfolio; every push to `main` is built and deployed by Cloudflare Workers Builds, while GitHub Actions runs the checks in parallel (it does not block the deploy). See [docs/deploy/DEPLOYMENT.md](docs/deploy/DEPLOYMENT.md).

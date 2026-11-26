---
slug: app-chua-ky-so
locale: en
title: Why Windows warns you when you download my apps
summary: The Pet Desktop and PageSpeed-Auth-Auditor installers are not code-signed yet, so your browser and Windows ask twice before running them. What the warning means, and what I do to make it less of a guess.
draft: true
---

The first time you download Pet Desktop or PageSpeed-Auth-Auditor, you will see at least one warning. The browser says the file is not commonly downloaded. Windows shows a blue "Windows protected your PC" screen. It looks alarming, so here is what is going on.

## What the warning says

Windows SmartScreen warns about files it does not "know" yet: files that are not code-signed, or that few people have downloaded. The warning does not mean a virus was found. It means Windows cannot tell who made the file.

Code signing is how a publisher attaches a verified identity to a file. My installers are not code-signed yet.

**[Owner to write: why they are not signed yet, for example the certificate cost, and whether signing is planned.]**

## What I do so you have to guess less

- **One download source.** The site's download buttons always point to my own releases on GitHub, never to a third-party download site.
- **Say it before you see it.** Right under the download button there is a line about the warning, and the product page has step-by-step help: **Keep** in Chrome, or **… → Keep → Show more → Keep anyway** in Edge, then **More info → Run anyway** when Windows asks.
- **No admin rights.** The installer runs in your own account and never asks for administrator access.
- **You pass the warning once.** Installed copies update themselves, so you do not download again for each new version.

## A QA lesson from shipping my own apps

At work I test other people's software. Releasing my own, I learned that the user's experience does not start when the app opens; it starts at the download button. The SmartScreen warning is a "bug" I cannot fix right away, so the next best thing is to explain it clearly, exactly where people meet it.

If you get stuck at any step, send me feedback from the product page.

---
title: Auth Auditor
slug: pagespeed-auth-auditor
locale: en
description: A website QA app for Windows. Check URL health, crawl a whole site, run PageSpeed or Lighthouse audits (including pages behind a login) and export everything to Excel.
kind: auditor
order: 2
stack: ['Electron', 'Node.js', 'Lighthouse', 'Puppeteer', 'ExcelJS']
downloadNote: 'The app is not code-signed yet, so your browser and Windows may warn you when you download and run it. Choose Keep, then Run anyway, as in the install steps. You don’t need admin rights. Google Chrome is required.'
install:
  - icon: download
    title: 'Download the installer'
    text: 'Press **Download the latest Auth Auditor for Windows** to get `PageSpeed-Auth-Auditor-Setup-win.exe`. To run it without installing, pick the **Portable build**.'
  - icon: archive
    title: 'Keep the file'
    text: 'If your browser says the file is not commonly downloaded, choose **Keep** (Chrome) or **… → Keep → Show more → Keep anyway** (Edge).'
    shot: keep
  - icon: shield
    title: 'Run the installer'
    text: 'Open the downloaded file. If Windows says "Windows protected your PC", click **More info → Run anyway**.'
    shot: smartscreen
  - icon: login
    title: 'Open the Login Browser'
    text: 'In the app, click **Open Login Browser** and sign in there if the website needs it. Then check URLs, crawl or measure speed. The installed app checks for updates itself.'
preview:
  image: ../../../assets/pagespeed-auth-auditor/auditor-main-screen.png
  alt: Auth Auditor 1.6.0 main screen with step 1, open the Login Browser, and step 2, choose URLs by typing them or crawling a website.
gallery:
  - image: ../../../assets/pagespeed-auth-auditor/gallery/crawl-running.png
    alt: Crawling chilolab.com; the app shows the page being checked, how many are checked and waiting, and four summary numbers.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/batch-complete.png
    alt: A batch of 12 pages is done and the app asks whether to continue with the next 12 or finish and keep the results.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/export-report.png
    alt: Notification that the Site Health report was exported to Excel, with buttons to open the file or its folder, above the results table with a filter under every column.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/audit-completed.png
    alt: A Lighthouse audit of 3 pages is done and the results are saved to an Excel file, with a button to open it.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/restore-prompt.png
    alt: After the app was closed mid-crawl, it reopens with a saved crawl of 26 results and Open or Crawl History buttons.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/restored-crawl.png
    alt: The reopened crawl, with a Continue Stopped Crawl button and the report export controls.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/crawl-history.png
    alt: The Crawl History dialog lists a saved crawl with Open, Export, Rename and Delete buttons.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/never-open-list.png
    alt: The Never-open list, with a box to add a link or path and the built-in rules that never open logout, delete or one-time email links.
---

Auth Auditor (formerly PageSpeed-Auth-Auditor) is a desktop app (Electron) I made for website QA, with three workflows:

- Check the health of manually supplied URLs.
- Crawl from a start URL to discover pages and produce a Site Health report.
- Audit selected Desktop/Mobile URLs using PageSpeed Insights or Lighthouse.

The screenshots below show the real app crawling this very site, chilolab.com.

## Public and authenticated pages

PageSpeed Insights is intended for public pages. Lighthouse is a separate method for pages requiring the Login Browser session. A PageSpeed error does not automatically switch the audit to Lighthouse.

## Crawling safely while signed in

A crawl through the Login Browser acts with your account, so the crawler never opens links that change something: delete, logout, cart or admin actions, links that ask "Are you sure?" and links sent by script. A Never-open list keeps these patterns between crawls and learns new ones. If the site stops answering or the Login Browser is signed out, the crawl pauses instead of reporting a pile of false errors; after a sign-out it carries on by itself once you sign in again.

## Crawling large sites

The results table stays responsive with thousands of URLs: it shows the newest 500 rows, while the Excel report always contains every result. Crawl progress is saved to disk as it runs, so if the app is closed mid-crawl, freezes, or the Login Browser is closed, the next start can restore it to export or continue. Crawl History keeps up to 30 crawls, each ready to continue, open or export.

## Excel reports

The application exports Site Health and audit results as Excel reports, including Performance, Accessibility, Best Practices, and SEO scores when available.

## Technology

I built it with Electron and Node.js. Puppeteer drives Google Chrome to check URLs, crawl and run Lighthouse; ExcelJS writes the Excel reports.

## Requirements

It needs Windows 10 or later and Google Chrome, and no admin rights. Releases live in a [public GitHub repository](https://github.com/tnpt003/pagespeed-auth-auditor-releases) with a step-by-step picture guide; it holds releases only, not the source code.

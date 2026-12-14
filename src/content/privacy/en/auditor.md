---
locale: en
part: auditor
title: The Auth Auditor app
---

This section covers the Auth Auditor app installed on Windows, not the website. The app has no accounts, ads or analytics, and sends nothing to ChiloLab.

### Stays on your computer

- Crawl progress is saved in the app's data folder so a crawl can be restored if the app closes mid-way. Crawl History keeps up to 30 crawls there (the pages found and their results); you can delete any of them in the app.
- The Never-open list (link patterns the crawler must not open, with an example address for each) is saved in the same folder.
- The Login Browser uses a Chrome profile of its own. Your sign-ins to the websites you test stay in that profile, on your computer.
- Excel reports are saved where you choose.

### Sent out

- When it checks URLs, crawls or runs Lighthouse, the app visits the websites you enter directly, as a browser would.
- When you choose PageSpeed Insights, those URLs are sent to Google for analysis. See [Google's privacy policy](https://policies.google.com/privacy).
- The app asks GitHub Releases for a newer version; GitHub sees your IP address as with any web request.

Questions about the app: use the [feedback page](/en/pagespeed-auth-auditor/feedback).

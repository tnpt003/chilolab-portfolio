---
locale: en
part: site
title: Privacy policy
description: What ChiloLab and the Desktop Pet and PageSpeed-Auth-Auditor apps collect, why, where it is stored and how to delete it.
lead: ChiloLab is the personal website of Nguyễn Tấn Phát. This page describes exactly what the website stores, and how the Desktop Pet and PageSpeed-Auth-Auditor apps handle data.
updatedLabel: 'Last updated:'
updated: 2026-12-03
---

## Who is responsible

The site owner, Nguyễn Tấn Phát, controls and processes the personal data on this website. Contact: contact@chilolab.com or the [feedback page](/en/pet-desktop/feedback). Data is used only for the purposes listed below, never sold and never used for advertising.

## What is stored

- **Account:** when you sign in with Google, the website receives your Google account ID, email and name. You can change your display name on the account page. The website never sees your Google password. When you sign in by email, the website stores your email; the 6-digit code is stored only as a hash and expires after 10 minutes. There are no passwords.
- **Comments:** the text, time, and the page or version you commented on. Comments are public with your display name; your email is never shown.
- **Feedback and bug reports:** what you send, the app version, the Windows version, a contact if you add one, and a screenshot if you attach one. Only the site owner can read or see them. Screenshots are kept in private Cloudflare R2 storage and deleted together with the feedback.
- **New version emails:** only if you choose them on your account page. The website stores the projects you picked, the email language and when you signed up. Emails go to your account's address. The website records who received each email so nobody gets it twice, and deletes that record 30 days after sending finishes.
- **Downloads:** only a daily counter per file, with no information about who downloaded.
- **Sign-in protection:** hourly counters of sign-in events (codes sent, wrong codes, failed checks, new accounts), with no email, account or IP address, kept for 90 days to spot attacks on the sign-in page.

## Cookies

Cookies keep you signed in: a session cookie (30 days) once you sign in and a temporary cookie (10 minutes) during Google sign-in. When you browse in Vietnamese or English, a language cookie (1 year) remembers that language so the site opens in it next time; it holds only `vi` or `en`. There are no advertising or tracking cookies.

## Automatic moderation

Comment text is checked automatically (a word list and an AI model on Cloudflare Workers AI) for abusive language and spam. Flagged comments are held for the site owner to review before they appear.

## Processors

- **Cloudflare:** hosting, database and backups, spam protection for the feedback form and email sign-in (Turnstile), comment moderation (Workers AI), page view statistics (Web Analytics — no cookies, no tracking of individuals).
- **Google:** confirms your identity when you choose “Continue with Google”.
- **Resend:** delivers the email with your sign-in code to the address you enter, and new version emails if you signed up for them.

IP addresses are used briefly to limit how often you can post and to stop spam. When you first open the site, Cloudflare tells it which country you are in (estimated from your IP address) so it shows Vietnamese in Vietnam and English elsewhere; this is not stored. ChiloLab does not store IP addresses in its database.

## Retention and deletion

- You can edit or delete your comments at any time.
- Unticking a project on the [account page](/en/user/account#updates), or using the unsubscribe link in an email, removes that new version email signup at once.
- Deleting your account on the [account page](/en/user/account) immediately removes your name, email, email signups and the text of all your comments.
- Feedback (with any screenshot) is kept until the owner has handled and deleted it. To have it removed sooner, or for any question, use the [feedback page](/en/pet-desktop/feedback).
- Once a week the database is backed up to private storage that only the site owner can open, to recover from an incident. Each backup is kept for at most 12 weeks, so deleted data can remain in an older backup for up to 12 weeks before it is gone for good.

## Data stored outside Vietnam

Cloudflare, Google and Resend are companies based in the United States. The data listed above may be stored and processed on their servers outside Vietnam, including in the United States. By signing in you agree to this.

## Your rights

- **To know and see:** this page lists everything the website stores; your account page shows your name, email and signups. For a copy of all the data about you, send an email.
- **To correct:** change your display name on the account page and edit your comments at any time. For anything else, send an email.
- **To delete and withdraw consent:** delete your account or comments, or unsubscribe from emails, as described above. Withdrawing consent does not affect processing that already took place.
- **To object or restrict processing:** send an email saying which data and why.
- **To complain:** write to contact@chilolab.com first so I can fix it. You may also complain to a data protection authority: in Vietnam, the Department of Cybersecurity and High-Tech Crime Prevention (Ministry of Public Security); in the European Union, the data protection authority where you live.

I answer requests within the time the law sets. To protect your data, I may ask you to confirm that a request comes from your account's email.

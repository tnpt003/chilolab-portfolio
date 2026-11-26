---
slug: bao-ve-dang-nhap
locale: en
title: Protecting a sign-in page that has no passwords
summary: This site signs you in with Google or a 6-digit email code, never a password. After seeing a sign-in page come under attack, I added a few layers of protection that still store no one's email or IP.
draft: true
---

You only need to sign in here to comment or send feedback. You sign in with Google or with a 6-digit code sent by email. There are no passwords, so there are no passwords to leak.

**[Owner to write: what attack made you do this, only as far as you are allowed to say (no client or employer names).]**

No passwords does not mean nothing to protect. I added four layers.

## 1. The owner account signs in with Google only

My account opens the admin panel, so it can only sign in with Google, where two-step verification is already on. Anyone who requests an email code for my address gets no code. More importantly, the form answers exactly as it does for any other address, so nobody can probe which email belongs to the owner.

## 2. Every owner sign-in sends an email

Each new owner session emails that account with the time, an estimated location and the browser. If it was not me, I know at once, and there is a button to sign out every other device.

## 3. Count attempts, not people

The site keeps hourly counts: codes sent, wrong codes entered, failed bot checks. The table holds only the hour, the kind and the number; no email, account or IP. When a count crosses a threshold within an hour, I get an alert email. The counts delete themselves after 90 days.

## 4. Stop bots before they reach the site

**[Owner to confirm: are Bot Fight Mode and the rate limit rule for `/api/auth/` on in Cloudflare? If so, keep the paragraph below; if not, drop layer 4 and change "four layers" to "three layers".]**

On Cloudflare's side, bot blocking and a rate limit on the sign-in paths stop most probing before it ever reaches the site's code.

## What I took from it

Security and privacy are often treated as a trade-off: to spot an attack you must store a lot. Here, hourly totals were enough to spot an attack without knowing who anyone is. For a QA, the useful question is: "what decision does this data help me make?" If there is no answer, don't store it.

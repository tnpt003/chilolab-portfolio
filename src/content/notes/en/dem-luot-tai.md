---
slug: dem-luot-tai
locale: en
title: Two download counts, and why I only publish one
summary: The Pet Desktop page shows a download count taken straight from GitHub, not the number of clicks on this site. Neither way of counting stores your IP.
draft: true
---

The Pet Desktop page shows a download count. I count downloads in two ways, but only publish one.

## The public number: GitHub counts it

The number you see is the total download count GitHub itself records for **PetComputer-win-Setup.exe** and **PetComputer-win-Portable.zip**, added up across every release.

I chose it because I do not count it myself. Anyone can check it against GitHub. It includes people who download straight from GitHub without visiting the site. The files the app fetches when it updates itself are not counted, so the number does not jump with every new version.

It has limits too: GitHub counts every time a file is downloaded, so one person downloading twice counts twice. It is "downloads", not "users".

## The private number: clicks on this site

The site also counts clicks on its download buttons, so I can see which versions and buttons people use. It keeps **one number per file per day**. It does not record who clicked, and stores no IP and no browser details. Only I can see it, in the admin panel.

I do not publish it because a click is not always a finished download, and it only counts people who came through the site. Showing both numbers side by side would confuse more than it would help.

## Why no IPs

Counting by IP would give a "nicer" number, closer to the number of real people. But an IP is personal data, and I do not need to know who you are to know the app is being used. The whole site follows that rule: no IPs stored, and sign-in sessions kept only as hashes. The Privacy page has the details.

**[Owner to write, optional: what the number helps you decide, for example which version to fix first.]**

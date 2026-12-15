---
title: Desktop Pet
slug: pet-desktop
locale: en
description: A little cat that lives right on your Windows desktop. Pick it up, pet it, feed it and dress it up. You can also take it into battles against slimes. The app updates itself when a new version is out.
kind: pet
order: 1
stack: ['C#', 'WPF', '.NET 10', 'Python']
downloadNote: 'The installer is not code-signed yet, so your browser and Windows may warn you when you download and run it. Choose Keep, then Run anyway, as in the install steps. You don’t need admin rights.'
install:
  - icon: download
    title: 'Download the installer'
    text: 'Press **Download the latest Desktop Pet for Windows** to get `PetComputer-win-Setup.exe`. To run it without installing, pick the Portable build (.zip).'
  - icon: archive
    title: 'Keep the file'
    text: 'If your browser says the file is not commonly downloaded, choose **Keep** (Chrome) or **… → Keep → Show more → Keep anyway** (Edge).'
    shot: keep
  - icon: shield
    title: 'Run the installer'
    text: 'Open the downloaded file. If Windows says "Windows protected your PC", click **More info → Run anyway**.'
    shot: smartscreen
  - icon: cat
    title: 'Meet Chilo'
    text: 'The cat opens on your desktop by itself. The app updates itself, so new versions need no new download.'
preview:
  image: ../../../assets/pet-desktop/pet-battle-hub.png
  alt: Desktop Pet interface for choosing adventure and battle modes.
video: /media/pet-promo.mp4
videoPoster: ../../../assets/pet-desktop/pet-video-poster.png
gallery:
  - image: ../../../assets/pet-desktop/gallery/fishing.png
    alt: Chilo the cat fishing at a small pond in the corner of the desktop.
  - image: ../../../assets/pet-desktop/gallery/cooking.png
    alt: Chilo cooking beside a bubbling pot over a fire.
  - image: ../../../assets/pet-desktop/gallery/portal.png
    alt: A purple portal appears next to the cat, labelled Click to enter.
  - image: ../../../assets/pet-desktop/gallery/chapter-map.png
    alt: The Chapter 1 map, The Slime Invasion, with five stages and Break through selected.
  - image: ../../../assets/pet-desktop/gallery/battle.png
    alt: Chilo lifted off the ground while slimes advance from the bottom of the screen.
  - image: ../../../assets/pet-desktop/gallery/victory.png
    alt: The victory panel after defeating the Slime King, with time, slimes defeated and the run’s upgrades.
---

Desktop Pet puts Chilo the cat on your Windows desktop. It wanders around, goes fishing and cooks right on your screen. You can pick it up, drag it around, pet it, feed it, play together, and change its look and accessories.

## Battle Mode

Battle Mode is an extra you can take or leave: your desktop turns into an adventure with slimes, skills and gear. Outside battles, the cat just stays on your desktop with you.

## Technology

I built Desktop Pet with C# / WPF on .NET 10, plus an optional Python behavior service. Movement, input, animation and battles all run in C#, so the cat works just fine without the Python service.

## Requirements

It needs 64-bit (x64) Windows 10 or 11 and no admin rights. It is free, in English, Vietnamese and Japanese. Releases live in a [public GitHub repository](https://github.com/tnpt003/Pet-Computer); it holds releases only, not the source code.

## Videos

I post short videos about Chilo, and about how I build the app, on the [ChiloLab YouTube channel](https://www.youtube.com/@chilolab).

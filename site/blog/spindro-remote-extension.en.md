---
title: Spindro Remote: control a video in another tab with a Zwift Click
description: How to install Spindro Remote, the free Chrome and Edge extension that lets a Zwift Click connected to Spindro play, pause and seek a video in another browser tab. Steps, keys, permissions, privacy and limits.
date: 2026-12-05
order: 8
kind: guide
image: keycheck
---
Spindro Remote is a free browser extension for Chrome and Edge on a computer. With it, a Zwift Click connected to Spindro controls a video in another browser tab: play, pause, 10 seconds back or forward, volume. Your workout keeps running in Spindro while you watch. You install the extension by hand, from a zip file. It takes about two minutes.

![The key check in Spindro: it shows which key the app receives from a Zwift Click.](shot:keycheck)

## Install Spindro Remote

1. Download [spindro-remote.zip](https://spindro.fit/app/spindro-remote.zip) and unzip it.
2. Open `chrome://extensions` in Chrome, or `edge://extensions` in Edge, and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Open [Spindro](/app/) in a tab, connect your trainer and your Click, and start riding.
5. Open a video in another tab.
6. Press + and − together on the Click to open the Click menu, then choose **Remote mode: control the other tab**.

Chrome shows a notice about developer mode extensions when it starts. That is its standard behaviour for an extension installed by hand.

## What the keys do in Remote mode

- **+** jumps 10 seconds forward, **−** jumps 10 seconds back.
- On a controller with arrows, up and down change the volume, left and right jump 10 seconds, A plays or pauses, and B is the browser's back button.
- Press + and − together, or hold −, to open the Click menu. In Remote mode it lists every command: play and pause, mute, next video or episode, skip intro, recap or ad, full screen, scroll, next and previous tab.
- The same menu has **Harder (+)** and **Easier (−)**, so you can still change gear or power, and **Back to Spindro mode**.

The extension controls the tab you looked at last, Spindro excluded. To keep one tab as the target, open the extension's popup and click **Pin this tab**.

The [compatibility page](/compatibility/) lists the controllers and the keys verified on each. The guide to [using a Zwift Click without Zwift](/blog/zwift-click-without-zwift/) explains how to check the keys of yours.

## Sites and permissions

YouTube and Netflix are allowed from the start. Any other site is off until you allow it: open the popup and click **Allow the controlled tab's site**. You can remove a site in the same place.

The extension asks for three permissions:

- **tabs**, to know which tab to control and to switch tabs;
- **scripting**, to run play, pause and seek in that tab;
- **storage**, to remember the pinned tab and your settings.

All its code is inside the package. It downloads nothing after you install it.

## Privacy

Spindro Remote collects nothing. It makes no network request and has no server. It does not read or store page content, your history or your videos. It keeps three things in your browser: the pinned tab, the strong mode switch and the list of recently active tabs, which is cleared when the browser closes. Its code runs only in the controlled tab, only when you press a key, and only on sites you allowed.

## Full screen

A browser lets a page enter full screen only after a real click or key press. So the full screen command puts the browser window in full screen, and on YouTube it also switches the player to theatre mode. The video then fills the screen.

For the player's own full screen, turn on **Strong mode** in the popup. While a command runs, Chrome shows the banner "Spindro Remote started debugging this browser". Strong mode is off by default.

## Limits

- It needs Chrome or Edge on a computer, version 116 or later. It does not run on a phone or tablet.
- It controls browser tabs only. Desktop apps, browser settings pages and the Chrome Web Store are out of reach.
- Protected players such as Netflix, Prime Video and Disney+ limit what an extension can reach. When a command cannot run, Spindro shows a message such as "No video player found on that page."
- Skip, next and previous use each site's own buttons, and sites change them.

## Questions

### Is Spindro Remote free?

Yes. The extension is free, like Spindro, and needs no account.

### Does it work on a phone or tablet?

No. It needs Chrome or Edge on a computer. On Android the Click works inside Spindro as a shifter and remote for the app.

### Do I need a Zwift account?

No. Spindro talks to the Click over Bluetooth and does not connect to the Zwift service.

### Which sites can it control?

YouTube and Netflix from the start, and any other site after you allow it in the popup.

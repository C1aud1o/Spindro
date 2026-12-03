---
title: Free .zwo workout player, and .fit export for Garmin
description: Open and ride .zwo workout files free in the browser, without Zwift or a subscription. Export a workout as a Garmin .fit and a finished ride as an activity .fit.
date: 2026-12-03
order: 1
kind: guide
image: zwo
---
[Spindro](/) is a free .zwo workout player. It opens a `.zwo` file, the workout format that Zwift reads, and rides it in ERG on your smart trainer, with no Zwift account and no subscription. It also converts .zwo to .fit: any workout goes out as a Garmin workout file, and a finished ride goes out as an activity `.fit`. This page says how, and what the import keeps and drops.

![The workout list after an import: the .zwo workout is on top, with its export links.](shot:zwo)

## Import a .zwo file in four steps

1. Open [the web app](/app/) in Chrome or Edge, or the Android app.
2. Tap **Workouts**. The **Workouts and routes** sheet opens.
3. Tap **Import .zwo** and pick the file. In the Android app the picker shows every file, because Android does not know the `.zwo` type.
4. The app answers **Imported:** with the name of the workout, which is now first in the list. Tap **Choose**, then pedal or tap **Start**.

To ride it you need a trainer the app can control: see the [compatibility page](/compatibility/) and [free ERG workouts in the browser](/blog/free-erg-workouts-in-the-browser/). The file is read on your device. The app keeps the 30 most recent workouts of your own, imported or built in the editor.

## What the import reads

A `.zwo` file writes power as a fraction of FTP, so the workout scales to the FTP set in Spindro. If you do not know yours, [the ramp test](/blog/free-ftp-ramp-test-at-home/) estimates it. The import reads these elements:

- `Warmup`, `Cooldown` and `Ramp`: a ramp from `PowerLow` to `PowerHigh`.
- `SteadyState`: one power for the whole step.
- `IntervalsT`: the on and off blocks, repeated up to 100 times.
- `FreeRide`: becomes a step at 65% of FTP, because the workout runs in ERG.
- `MaxEffort`: becomes a step at 150% of FTP.

It ignores everything else: cadence targets, text messages, and any step with no duration. The name comes from the file (60 characters at most), or from the file name if there is none.

Targets are rounded to 5 W. While you ride, + and − change the intensity by 5%, between 50% and 150%. An imported workout behaves like the built-in ones: you can **Edit** it, **Delete** it, or tap **Play in a game**.

## Convert .zwo to a Garmin workout .fit

Under every workout except the ramp test there are two links, **Garmin (.FIT)** and **.zwo**.

**Garmin (.FIT)** writes a workout file in the FIT format: a cycling workout with one step for each step of the workout, each with a duration and a power target in watts. The watts come from the FTP set in Spindro when you export, with 5 W either side. A ramp becomes one step whose range runs from its lowest to its highest power. Because the file holds watts, export again when your FTP changes.

On a computer the file is downloaded. Where the browser can share files, the share sheet opens. The app then says: "Copy it to your watch in GARMIN/NewFiles (USB) or import it into intervals.icu". The file follows the public FIT format, but no Garmin device is listed as verified on our compatibility page: if yours refuses the file, tell us.

**.zwo** goes the other way: it exports any workout, also one you edited, as a `.zwo` file. Ramps stay ramps, everything else becomes steady steps.

## Export a finished ride as an activity .fit

Tap **End** when you finish. The summary has the export buttons:

- **Save .FIT file** saves the ride as `spindro-`, the date and time, `.fit`.
- **Save and open Garmin Connect** saves the same file and opens the import page of Garmin Connect. Spindro does not upload it: you pick the file there.
- **Share .FIT** appears where files can be shared, **Open .FIT with…** only in the Android app, **Upload to Strava** only if you connected Strava.

The file has one record per second: power, cadence, heart rate, speed and distance. With a GPX route it also has position and elevation.

## Limits

- Import is `.zwo` only. Other workout formats are not read.
- Nothing syncs by itself: there is no account, so you move the files.
- No iPhone or iPad: their browsers have no Web Bluetooth.

Zwift and Rouvy also import `.zwo` files. What else they do with files, and what they cost, is in the [comparison](/compare/).

## Questions

### Can I open a .zwo file without Zwift?

Yes. Spindro reads the file itself and rides it in ERG on your trainer. No Zwift account or app is involved.

### How do I convert .zwo to .fit for a Garmin?

Import the .zwo file, then tap Garmin (.FIT) under the workout. You get a FIT workout with power targets in watts, computed from your FTP.

### Does the import keep cadence targets and text messages?

No. It keeps durations and power. Cadence targets and on-screen messages in the file are ignored.

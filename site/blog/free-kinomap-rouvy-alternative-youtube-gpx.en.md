---
title: Free alternative to Kinomap and Rouvy: YouTube rides and GPX
description: Looking for a free alternative to Kinomap or Rouvy? Ride a YouTube video at your own speed, or a GPX route whose slope the trainer follows. What it does, and what it does not.
date: 2026-12-03
order: 2
kind: guide
image: videopick
---
If you are looking for a free alternative to Kinomap or Rouvy, here is exactly what [Spindro](/) does. It plays a YouTube video, or a video file of your own, at the speed you ride. Separately, it loads a GPX route and the trainer follows its slope. The two are not joined: the video carries no gradient. If that is enough for you, it is free and needs no account.

![Ride a video: paste a YouTube link or pick a file, and say how fast the video was filmed.](shot:videopick)

## What it is and what it is not

- **A video at your speed.** Pedal faster and the video speeds up; stop and it pauses. The trainer stays in ERG and holds a power.
- **A GPX route with real slopes.** The trainer follows the gradient of the track. There is no video of that road.
- **Not both at once.** While a video is on screen the trainer is in ERG, so the slope of a route does not reach it.

Rouvy does what Spindro does not: real video of routes filmed on location, with the resistance following the gradient of the route, plus group rides and races. Prices, devices and sources are in the [comparison](/compare/). Kinomap describes itself as a geolocated video sharing platform, with thousands of videos, that pairs to your equipment ([kinomap.com](https://www.kinomap.com/en/), checked on 3 December 2026). We have not compared it point by point. A YouTube video carries no position that Spindro reads.

## Ride a YouTube video in four steps

1. Open [the web app](/app/) in Chrome or Edge, or the Android app, and tap **Connect your trainer**.
2. Tap **Games**, then **Ride a video**.
3. Under **Speed the video was filmed at:** pick 15 km/h (**Running / climbing**), 25 km/h (**Easy ride**) or 32 km/h (**Fast ride**).
4. Paste the address in **YouTube link** and tap **Watch**. **Paste link** takes it from the clipboard, and **Search on YouTube** opens a search in a new tab.

**Video from your device** plays a video file instead, a ride you filmed yourself for example. It stays on your device and plays muted, in a loop.

## How the video follows you

The playback rate is your speed divided by the filmed speed. At 25 km/h a video filmed at 25 km/h plays at normal speed; at 30 km/h it plays at 1.2 times. The rate stays between 0.25 and 2 times, and below 3 km/h the video pauses. YouTube only accepts quarter steps (0.25, 0.5, 0.75 and so on), so there the rate is rounded.

The speed is the one your trainer reports. The watts are the free-ride ERG target you set on the home screen with − and +, which starts at 60% of your FTP. For structure, tap **Play in a game** on a workout and then pick **Ride a video**: the workout sets the watts while the video plays. The ride is recorded like any other.

## How YouTube is played

The video plays in YouTube's own embedded player, loaded from YouTube, so it needs a connection. It is muted, nothing is drawn over it, and it pauses when the page is hidden. Spindro does not download the video or take its audio. If YouTube does not allow a video to be shown there, the app says so and you try another one. The YouTube Terms of Service apply, and Spindro is not affiliated with YouTube.

## Load a GPX route in three steps

1. Tap **Workouts** and scroll to **Routes**, at the bottom of the sheet.
2. Under **Gradient realism (100% = real gradient):** pick 50%, 75% or 100%. It starts at 50%.
3. Tap **Load a GPX route** and pick the file. The ride starts at once.

No file at hand? **Test climb**, **Rolling hills** and **Lakeside** are built-in sample routes.

![The Test climb sample route under way: gradient, distance, the outline of the track and the profile.](shot:route)

The app reads the track points with their elevation. It smooths the elevation, takes the slope over the next 100 metres, keeps it between −15% and +20%, and multiplies it by the realism you chose. The route runs in virtual gears (see [virtual gears and ERG](/blog/virtual-gears-and-erg/)), or in **Grade** mode if you were already in it. A file with no elevation is ridden flat, and the app says so. The card shows the gradient, the distance, the profile and the outline of the track. The track goes into the `.fit` file of the ride. Finish a route, and next time you race your own time.

## Limits

- No library of videos, and only three sample routes: you bring the link or the file.
- You ride alone. No group rides, no races.
- Trainers and their status are on the [compatibility page](/compatibility/). No iPhone or iPad.

## Questions

### Is there a free alternative to Rouvy or Kinomap?

In part. Spindro plays a video at your speed and rides GPX routes with real slopes, free. It has no video whose resistance follows the road on screen, which is what Rouvy offers.

### Does the resistance change with the video?

No. The video only changes speed. During a video the trainer holds a power in ERG.

### Can I ride a GPX route and watch a video at the same time?

Not with the slope. Opening the video puts the trainer in ERG. The route keeps counting distance, but its gradient reaches the trainer again only when you close the video.

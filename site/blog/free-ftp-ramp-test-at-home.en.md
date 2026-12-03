---
title: Free FTP ramp test at home with a smart trainer
description: Do a free FTP ramp test at home with a smart trainer in ERG mode, no subscription: 20 W more every minute, FTP as 75% of your best minute, saved in the app.
date: 2026-12-03
order: 3
kind: guide
image: ramptest
---
You can do a free FTP ramp test at home with a smart trainer and a browser. [Spindro](/) runs the test in ERG mode: the trainer adds 20 W every minute until you cannot keep pedalling, and the app estimates your FTP as 75% of your best minute. There is no account and no subscription. This page says how the test runs, how the number is computed and where it is used.

![The ramp test at step 8: the target is 240 W, the next step is 260 W.](shot:ramptest)

## What the test is

FTP is the power you can hold for about an hour. The workouts in Spindro are written in percent of it, so the number has to be about right.

The test is a workout in the list, called **Ramp FTP test**. Its shape is fixed:

- **Warm-up:** 5 minutes at 90 W.
- **Steps:** one minute each. Step 1 is 100 W and every step adds 20 W: 120, 140, 160 and so on.
- **End:** when you can no longer turn the pedals.

The steps are fixed watts, not percentages: the test is the same whatever FTP is set, and + and − do not change it. The app's label says 15 to 25 minutes. The clock shows 45:00 because the ramp is drawn up to step 40.

## Before you start

- You need a trainer the app can control: see the [compatibility page](/compatibility/). If ERG is new to you, read [free ERG workouts in the browser](/blog/free-erg-workouts-in-the-browser/).
- Close any other app that uses the trainer.
- The test ends at your limit: do it rested, with a fan and a bottle, and stop if you feel unwell.
- Keep pedalling. After the warm-up, 8 seconds under 40 rpm end the test.

## Run the test in five steps

1. Open [the web app](/app/) in Chrome or Edge, or the Android app, and tap **Connect your trainer**.
2. Tap **Workouts**, scroll to the end of the list and tap **Choose** on **Ramp FTP test**.
3. Start pedalling, or tap **Start**. **Skip step** jumps the warm-up if you are already warm.
4. Follow the steps: the trainer raises the resistance by itself every minute.
5. When you cannot hold on, stop pedalling or tap **End workout**. The app shows the estimated FTP and asks whether to save it. Tap **Yes**.

If you have never set an FTP there is a shortcut: the first time you choose a workout, the app asks **How hard do you push?** and offers **Take the test (20 min)**.

## How the FTP is computed

During the test the app records the power you produce, once a second. When the test ends it looks for your best minute: the highest average over 60 seconds in a row. Your FTP is 75% of that, rounded to the watt.

An example. You finish the 280 W step and give up 30 seconds into the 300 W step. Your best minute is half at 280 W and half at 300 W, so 290 W. The estimated FTP is 218 W.

The app then asks, for example: "Best minute: 290 W. Your estimated FTP is 218 W (was 200 W). Save it?" If the best minute is 80 W or less, it says **Test too short to estimate your FTP** and changes nothing.

It is an estimate from a short effort. If workouts then feel too easy or too hard, change the number by hand.

## Where the result goes

The FTP is saved on your device. It shows in **Settings**, under **You**, where you can also type it (80 to 500 W). From then on it sets:

- the watts of every workout and of the four training plans, which all include this test;
- the colours of the power zones;
- the efforts that the [games](/blog/games-that-are-workouts/) ask for;
- the first target of a free ride in ERG, which is 60% of FTP.

After the test the ride goes on, with the target at 50% of your FTP, so you can spin your legs. Tap **End** when you are done: the test is saved like any ride and exports as a `.fit` file.

The history also estimates FTP from any ride, as 95% of your best 20 minutes.

## Limits

- The app never asks the trainer for more than 600 W. Step 26 is 600 W, so the test tops out at an estimated FTP of about 450 W.
- If the page reloads or the app closes during the test, the test is not resumed. Start it again.
- The estimate is as accurate as the watts your trainer reports.
- No iPhone or iPad: their browsers have no Web Bluetooth.

Spindro has no paid tier. What Zwift, MyWhoosh and Rouvy cost and require is in the [comparison](/compare/).

## Questions

### Is the FTP ramp test free?

Yes. The test, the workouts and the plans are free, with no account and no subscription.

### How long does the ramp test take?

Five minutes of warm-up plus one minute per step. A rider who stops in the 280 W step is done in about 15 minutes.

### Can I do the test without a smart trainer?

Not well. With only a power meter the app shows the steps and records the watts, but it cannot set the resistance. You would have to hold each target yourself.

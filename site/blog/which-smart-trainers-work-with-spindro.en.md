---
title: FTMS vs Tacx FE-C vs Wahoo: smart trainer Bluetooth protocols
description: What FTMS, Tacx FE-C over Bluetooth, Wahoo legacy and the read-only Cycling Power service are, how each one sets ERG and slope, the order Spindro tries them in, and how to find out which protocol your trainer uses.
date: 2026-11-18
updated: 2026-12-03
order: 7
kind: guide
image: devices
---
Spindro controls a smart trainer over Bluetooth with one of three protocols: FTMS, Tacx FE-C or Wahoo legacy. A fourth group of devices only sends data. This guide covers what each one is, how it sets ERG and slope, the order Spindro picks them in, and how to tell which one your trainer uses. Models are listed in one place only: the [compatibility page](/compatibility/), which also says how sure we are of each.

![The Devices sheet with a trainer connected. The protocol is under Advanced options.](shot:devices)

## The protocols side by side

|Protocol|Bluetooth service|ERG|Slope|
|---|---|---|---|
|FTMS|`0x1826`|Opcode `0x05`|Opcode `0x11`|
|Tacx FE-C|`6e40fec1-b5a3-f393-e0a9-e50e24dcca9e`|Page `0x31`|Page `0x33`|
|Wahoo legacy|`0x1818`, with characteristic `a026e005-0a7d-4ab3-97fa-f1500f9feb8b`|Opcode `0x42`|Opcodes `0x43`, `0x46`|
|Read-only|`0x1818` or `0x1816`|None|None|

## FTMS

FTMS (Fitness Machine Service) is the Bluetooth standard for fitness machines. The trainer sends speed, cadence and power as Indoor Bike Data notifications (`0x2AD2`) and takes commands on the Control Point (`0x2AD9`). The app requests control with opcode `0x00`, then writes one command at a time. The trainer answers each on the same characteristic: `0x80`, the opcode, a result code (1 is success).

[ERG](/blog/virtual-gears-and-erg/) is opcode `0x05` plus the watts as a 16-bit integer. Slope is opcode `0x11` with wind speed, grade in units of 0.01 %, rolling resistance and wind coefficient. The Feature characteristic (`0x2ACC`) says whether the trainer supports them.

Known quirks: some trainers do not answer every command, so Spindro waits 1.5 seconds and moves on. Some, such as the [Van Rysel D100](/blog/van-rysel-d100-without-zwift/), send no cadence in the FTMS data, so Spindro also listens to the Cycling Power service.

## Tacx FE-C over Bluetooth

FE-C is the ANT+ profile for fitness equipment. Tacx trainers such as the Flux, Neo and Vortex Smart carry its messages inside a serial-style Bluetooth service: the trainer notifies on `6e40fec2-…`, the app writes to `6e40fec3-…`.

ERG is data page `0x31`, in units of 0.25 W. Slope is page `0x33`, grade in units of 0.01 % with a −200 % offset, after rider weight (page `0x37`) and wind (page `0x32`). Power and cadence come back in page `0x19`, speed in page `0x10`. Unlike FTMS, a command gets no direct reply: its result has to be requested as page `0x47`.

## Wahoo legacy

KICKR, KICKR SNAP and KICKR CORE trainers with firmware from before FTMS (roughly before 2020) take commands on a proprietary characteristic inside the standard Cycling Power service. Power and cadence arrive as ordinary Cycling Power Measurement (`0x2A63`). There is no official public documentation: the formats come from third-party projects.

The app unlocks control with `0x20 0xEE 0xFC`. ERG is `0x42` plus the watts. Slope is `0x43` (weight, rolling resistance, wind coefficient), then `0x46` with the grade. The trainer answers `0x01` plus the opcode; some firmware skips the answer.

## Read-only: Cycling Power and Speed & Cadence

A device with only Cycling Power (`0x1818`) or Cycling Speed and Cadence (`0x1816`) sends watts, or wheel and crank revolutions that give speed and cadence. There is no control channel: you set the resistance on the trainer itself.

## The order Spindro picks, and why

After connecting, Spindro reads the trainer's services and takes the first match: FTMS, then Tacx FE-C, then Wahoo legacy, then read-only. FTMS comes first even on Tacx trainers, whose recent firmware offers both. FTMS is the path the app exercises most, and no publicly documented, reproducible defect in Tacx's FTMS justifies a list of exceptions.

## How to find out which protocol your trainer uses

1. Close any other app connected to the trainer, open Spindro and tap **Connect your trainer**.
2. Look at the status row at the top of the home screen. Next to **Trainer** it shows the device name, then the protocol: FTMS, FE-C or Wahoo. A read-only device shows only its name.
3. Tap the status row to open **Devices**, then open **Advanced options**.
4. Read the trainer's entry: "Trainer · FTMS" and, below it, "Protocol: FTMS". The values are FTMS, FE-C, Wahoo and CP/CSC, which means read-only.

## Check with a Bluetooth scanner app

A generic Bluetooth scanner app that shows a device's services gives the same answer without Spindro. Connect to the trainer and compare its services with the table above. The Wahoo characteristic sits inside the Cycling Power service. Disconnect the scanner before you open Spindro: a trainer talks to one app at a time.

If Spindro cannot use a device, its message lists the Bluetooth services the device offers.

## iPhone and iPad

The protocol is half of the connection; the other half is Web Bluetooth. Every iOS browser uses Apple's engine, which has none, and there is no Spindro app for iOS. Use an Android phone, or a computer with Chrome or Edge.

## Questions

### Which protocol does Spindro use if my trainer has both FTMS and FE-C?

FTMS. In the web app the choice can be forced for debugging from the browser console with `localStorage.setItem('trainerProtocol', 'fec')` (or `'ftms'`, `'wahoo'`); remove the key to go back to automatic.

### Does my trainer support ERG mode?

If Spindro shows FTMS, FE-C or Wahoo, the trainer takes commands, and FTMS and FE-C trainers also declare whether ERG is among them. A device shown as CP/CSC is read-only: no ERG.

### Which trainers use which protocol?

The [compatibility page](/compatibility/) lists each trainer with its protocol and how sure we are that it works.

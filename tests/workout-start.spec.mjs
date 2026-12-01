// A chosen workout does not start by itself. It waits on the Today card (name, length, chart) and starts with the first pedal strokes
// or with Start; "Start workout" on the plan card and "Play in a game" are the two places where choosing is starting.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
const FAKE_BLE = fileURLToPath(new URL('./fake-ble.js', import.meta.url));

const open = async (page, { still = true, autoPause = '0' } = {}) => {
  await page.addInitScript((ap) => { try { localStorage.setItem('analytics', '0'); localStorage.setItem('ftp', '200'); localStorage.setItem('lang', 'en'); localStorage.setItem('autoPause', ap); } catch { /* */ } }, autoPause);
  await page.addInitScript({ path: FAKE_BLE });
  await page.goto('/index.html');
  await page.evaluate(async (s) => {
    while (!window.rfDevices) await new Promise((r) => setTimeout(r, 50));
    if (s) { window.__fakeBle.setCadence(0); window.__fakeBle.setSpeed?.(0); window.__fakeBle.setPower(0); }
    return window.rfDevices.add();
  }, still);
};
const pick = async (page, n = 2) => { await page.click('#openWorkouts'); await page.locator('#workoutList [data-wk]').nth(n).click(); };

test('choosing a workout only loads it: it waits on the Today card until Start', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await pick(page);
  await expect(page.locator('#workoutSheet')).toBeHidden();
  await expect(page.locator('body')).toHaveClass(/wk-ready/);
  await page.waitForTimeout(4500); // nobody pedals: nothing starts
  await expect(page.locator('body')).not.toHaveClass(/riding/);
  await expect(page.locator('#time')).toHaveText('0:00');
  // the Today card is the workout: its name, its length, its chart, Start right under it, all on the first screen
  const name = await page.locator('#freeTitle').textContent();
  expect(name).not.toMatch(/free ride/i);
  await expect(page.locator('#readyTotal')).toHaveText(/^\d+:\d\d$/);
  const prof = await page.locator('#readyProfile').boundingBox();
  expect(prof.height).toBeGreaterThanOrEqual(40);
  await expect(page.locator('#startStop')).toBeInViewport();
  await expect(page.locator('#startStop')).toHaveText('Start');
  await expect(page.locator('#dialSlot')).toBeHidden(); // the workout sets the watts, not the dial
  await expect(page.locator('#workoutCard')).toBeHidden(); // one place for the workout, not two
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // the trainer already holds the first step, so the first pedal strokes meet the right resistance
  expect(await page.evaluate(() => window.__fakeBle.state.controlLog.length)).toBeGreaterThan(0);
  await page.click('#startStop');
  await expect(page.locator('body')).toHaveClass(/riding/);
  await expect(page.locator('#workoutCard')).toBeVisible();
  await expect(page.locator('#wkName')).toHaveText(name);
  await expect(page.locator('.sheet:not([hidden])')).toHaveCount(0);
});

test('the chosen workout starts with the first pedal strokes, also with the automatic pause switched off', async ({ page }) => {
  await open(page);
  await pick(page);
  await page.waitForTimeout(1500);
  await expect(page.locator('body')).not.toHaveClass(/riding/);
  await page.evaluate(() => { window.__fakeBle.setCadence(85); window.__fakeBle.setSpeed?.(27); window.__fakeBle.setPower(140); });
  await expect(page.locator('body')).toHaveClass(/riding/, { timeout: 8000 });
  await expect(page.locator('#workoutCard')).toBeVisible();
});

test('"Choose another" swaps the waiting workout without asking, "Free ride" drops it', async ({ page }) => {
  await open(page);
  await pick(page, 2);
  const first = await page.locator('#freeTitle').textContent();
  await page.click('#readyOther');
  await page.locator('#workoutList [data-wk]').nth(4).click();
  await expect(page.locator('.dlg')).toHaveCount(0); // nothing was started: nothing to confirm
  await expect(page.locator('#freeTitle')).not.toHaveText(first);
  await expect(page.locator('body')).toHaveClass(/wk-ready/);
  await page.click('#readyClear');
  await expect(page.locator('body')).not.toHaveClass(/wk-ready|in-workout/);
  await expect(page.locator('#freeTitle')).toHaveText(/free ride/i);
  await expect(page.locator('#dialSlot')).toBeVisible();
  await expect(page.locator('#chooseWorkout')).toBeVisible();
});

test('"Play in a game" still starts at once: the game is the start', async ({ page }) => {
  await open(page);
  await page.click('#openWorkouts'); await page.locator('#workoutList [data-wk-play]').nth(2).click();
  await expect(page.locator('body')).toHaveClass(/riding/);
});

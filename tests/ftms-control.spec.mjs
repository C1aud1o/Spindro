// FTMS control: a trainer that works is talked to exactly as before; a trainer that withdraws control is asked for it again
// (only then); a trainer that accepts no command says so next to its name. Simulated trainer: tests/fake-ble.js.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const FAKE_BLE = fileURLToPath(new URL('./fake-ble.js', import.meta.url));
const REQUEST_CONTROL = 0x00, START = 0x07, TARGET_POWER = 0x05, NOT_PERMITTED = 5;

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(() => { try { if (!localStorage.getItem('__seeded')) { localStorage.setItem('__seeded', '1'); localStorage.setItem('analytics', '0'); localStorage.setItem('lang', 'en'); localStorage.setItem('ftp', '200'); localStorage.setItem('autoPause', '0'); } } catch { /* */ } });
  await page.addInitScript({ path: FAKE_BLE });
});
test.afterEach(async ({ page }) => { expect(page.errors, 'unhandled JavaScript errors in the page').toEqual([]); });

async function connect(page, kind = 'trainer') {
  await page.goto('/index.html');
  await page.waitForFunction(() => window.rfDevices);
  await page.evaluate((k) => { window.__fakeBle.next = k; return window.rfDevices.add(); }, kind);
  await expect(page.locator('#trainerStatus')).toContainText('·');
  await page.waitForTimeout(400); // the commands of the connection itself are done
}
const ops = (page) => page.evaluate(() => window.__fakeBle.state.controlLog.map((b) => b[0]));
const clear = (page) => page.evaluate(() => { window.__fakeBle.state.controlLog.length = 0; });
/** One target straight to the driver, as the app does; a refusal is an ordinary rejected promise. */
const target = (page, w) => page.evaluate((watts) => window.rfDevices.hub.trainer.driver.setTargetPower(watts).then(() => 'ok', (e) => e.message), w);

test('a trainer that answers "ok": control is requested once, at the connection, and never again', async ({ page }) => {
  await connect(page);
  const atConnect = await ops(page);
  expect(atConnect.slice(0, 2)).toEqual([REQUEST_CONTROL, START]);
  expect(atConnect.filter((o) => o === REQUEST_CONTROL)).toHaveLength(1);
  expect(atConnect.filter((o) => o === START)).toHaveLength(1);
  await clear(page);
  for (const w of [120, 150, 180, 210]) expect(await target(page, w)).toBe('ok');
  // the trainer's ordinary status messages change nothing
  await page.evaluate(() => { window.__fakeBle.pushStatus([0x08, 150, 0]); window.__fakeBle.pushStatus([0x04]); window.__fakeBle.pushStatus([0x02, 0x02]); });
  expect(await target(page, 160)).toBe('ok');
  const after = await ops(page);
  expect(after.filter((o) => o === REQUEST_CONTROL || o === START)).toEqual([]);
  expect(after.filter((o) => o === TARGET_POWER)).toHaveLength(5);
  await expect(page.locator('#trainerStatus')).not.toContainText('data only');
});

test('the trainer refuses a target with "control not permitted": the next command asks for control first, then things go on as usual', async ({ page }) => {
  await connect(page);
  await clear(page);
  await page.evaluate(() => { let once = true; window.__fakeBle.cpResult = (op) => (op === 0x05 && once ? (once = false, 5) : 1); });
  expect(await target(page, 150)).toContain('control not granted');
  expect(await target(page, 150)).toBe('ok');
  expect(await ops(page)).toEqual([TARGET_POWER, REQUEST_CONTROL, START, TARGET_POWER]);
  expect(await target(page, 170)).toBe('ok');
  expect((await ops(page)).slice(4)).toEqual([TARGET_POWER]);
});

test('the trainer says "control permission lost" in its status: the next command asks for control first', async ({ page }) => {
  await connect(page);
  await clear(page);
  await page.evaluate(() => window.__fakeBle.pushStatus([0xff]));
  expect(await target(page, 150)).toBe('ok');
  expect(await target(page, 160)).toBe('ok');
  expect(await ops(page)).toEqual([REQUEST_CONTROL, START, TARGET_POWER, TARGET_POWER]);
});

test('a trainer that always refuses is asked three times, not forever; once it accepts again the count starts over', async ({ page }) => {
  await connect(page);
  await clear(page);
  await page.evaluate((code) => { window.__fakeBle.cpResult = (op) => (op === 0x05 ? code : 1); }, NOT_PERMITTED);
  for (let i = 0; i < 8; i++) expect(await target(page, 150)).toContain('control not granted');
  const log = await ops(page);
  expect(log.filter((o) => o === REQUEST_CONTROL)).toHaveLength(3);
  expect(log.filter((o) => o === TARGET_POWER)).toHaveLength(8);
  // it starts to accept again: one successful target and the count is back to zero
  await page.evaluate(() => { window.__fakeBle.cpResult = null; });
  expect(await target(page, 150)).toBe('ok');
});

test('a trainer that refuses even Start/Resume but accepts targets is not asked again and again', async ({ page }) => {
  await page.addInitScript(() => { window.addEventListener('DOMContentLoaded', () => { window.__fakeBle.cpResult = (op) => (op === 0x07 ? 5 : 1); }); });
  await connect(page);
  await clear(page);
  for (const w of [120, 150, 180]) expect(await target(page, w)).toBe('ok');
  expect(await ops(page)).toEqual([TARGET_POWER, TARGET_POWER, TARGET_POWER]);
});

test('a trainer that accepts no command says "data only" next to its name, in the language of the app', async ({ page }) => {
  await connect(page, 'trainer-ro');
  await expect(page.locator('#trainerStatus')).toContainText('Old Smart Bike');
  await expect(page.locator('#trainerStatus')).toContainText('data only');
  expect(await page.evaluate(() => window.rfDevices.hub.trainer.controllable)).toBe(false);
  await page.click('#deviceBar');
  await expect(page.locator('#deviceList')).toContainText("Spindro can't change its resistance");
});

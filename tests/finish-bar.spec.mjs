// End of a ride: the two ways out are always on screen. "Keep riding" goes back to the paused ride, "Close ride" closes it and
// goes home, with no question (the ride is already in the history). It used to take a scroll down to a small red "Reset session".
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
const FAKE_BLE = fileURLToPath(new URL('./fake-ble.js', import.meta.url));

for (const h of [850, 640]) test(`after End at 392×${h}: "Keep riding" and "Close ride" are on screen without scrolling`, async ({ page }) => {
  await page.setViewportSize({ width: 392, height: h });
  await page.addInitScript(() => { try { localStorage.setItem('analytics', '0'); localStorage.setItem('ftp', '200'); localStorage.setItem('lang', 'en'); localStorage.setItem('autoPause', '0'); } catch { /* */ } });
  await page.addInitScript({ path: FAKE_BLE });
  await page.goto('/index.html');
  await page.evaluate(async () => { while (!window.rfDevices) await new Promise((r) => setTimeout(r, 50)); return window.rfDevices.add(); });
  await page.click('#startStop');
  await expect(page.locator('body')).toHaveClass(/riding/);
  await expect(page.locator('#time')).not.toHaveText('0:00');
  await page.click('#finishRide');
  await expect(page.locator('#finishSheet')).toBeVisible();
  await expect(page.locator('#finishKeep')).toHaveText('Keep riding'); await expect(page.locator('#reset')).toHaveText('Close ride');
  await expect(page.locator('#finishKeep')).toBeInViewport({ ratio: 1 }); await expect(page.locator('#reset')).toBeInViewport({ ratio: 1 });
  // still there when the sheet is scrolled
  await page.evaluate(() => { const s = document.querySelector('#finishSheet .sheet-body'); s.scrollTop = s.scrollHeight; });
  await expect(page.locator('#reset')).toBeInViewport({ ratio: 1 });
  // "Keep riding": back to the paused ride, nothing lost
  await page.click('#finishKeep');
  await expect(page.locator('#finishSheet')).toBeHidden();
  await expect(page.locator('body')).toHaveClass(/riding/);
  await expect(page.locator('#time')).not.toHaveText('0:00');
  // "Close ride": home, with no question in between
  await page.click('#finishRide');
  await page.click('#reset');
  await expect(page.locator('.dlg')).toHaveCount(0);
  await expect(page.locator('#finishSheet')).toBeHidden();
  await expect(page.locator('body')).not.toHaveClass(/riding/);
  await expect(page.locator('#time')).toHaveText('0:00');
});

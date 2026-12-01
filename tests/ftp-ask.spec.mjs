// Primo allenamento senza FTP impostata: l'app la chiede (livello × peso, valore proprio o test) invece di usare 200 W.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const FAKE_BLE = fileURLToPath(new URL('./fake-ble.js', import.meta.url));

test('senza FTP il primo allenamento chiede il livello e usa la stima', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('lang', 'it'); localStorage.setItem('analytics', '0'); localStorage.setItem('mass', '70'); });
  await page.addInitScript({ path: FAKE_BLE });
  await page.goto('/index.html');
  await page.click('#openWorkouts');
  await page.locator('#workoutList [data-wk]').first().click();
  await expect(page.locator('.calib-box')).toContainText('FTP');
  // "Inizio ora": 1,8 W/kg × 70 kg ≈ 125 W
  await page.locator('.ftp-levels button').first().click();
  // the workout is loaded and waits on the Today card; Start starts it
  await expect(page.locator('body')).toHaveClass(/wk-ready/);
  expect(await page.evaluate(() => localStorage.getItem('ftp'))).toBe('125');
  await page.click('#startStop');
  await expect(page.locator('#workoutCard')).toBeVisible();
  await page.click('#wkStop');
  await page.click('.dlg [data-ok]'); // "Terminare l'allenamento?"
  expect(errors).toEqual([]);
});

test('the dialog is tidy on a phone: four equal tiles, the field under its label, two full-width buttons, nothing cut', async ({ page }) => {
  for (const [w, h, lang] of [[390, 844, 'en'], [360, 640, 'de'], [320, 568, 'it']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((l) => { localStorage.setItem('lang', l); localStorage.setItem('analytics', '0'); localStorage.removeItem('ftp'); }, lang);
    await page.goto('/index.html');
    await page.click('#openWorkouts');
    await page.locator('#workoutList [data-wk]').first().click();
    await expect(page.locator('.ftp-ask')).toBeVisible();
    await page.waitForFunction(() => document.querySelector('.ftp-ask').getAnimations().every((x) => x.playState === 'finished')); // the box rises into place: measure it at rest
    const g = await page.evaluate(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
      const box = document.querySelector('.ftp-ask');
      return { box: r(box), tiles: [...box.querySelectorAll('.ftp-levels button')].map(r), label: r(box.querySelector('.ftp-own > span')), field: r(box.querySelector('.ftp-own .unit-input')),
        ok: r(box.querySelector('[data-ok]')), test: r(box.querySelector('[data-test]')), vw: innerWidth, vh: innerHeight, cut: [...box.querySelectorAll('button')].some((b) => b.scrollWidth > b.clientWidth + 1) };
    });
    const tag = `${w}x${h} ${lang}`;
    expect(new Set(g.tiles.map((t) => `${t.w}x${t.h}`)).size, `${tag}: tiles all the same size`).toBe(1);
    expect(g.label.b, `${tag}: label above the field`).toBeLessThanOrEqual(g.field.y);
    expect(g.field.w, `${tag}: field as wide as the tiles row`).toBeGreaterThanOrEqual(g.tiles[1].r - g.tiles[0].x - 2);
    expect(g.ok.w, `${tag}: both buttons the same width`).toBe(g.test.w);
    expect(g.ok.x).toBe(g.test.x);
    expect(g.test.y, `${tag}: buttons stacked`).toBeGreaterThanOrEqual(g.ok.b);
    expect(g.cut, `${tag}: no label cut`).toBe(false);
    expect(g.box.x).toBeGreaterThanOrEqual(0); expect(g.box.r).toBeLessThanOrEqual(g.vw);
    expect(g.box.y, `${tag}: dialog inside the screen`).toBeGreaterThanOrEqual(0); expect(g.box.b).toBeLessThanOrEqual(g.vh);
  }
});

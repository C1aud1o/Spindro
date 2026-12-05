// Accessibilità: axe-core sulle schermate principali dell'app e sulle pagine del sito (WCAG 2.1 A/AA).
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { readFileSync, existsSync, statSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const FAKE_BLE = fileURLToPath(new URL('./fake-ble.js', import.meta.url));
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function axe(page, label, opts = {}) {
  // a sheet still fading in has half-transparent text: wait for the entrance animations to end (endless ones, like a spinner, are left alone)
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  await page.evaluate(AXE);
  const res = await page.evaluate((o) => window.axe.run(document, { runOnly: { type: 'tag', values: o.tags }, ...(o.context ? {} : {}) }), { tags: TAGS });
  const bad = res.violations.map((v) => `${v.id}: ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  expect.soft(bad, `${label}\n${bad.join('\n')}`).toEqual([]);
}

async function openApp(page, lang = 'en') {
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); localStorage.setItem('analytics', '0'); } catch { /* */ } }, lang);
  await page.addInitScript({ path: FAKE_BLE });
  await page.goto('/index.html');
  await expect(page.locator('#startStop')).toBeVisible();
}

for (const lang of ['en', 'it']) {
  test(`app (${lang}): home, impostazioni, allenamenti, dispositivi, uscita`, async ({ page }) => {
    await openApp(page, lang);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang);
    await axe(page, `home ${lang}`);
    await page.click('#openSettings'); await page.waitForTimeout(600); await axe(page, `settings ${lang}`);
    await page.click('[data-close="settingsSheet"]');
    await page.click('#openWorkouts'); await page.waitForTimeout(600); await axe(page, `workouts ${lang}`);
    await page.click('[data-close="workoutSheet"]');
    await page.evaluate(() => { document.getElementById('devicesSheet').hidden = false; }); await page.waitForTimeout(600); await axe(page, `devices ${lang}`);
    await page.evaluate(() => { document.getElementById('devicesSheet').hidden = true; });
    await page.click('#startStop'); await page.waitForTimeout(600); await axe(page, `ride ${lang}`);
  });
}

test('app: scheda del consenso e avviso di sicurezza', async ({ page }) => {
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'en'); localStorage.removeItem('analytics'); } catch { /* */ } });
  await page.addInitScript({ path: FAKE_BLE });
  await page.goto('/index.html');
  await expect(page.locator('#consentSheet')).toBeVisible();
  await page.waitForTimeout(600); await axe(page, 'consent');
});

test('app: rispetta "riduci animazioni" e il focus è visibile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  const dur = await page.evaluate(() => { const el = document.querySelector('.cta'); return getComputedStyle(el).transitionDuration; });
  expect(parseFloat(dur)).toBeLessThan(0.01);
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  expect(outline).not.toBe('none');
});

test('contrasto: il lime #d9ff3d sullo scuro #0f0f0d supera 4,5:1', async () => {
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const [a, b] = [lum('#d9ff3d'), lum('#0f0f0d')];
  expect((a + 0.05) / (b + 0.05)).toBeGreaterThan(4.5);
});

// Le lingue del sito: quelle di config.json che hanno il loro site/i18n/<lingua>.json. Ogni lingua porta le sue pagine nei controlli qui sotto.
const SITE_CFG = JSON.parse(readFileSync(join(ROOT, 'site/config.json'), 'utf8'));
const SITE_LANGS = SITE_CFG.langs.filter((l) => existsSync(join(ROOT, `site/i18n/${l}.json`)));
const sitePre = (l) => (l === SITE_CFG.defaultLang ? '' : `/${l}`);
const siteLang = (path) => SITE_LANGS.find((l) => l !== SITE_CFG.defaultLang && path.startsWith(`/${l}/`)) || SITE_CFG.defaultLang;
const BLOG_FILES = readdirSync(join(ROOT, 'site/blog'));
// per ogni lingua: home, compatibilità, confronto, l'indice del blog e due guide, dove esistono in quella lingua; più le pagine legali
const SITE_PATHS = [
  ...SITE_LANGS.flatMap((l) => [`${sitePre(l)}/`, `${sitePre(l)}/compatibility/`, `${sitePre(l)}/compare/`,
    ...(BLOG_FILES.some((x) => x.endsWith(`.${l}.md`)) ? [`${sitePre(l)}/blog/`] : []),
    ...['van-rysel-d100-without-zwift', 'which-smart-trainers-work-with-spindro'].filter((x) => BLOG_FILES.includes(`${x}.${l}.md`)).map((x) => `${sitePre(l)}/blog/${x}/`)]),
  '/privacy/', '/it/terms/', '/licenses/', '/trademarks/'];

test.describe('sito', () => {
  let server; let base; let dist;
  test.beforeAll(async () => {
    // ogni worker costruisce in una cartella sua: due worker che ricostruiscono site/dist insieme si pestano i piedi
    dist = mkdtempSync(join(tmpdir(), 'spindro-a11y-'));
    execFileSync('node', [join(ROOT, 'site/build.mjs'), '--out', dist], { stdio: 'pipe' });
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };
    server = createServer((req, res) => {
      let p = join(dist, decodeURIComponent(req.url.split('?')[0]));
      if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
      if (!existsSync(p)) { res.writeHead(404); res.end('no'); return; }
      res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  test.afterAll(() => { server?.close(); if (dist) rmSync(dist, { recursive: true, force: true }); });

  for (const path of SITE_PATHS) {
    test(`axe ${path}`, async ({ page }) => {
      await page.route(/goatcounter|zgo\.at/, (r) => r.abort());
      // the page's own Content-Security-Policy must refuse nothing the page ships: the JSON-LD blocks are data, not script, and need no exception
      const refused = []; page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) refused.push(m.text()); });
      await page.goto(base + path);
      const ld = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)['@type']));
      if (/^(\/[a-z]{2})?\/(compatibility\/)?$/.test(path)) expect(ld).toContain('SoftwareApplication');
      if (/\/blog\/./.test(path)) expect(ld).toEqual(expect.arrayContaining(['Article', 'FAQPage', 'HowTo']));
      if (path.endsWith('/compare/')) { expect(ld).toEqual(expect.arrayContaining(['WebPage', 'SoftwareApplication', 'FAQPage'])); await expect(page.locator('table.vs tbody tr')).toHaveCount(10); await expect(page.locator('table.vs small.src a').first()).toBeVisible(); }
      expect(refused, 'blocked by the Content-Security-Policy').toEqual([]);
      const lang = await page.evaluate(() => document.documentElement.lang);
      expect(lang).toBe(siteLang(path));
      await axe(page, path);
      // il menu delle lingue si usa da tastiera e senza JavaScript: Invio sul pulsante lo apre, le voci sono link con il nome della lingua
      const menu = page.locator('header details.langs'); await expect(menu).toHaveCount(1);
      await menu.locator('summary').focus(); await page.keyboard.press('Enter');
      await expect(menu).toHaveAttribute('open', ''); await expect(menu.locator('a')).toHaveCount(SITE_LANGS.length);
      await expect(menu.locator('a[aria-current="true"]')).toHaveAttribute('hreflang', siteLang(path));
      for (const a of await menu.locator('a').all()) { await expect(a).toBeVisible(); const box = await a.boundingBox(); expect(box.height, 'voce del menu alta almeno 24 px').toBeGreaterThanOrEqual(24); expect(box.x, 'il menu resta nello schermo').toBeGreaterThanOrEqual(0); }
      await page.keyboard.press('Tab'); expect(await page.evaluate(() => document.activeElement.closest('details.langs') !== null && document.activeElement.tagName), 'Tab entra nelle voci del menu').toBe('A');
      await axe(page, `${path} (menu delle lingue aperto)`);
      await menu.locator('summary').click(); await expect(menu).not.toHaveAttribute('open', '');
      // ogni pagina porta ai testi legali e a un contatto per email; nessun link al repository
      for (const slug of ['privacy', 'terms', 'licenses', 'trademarks']) await expect(page.locator(`footer a[href$="/${slug}/"]`)).toHaveCount(1);
      await expect(page.locator('footer a[href="mailto:report@spindro.fit"]')).toHaveCount(1);
      await expect(page.locator('footer a[href="mailto:report@spindro.fit"]')).toBeVisible();
      await expect(page.locator('a[href*="github.com/C1aud1o"]')).toHaveCount(0);
    });
  }
});

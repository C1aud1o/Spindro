// D1: collegare i dispositivi. Dispositivi finti (tests/fake-ble.js): primo collegamento, problemi per piattaforma, suggerimenti,
// ricollegamento all'avvio, cadute in corsa (anche a metà della stretta di mano, due volte di fila, con allenamento o gioco aperti),
// dispositivi insoliti, prova del rullo, layout a 360×640. Si parte in inglese: i testi sono quelli in locales/en.json.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const FAKE_BLE = fileURLToPath(new URL('./fake-ble.js', import.meta.url));
const PORT = Number(process.env.PORT) || 4173;
const STORE = (extra = []) => ({ cookies: [], origins: [{ origin: `http://127.0.0.1:${PORT}`, localStorage: [{ name: 'safetyAck', value: '1' }, ...extra] }] });

const withHistory = (page) => page.addInitScript(() => { try { if (!localStorage.getItem('rideHistory')) localStorage.setItem('rideHistory', JSON.stringify([{ t: Date.now() - 864e5, dur: 1800, km: 15, avgW: 150, kj: 270, best: {} }])); } catch { /* */ } }); // i suggerimenti compaiono dopo la prima uscita
test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(() => { try { if (!localStorage.getItem('__seeded')) { localStorage.setItem('__seeded', '1'); localStorage.setItem('analytics', '0'); localStorage.setItem('lang', 'en'); localStorage.setItem('ftp', '200'); localStorage.setItem('ergW', '180'); } } catch { /* */ } });
  await page.addInitScript({ path: FAKE_BLE });
});
test.afterEach(async ({ page }) => { expect(page.errors, 'errori JavaScript non gestiti nella pagina').toEqual([]); });

// le attese del ricollegamento automatico si accorciano dai ganci del hub: backoffMs (in uscita) e idleWaits (da fermi)
const boot = async (page) => { await page.goto('/index.html'); await page.waitForFunction(() => window.rfDevices); await page.evaluate(() => { const h = window.rfDevices.hub; h.backoffMs = [80, 80, 80, 80, 80]; h.idleWaits = { fast: 80, slow: 80, fastFor: 60000 }; }); };
const fast = (page, ms = [80, 80, 80, 80, 80]) => page.evaluate((m) => { window.rfDevices.hub.backoffMs = m; window.rfDevices.hub.idleWaits = { fast: m[m.length - 1], slow: m[m.length - 1], fastFor: 60000 }; }, ms);
const next = (page, kind) => page.evaluate((k) => { window.__fakeBle.next = k; }, kind);
const erg = (page) => page.evaluate(() => window.__fakeBle.state.controlLog.filter((b) => b[0] === 0x05).map((b) => b[1] | (b[2] << 8)));
const dataEvents = (page) => page.evaluate(() => { // quante volte arriva "data" per un solo pacchetto del rullo (deve essere 1)
  const tr = window.rfDevices.hub.trainer; let n = 0; const h = () => { n++; };
  tr.addEventListener('data', h); window.__fakeBle.setPower(150); tr.removeEventListener('data', h); return n;
});
const hrEvents = (page) => page.evaluate(() => { const h = window.rfDevices.hub.hrm; let n = 0; const f = () => { n++; }; h.addEventListener('hr', f); window.__fakeBle.setHr(120); h.removeEventListener('hr', f); return n; });
const connectTrainer = async (page) => { await page.click('#welcomeConnect'); await expect(page.locator('#trainerStatus')).toContainText('Van Rysel'); };
const cards = (page) => page.locator('#deviceList .dev-card');
const adv = (page) => page.locator('#devAdvList .dev-adv-item'); // "Opzioni avanzate": a ogni apertura del pannello è chiuso
const openAdv = async (page) => { if (!(await page.locator('#devicesSheet').isVisible())) await page.click('#deviceBar'); if (!(await page.locator('#devAdvanced').evaluate((d) => d.open))) await page.click('#devAdvanced > summary'); };
const forgetCard = async (page, card) => { await card.locator('[data-forget]').click(); await page.click('.dlg [data-ok]'); };
/** Una pagina nascosta o di nuovo visibile, come quando si cambia scheda o si spegne lo schermo. */
const setHidden = (page, hidden) => page.evaluate((h) => { if (!window.__vis) { window.__vis = { v: 'visible' }; Object.defineProperty(document, 'visibilityState', { get: () => window.__vis.v, configurable: true }); } window.__vis.v = h ? 'hidden' : 'visible'; document.dispatchEvent(new Event('visibilitychange')); }, hidden);
const tries = (page) => page.evaluate(() => window.__fakeBle.tries || 0);

test.describe('funzioni pure', () => {
  test('detectSupport, explainError, nextSuggestion', async ({ page }) => {
    await page.goto('/index.html');
    const r = await page.evaluate(async () => {
      const m = await import('/js/connect.js');
      const ua = {
        ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1',
        ff: 'Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0',
        safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
        chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
        chromeDesk: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      };
      const s = (u, o = {}) => m.detectSupport({ ua: ua[u], hasBluetooth: false, ...o });
      const e = (name, message, o) => m.explainError(Object.assign(new Error(message), { name }), o);
      return {
        ios: s('ios'), ff: s('ff'), safari: s('safari'), android: s('chromeAndroid', { hasBluetooth: true }), desk: s('chromeDesk', { hasBluetooth: true }),
        app: s('chromeAndroid', { native: true }), insecure: s('chromeDesk', { hasBluetooth: false, secure: false }),
        cancelled: e('NotFoundError', 'User cancelled the requestDevice() chooser.'),
        permission: e('NotAllowedError', 'Bluetooth permission has been blocked.'),
        gesture: e('NotAllowedError', 'Must be handling a user gesture to show a permission request.'),
        off: e('NotFoundError', 'Bluetooth adapter not available.'),
        nativeOff: e('Error', 'Bluetooth is not enabled'),
        busy: e('NetworkError', 'GATT operation failed for unknown reason.', { afterPick: true }),
        already: e('Error', 'Device already connected'),
        none: [m.nextSuggestion({ trainer: false }), m.nextSuggestion({ trainer: true, riding: true })],
        seq: [m.nextSuggestion({ trainer: true }), m.nextSuggestion({ trainer: true, haveClick: true }), m.nextSuggestion({ trainer: true, haveClick: true, haveHr: true }),
          m.nextSuggestion({ trainer: true, dismissed: ['click'] }), m.nextSuggestion({ trainer: true, dismissed: ['click', 'hr'] })],
        backoff: [0, 1, 2, 3, 99].map((i) => m.backoffAt(m.BACKOFF_MS, i)),
      };
    });
    expect([r.ios.reason, r.ios.platform]).toEqual(['ios', 'ios']);
    expect(r.ff.reason).toBe('firefox'); expect(r.safari.reason).toBe('safari');
    expect(r.android).toMatchObject({ ok: true, platform: 'android' }); expect(r.desk).toMatchObject({ ok: true, platform: 'desktop' });
    expect(r.app).toMatchObject({ ok: true, platform: 'app' }); expect(r.insecure.reason).toBe('insecure');
    expect([r.cancelled, r.permission, r.gesture, r.off, r.nativeOff, r.busy, r.already]).toEqual(['cancelled', 'permission', 'unknown', 'off', 'off', 'busy', 'already']);
    expect(r.none).toEqual([null, null]);
    expect(r.seq).toEqual(['click', 'hr', null, 'hr', null]);
    expect(r.backoff).toEqual([1000, 2000, 5000, 10000, 30000]);
  });
});

test.describe('1 · prima volta, solo rullo', () => {
  test('un pulsante, la riga che spiega la lista, watt dal vivo dopo il tocco', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('#welcome')).toBeVisible();
    await expect(page.locator('#welcome .fine')).toContainText('pick your trainer');
    await expect(page.locator('#welcomeConnect')).toHaveText('Connect your trainer');
    const t0 = Date.now();
    await page.click('#welcomeConnect'); // l'unico tocco dell'app: poi decide il browser con la sua lista
    await expect(page.locator('#power')).toHaveText('150');
    console.log(`D1 caso 1: ${Date.now() - t0} ms dal tocco ai watt (dispositivo finto), 1 tocco nell'app`);
    await expect(page.locator('.sheet:not([hidden])')).toHaveCount(0); // niente fogli in mezzo
  });

  test('iPhone: browser senza Web Bluetooth, lo dice e dice cosa fare', async ({ browser }) => {
    const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1', viewport: { width: 390, height: 780 }, storageState: STORE([{ name: 'analytics', value: '0' }, { name: 'lang', value: 'en' }]) });
    const page = await ctx.newPage();
    await page.addInitScript(() => { delete Navigator.prototype.bluetooth; });
    await page.goto('/index.html');
    await expect(page.locator('#unsupported')).toBeVisible();
    await expect(page.locator('#unsupported')).toContainText('iPhone and iPad');
    await expect(page.locator('#unsupported')).toContainText('Android phone');
    await expect(page.locator('#unsupported')).not.toContainText('Bluefy');
    await page.click('#welcomeConnect');
    await expect(page.locator('#connectHelp')).toBeHidden(); // non si ripete il testo già in alto
    await ctx.close();
  });

  test('Firefox: dice di usare Chrome o Edge', async ({ browser }) => {
    const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0', storageState: STORE([{ name: 'analytics', value: '0' }, { name: 'lang', value: 'en' }]) });
    const page = await ctx.newPage();
    await page.addInitScript(() => { delete Navigator.prototype.bluetooth; });
    await page.goto('/index.html');
    await expect(page.locator('#unsupported')).toContainText(/Firefox/);
    await ctx.close();
  });

  test('Bluetooth spento: lo dice prima di aprire la lista, con il passo giusto per la piattaforma', async ({ page }) => {
    await page.goto('/index.html');
    await page.evaluate(() => { navigator.bluetooth.getAvailability = async () => false; window.__asked = 0; const r = navigator.bluetooth.requestDevice; navigator.bluetooth.requestDevice = (o) => { window.__asked++; return r(o); }; });
    await page.click('#welcomeConnect');
    await expect(page.locator('#connectHelp')).toContainText('Bluetooth is off');
    await expect(page.locator('#connectHelp')).toContainText('system settings'); // desktop
    expect(await page.evaluate(() => window.__asked)).toBe(0);
    await page.click('#connectHelpRetry'); // "Riprova" non ripete il controllo: apre la lista (Chrome ha il suo "Accendi Bluetooth")
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel');
  });

  test('permesso negato: Android Chrome e desktop hanno istruzioni diverse', async ({ page }) => {
    await page.goto('/index.html');
    await page.evaluate(() => { navigator.bluetooth.requestDevice = () => Promise.reject(Object.assign(new Error('Bluetooth permission has been blocked.'), { name: 'NotAllowedError' })); });
    await page.click('#welcomeConnect');
    await expect(page.locator('#connectHelp')).toContainText('permission is blocked');
    await expect(page.locator('#connectHelp')).toContainText('Site settings');
    await expect(page.locator('#connectHelpReport')).toHaveCount(0); // non è un problema del dispositivo: niente "segnala"
  });

  test('rullo già in uso da un\'altra app: lo dice con il nome', async ({ page }) => {
    await page.goto('/index.html');
    await page.evaluate(() => { window.__fakeBle.failConnect = 1; });
    await page.click('#welcomeConnect');
    await expect(page.locator('#connectHelp')).toContainText("Couldn't connect to Van Rysel");
    await expect(page.locator('#connectHelp')).toContainText('another app');
    await expect(page.locator('#connectHelp li')).toHaveCount(3);
    await page.click('#connectHelpRetry');
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel');
    await expect(page.locator('#connectHelp')).toBeHidden();
  });

  test('sul telefono lo stesso flusso entra in 390×780 senza scorrere in orizzontale', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await page.goto('/index.html');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('#welcomeConnect')).toBeInViewport();
  });

  test('after connecting, Start starts the ride with nothing in between; the consent is not asked again', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: STORE([]).origins ? { cookies: [], origins: [{ origin: `http://127.0.0.1:${PORT}`, localStorage: [{ name: 'analytics', value: '0' }, { name: 'lang', value: 'en' }] }] } : undefined });
    const page = await ctx.newPage();
    await page.addInitScript({ path: FAKE_BLE });
    await page.goto('/index.html');
    await page.click('#welcomeConnect');
    await expect(page.locator('#power')).toHaveText('150');
    await expect(page.locator('.sheet:not([hidden])')).toHaveCount(0); // collegare non apre nessun foglio
    await page.click('#startStop'); // the first Start starts the ride: nothing opens in between
    await expect(page.locator('body')).toHaveClass(/riding/);
    await expect(page.locator('.sheet:not([hidden])')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.sheet:not([hidden])')).toHaveCount(0);
    await ctx.close();
  });
});

test.describe('2 · rullo, comandi e cardio: un suggerimento alla volta', () => {
  test('dopo il rullo "Aggiungi i comandi", poi "Aggiungi il cardio"; "Non fa per me" vale per sempre', async ({ page }) => {
    await withHistory(page); await boot(page);
    await expect(page.locator('#suggest')).toBeHidden(); // senza rullo non si suggerisce nulla
    await connectTrainer(page);
    await expect(page.locator('#suggest')).toBeVisible();
    await expect(page.locator('#suggestAdd')).toHaveText('Add your controller');
    await expect(page.locator('#suggest:visible')).toHaveCount(1);
    // un tocco: la lista del browser mostra solo i comandi Zwift
    await page.evaluate(() => { const r = navigator.bluetooth.requestDevice; navigator.bluetooth.requestDevice = (o) => { window.__opts = o; return r(o); }; });
    await page.click('#suggestAdd');
    await expect(page.locator('#clickStatus')).toContainText('Zwift Click');
    const o = await page.evaluate(() => window.__opts);
    expect(o.filters.flatMap((f) => f.services || [])).toEqual([0xfc82]); // niente rulli nella lista
    await expect(page.locator('#suggestAdd')).toHaveText('Add heart rate');
    await page.click('#suggestNever');
    await expect(page.locator('#suggest')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('suggestOff'))).toBe('["hr"]');
    await page.reload();
    await expect(page.locator('#suggest')).toBeHidden();
  });

  test('"Non fa per me" sui comandi passa al cardio; non compare mentre si pedala né a un foglio aperto', async ({ page }) => {
    await withHistory(page); await boot(page);
    await connectTrainer(page);
    await page.click('#suggestNever');
    await expect(page.locator('#suggestAdd')).toHaveText('Add heart rate');
    await page.click('#startStop');
    await expect(page.locator('#suggest')).toBeHidden();
    await page.click('#startStop');
  });

  test('un dispositivo con più ruoli viene spiegato a parole', async ({ page }) => {
    await boot(page);
    await connectTrainer(page); // rullo
    await page.click('#deviceBar');
    await expect(page.locator('#deviceList')).not.toContainText('Sets the resistance'); // il primo livello resta semplice
    await openAdv(page);
    await expect(adv(page).first()).toContainText('Sets the resistance');
    await expect(adv(page).first()).toContainText('Protocol: FTMS');
    // Cycling Power + CSC (misuratore con cadenza): "un solo dispositivo, più compiti"
    await next(page, 'cps-csc'); await page.click('#addDevice');
    await expect(adv(page).nth(1)).toContainText('Measures your real watts');
    // FTMS + cardio nello stesso apparecchio: due ruoli, spiegati
    await next(page, 'trainer-hr'); await page.click('#addDevice');
    await expect(page.locator('#toast')).toContainText('works as trainer + heart rate');
    await expect(adv(page).nth(1)).toContainText('One device, several jobs: trainer + heart rate');
  });
});

test.describe('3 · il giorno dopo', () => {
  const known = [{ id: 'fake-trainer', name: 'Van Rysel D100 (finto)', roles: ['trainer'] }, { id: 'fake-hr', name: 'Fake HRM', roles: ['hr'] }];
  test('si ricollegano da soli; nel frattempo "Ricollego…" per ciascuno', async ({ page }) => {
    await page.addInitScript((k) => { localStorage.setItem('devKnown', JSON.stringify(k)); window.__fakeBle.known = [window.__fakeBle.make('trainer'), window.__fakeBle.make('hr')]; window.__fakeBle.connectDelay = 600; }, known);
    await page.goto('/index.html');
    await expect(page.locator('#trainerStatus')).toHaveText('Searching…');
    await expect(page.locator('#hrStatus')).toHaveText('Searching…');
    // no big button that cannot be pressed: a line that names the trainer being looked for, and a way to pick another
    await expect(page.locator('#welcomeConnect')).toHaveCount(0);
    await expect(page.locator('#welcomeSearching')).toContainText('Searching for Van Rysel D100 (finto)');
    await expect(page.locator('#welcomeSearching #welcomeOther')).toHaveText('Choose another');
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 6000 });
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM', { timeout: 6000 });
    await expect(page.locator('#connectHelp')).toBeHidden();
  });

  test('the same strap picked again under a new id: no "Reconnect" left on the home while it is connected, the dead entry is forgotten', async ({ page }) => {
    // a browser that does not keep the permission: getDevices() is empty and the remembered id ("old-hr") will never come back
    await page.addInitScript(() => { localStorage.setItem('devKnown', JSON.stringify([{ id: 'old-hr', name: 'Fake HRM', roles: ['hr'] }])); window.__fakeBle.known = []; });
    await page.goto('/index.html');
    await expect(page.locator('#welcomeConnect')).toHaveText('Reconnect Fake HRM', { timeout: 4000 });
    // the person adds the strap from the list instead: the browser hands out another id ("fake-hr")
    await page.evaluate(() => { window.__fakeBle.next = 'hr'; });
    await page.click('#deviceBar'); await page.click('#addDevice');
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM');
    await expect(page.locator('#deviceList .dev-card')).toHaveCount(1);
    await expect(page.locator('[data-reconnect]')).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('devKnown')).map((k) => k.id))).toEqual(['fake-hr']);
    await page.click('[data-close="devicesSheet"]');
    await expect(page.locator('#welcomeConnect')).not.toContainText('Reconnect');
  });

  test('il browser non ricorda i permessi: una volta sola "Serve un tocco" e un pulsante "Ricollega" per ciascuno', async ({ page }) => {
    await page.addInitScript((k) => { localStorage.setItem('devKnown', JSON.stringify(k)); window.__fakeBle.known = []; window.__asks = []; const r = navigator.bluetooth.requestDevice; navigator.bluetooth.requestDevice = (o) => { window.__asks.push(o); window.__fakeBle.next = window.__asks.length === 1 ? 'trainer' : 'hr'; return r(o); }; }, known);
    await page.goto('/index.html');
    await expect(page.locator('#trainerStatus')).toHaveText('—', { timeout: 3000 });
    await expect(page.locator('#welcomeConnect')).toHaveText('Reconnect Van Rysel D100 (finto)');
    await expect(page.locator('#welcomeConnect')).toBeEnabled();
    // nessun ciclo di errori: il browser è stato interrogato una volta per dispositivo, nessun messaggio, nessun tentativo di collegamento
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__fakeBle.getDevicesCalls)).toBeLessThanOrEqual(known.length);
    expect(await tries(page)).toBe(0);
    await expect(page.locator('#toast.show, #toast.on')).toHaveCount(0);
    await expect(page.locator('#connectHelp')).toBeHidden();
    await page.click('#welcomeConnect');
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel');
    // la lista del browser era ristretta a quel nome
    expect(await page.evaluate(() => window.__asks[0].filters)).toEqual([{ name: 'Van Rysel D100 (finto)' }]);
    // e col rullo collegato resta l'altro dispositivo, con il suo "Ricollega" nella scheda
    await page.click('#deviceBar');
    await expect(cards(page)).toHaveCount(2);
    await expect(cards(page).nth(1).locator('.dev-state')).toHaveText('Needs a tap');
    await expect(cards(page).nth(1).locator('button')).toHaveText(['Reconnect', 'Forget']);
    await cards(page).nth(1).locator('[data-reconnect]').click();
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM');
    await expect(cards(page)).toHaveCount(2);
    await expect(page.locator('[data-reconnect]')).toHaveCount(0);
  });

  test('un dispositivo spento: "Cerco…" senza messaggi, e si collega da solo appena si accende', async ({ page }) => {
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push(`console: ${m.text()}`); });
    await page.addInitScript((k) => { localStorage.setItem('devKnown', JSON.stringify(k)); window.__fakeBle.known = [window.__fakeBle.make('trainer'), window.__fakeBle.make('hr')]; window.__fakeBle.failConnect = 1000; }, known);
    await page.goto('/index.html');
    await page.waitForFunction(() => window.rfDevices);
    await page.evaluate(() => { const h = window.rfDevices.hub; h.idleWaits = { fast: 200, slow: 200, fastFor: 60000 }; });
    await page.click('#deviceBar');
    await expect(cards(page).filter({ hasText: 'Fake HRM' }).locator('.dev-state')).toHaveText('Searching…');
    await expect(cards(page).filter({ hasText: 'Fake HRM' }).locator('button')).toHaveText(['Forget']); // niente "Ricollega": l'app sta già cercando
    await expect.poll(() => tries(page)).toBeGreaterThan(4); // continua a provare, un dispositivo alla volta
    await expect(page.locator('#toast.show, #toast.on')).toHaveCount(0);
    await expect(page.locator('#connectHelp')).toBeHidden();
    await expect(page.locator('#devMsg')).toBeHidden();
    // il rullo si accende (qui dopo qualche secondo invece di 20: le attese sono accorciate): si collega da solo, senza toccare nulla
    await page.evaluate(() => { window.__fakeBle.failConnect = 0; });
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 6000 });
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM', { timeout: 6000 });
    await expect(cards(page).locator('.dev-state')).toHaveText(['Connected', 'Connected']);
    await expect(page.locator('#toast.show, #toast.on')).toHaveCount(0);
  });

  test('il rullo si prova per primo; un dispositivo alla volta', async ({ page }) => {
    await page.addInitScript((k) => {
      localStorage.setItem('devKnown', JSON.stringify([...k].reverse())); // la fascia è la prima della lista
      window.__fakeBle.known = [window.__fakeBle.make('hr'), window.__fakeBle.make('trainer')]; window.__fakeBle.failConnect = 1000;
      window.__order = []; window.__maxParallel = 0; let now = 0;
      for (const d of window.__fakeBle.known) { const c = d.gatt.connect; d.gatt.connect = async function () { window.__order.push(d.id); now++; window.__maxParallel = Math.max(window.__maxParallel, now); try { return await c.call(this); } finally { now--; } }; }
    }, known);
    await page.goto('/index.html');
    await page.waitForFunction(() => window.rfDevices);
    await expect.poll(() => page.evaluate(() => window.__order.length)).toBeGreaterThan(1);
    expect((await page.evaluate(() => window.__order))[0]).toBe('fake-trainer');
    expect(await page.evaluate(() => window.__maxParallel)).toBe(1);
  });

  test('a pagina nascosta non si prova nulla; appena torna visibile si riparte subito', async ({ page }) => {
    await page.addInitScript((k) => { localStorage.setItem('devKnown', JSON.stringify(k)); window.__fakeBle.known = [window.__fakeBle.make('trainer'), window.__fakeBle.make('hr')]; window.__fakeBle.failConnect = 1000; }, known);
    await page.goto('/index.html');
    await page.waitForFunction(() => window.rfDevices);
    await page.evaluate(() => { window.rfDevices.hub.idleWaits = { fast: 150, slow: 150, fastFor: 60000 }; });
    await expect.poll(() => tries(page)).toBeGreaterThan(2);
    await setHidden(page, true);
    await page.waitForTimeout(400); // un tentativo già partito può finire
    const frozen = await tries(page);
    await page.waitForTimeout(1500);
    expect(await tries(page), 'nessun tentativo con la pagina nascosta').toBe(frozen);
    await page.evaluate(() => { window.__fakeBle.failConnect = 0; });
    await setHidden(page, false);
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 3000 });
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM', { timeout: 3000 });
  });

  test('un dispositivo dimenticato non si prova mai più, anche se è lì accanto', async ({ page }) => {
    await page.addInitScript((k) => { if (!localStorage.getItem('__d2')) { localStorage.setItem('__d2', '1'); localStorage.setItem('devKnown', JSON.stringify(k)); localStorage.setItem('devRoles', JSON.stringify({ 'fake-hr': 'x', 'n:Fake HRM': 'x', 'fake-other': 'y' })); } window.__fakeBle.known = [window.__fakeBle.make('trainer'), window.__fakeBle.make('hr')]; window.__fakeBle.failConnect = 1000; }, known);
    await page.goto('/index.html');
    await page.waitForFunction(() => window.rfDevices);
    await page.evaluate(() => { window.rfDevices.hub.idleWaits = { fast: 100, slow: 100, fastFor: 60000 }; });
    await page.click('#deviceBar');
    await forgetCard(page, cards(page).filter({ hasText: 'Fake HRM' }));
    await expect(cards(page)).toHaveCount(1);
    const before = await page.evaluate(() => window.__fakeBle.triesBy['fake-hr'] || 0);
    await page.evaluate(() => { window.__fakeBle.failConnect = 0; });
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 4000 }); // il rullo sì
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => window.__fakeBle.triesBy['fake-hr'] || 0), 'nessun tentativo dopo "Dimentica"').toBe(before);
    await expect(page.locator('#hrStatus')).toHaveText('—');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('devKnown')).map((k) => k.id))).toEqual(['fake-trainer']);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('devRoles')))).toEqual({ 'fake-other': 'y' });
    expect(await page.evaluate(() => window.__fakeBle.forgot)).toEqual(['fake-hr']); // il permesso del browser
    // anche dopo un riavvio
    await page.reload();
    await page.waitForFunction(() => window.rfDevices);
    await page.waitForTimeout(1000);
    await expect(page.locator('#hrStatus')).toHaveText('—');
  });

  test('"Dimentica" senza forget() nel browser: nessun errore e il dispositivo esce comunque dall\'elenco', async ({ page }) => {
    await page.addInitScript((k) => { localStorage.setItem('devKnown', JSON.stringify(k)); window.__fakeBle.noForget = true; window.__fakeBle.known = [window.__fakeBle.make('trainer'), window.__fakeBle.make('hr')]; }, known);
    await page.goto('/index.html');
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM', { timeout: 6000 });
    await page.click('#deviceBar');
    await forgetCard(page, cards(page).filter({ hasText: 'Fake HRM' }));
    await expect(cards(page)).toHaveCount(1);
    await expect(page.locator('#hrStatus')).toHaveText('—');
  });

  test('watchAdvertisements, dove c\'è: si prova appena il dispositivo si annuncia, senza aspettare l\'attesa lunga', async ({ page }) => {
    await page.addInitScript((k) => {
      localStorage.setItem('devKnown', JSON.stringify([k[1]])); window.__fakeBle.failConnect = 1;
      const hr = window.__fakeBle.make('hr'); window.__fakeBle.known = [hr]; window.__watch = 0;
      hr.watchAdvertisements = async () => { window.__watch++; };
    }, known);
    await page.goto('/index.html');
    await page.waitForFunction(() => window.rfDevices && window.__watch > 0);
    await page.evaluate(() => { const h = window.rfDevices.hub; h.idleWaits = { fast: 60000, slow: 60000, fastFor: 60000 }; }); // senza l'annuncio non si proverebbe prima di un minuto
    await expect.poll(() => tries(page)).toBe(1);
    await page.evaluate(() => window.__fakeBle.known[0].dispatchEvent(new Event('advertisementreceived')));
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM', { timeout: 3000 });
  });

  test('le attese: 5 s il primo minuto, poi 15 s; in uscita quelle brevi', async ({ page }) => {
    await page.goto('/index.html');
    await page.waitForFunction(() => window.rfDevices);
    const w = await page.evaluate(() => { const h = window.rfDevices.hub; const now = Date.now(); return [h.waitAfter({ attempt: 3, since: now }), h.waitAfter({ attempt: 3, since: now - 59000 }), h.waitAfter({ attempt: 3, since: now - 61000 })]; });
    expect(w).toEqual([5000, 5000, 15000]);
    await page.evaluate(() => { const h = window.rfDevices.hub; h.isRiding = () => true; });
    expect(await page.evaluate(() => { const h = window.rfDevices.hub; return [h.waitAfter({ attempt: 0, since: 0 }), h.waitAfter({ attempt: 9, since: 0 })]; })).toEqual([1000, 30000]);
  });
});

test.describe('4 · cadute in corsa', () => {
  test('rullo in ERG: la registrazione continua, avviso, ritenta, rimette i 180 W; nessun dato doppio', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await expect(page.locator('#power')).toHaveText('150');
    const base = await dataEvents(page);
    await page.click('#startStop');
    await expect.poll(async () => (await page.evaluate(() => window.rfDevices.ride().samples))).toBeGreaterThan(1);
    const before = (await erg(page)).length;
    await fast(page, [1500, 80]);
    await page.evaluate(() => window.__fakeBle.disconnectTrainer());
    await expect(page.locator('#dropBanner')).toBeVisible();
    await expect(page.locator('#dropText')).toContainText('Van Rysel');
    await expect(page.locator('#dropText')).toContainText('keeps recording');
    await expect(page.locator('#trainerStatus')).toHaveText('Searching…');
    const s1 = await page.evaluate(() => window.rfDevices.ride().samples);
    await expect.poll(() => page.evaluate(() => window.rfDevices.ride().samples)).toBeGreaterThan(s1); // pedalare registrato anche a rullo caduto
    expect(await page.evaluate(() => window.rfDevices.ride().last.power), 'i watt non restano congelati').toBe(0);
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 8000 });
    await expect(page.locator('#dropBanner')).toBeHidden();
    await expect.poll(async () => (await erg(page)).length).toBeGreaterThan(before);
    expect((await erg(page)).pop()).toBe(180); // la modalità e il valore di prima
    expect(await dataEvents(page), 'dopo la riconnessione ogni pacchetto arriva una volta sola').toBe(base);
    expect(await page.evaluate(() => window.rfDevices.ride().running)).toBe(true);
    await page.click('#startStop');
  });

  test('due cadute di fila: nessun ascoltatore in più, nessun "ricollego" bloccato', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    const base = await dataEvents(page);
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => window.__fakeBle.disconnectTrainer());
      await expect(page.locator('#trainerStatus')).toHaveText('Searching…');
      await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 6000 });
    }
    expect(await dataEvents(page)).toBe(base);
    await page.click('#deviceBar');
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first().locator('.dev-state')).toHaveText('Connected');
    expect(await page.evaluate(() => window.rfDevices.hub.busy)).toBe(false);
  });

  test('cade durante la stretta di mano del ricollegamento: riprova e alla fine è tutto a posto', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.evaluate(() => { window.__fakeBle.dropAt = 2; window.__fakeBle.disconnectTrainer(); });
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 8000 });
    expect(await page.evaluate(() => window.rfDevices.hub.busy)).toBe(false);
    expect(await page.evaluate(() => window.rfDevices.hub.entries.map((e) => e.state))).toEqual(['connected']);
  });

  test('cade durante il primo collegamento: errore chiaro, niente voce rimasta a metà', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => { window.__fakeBle.dropAt = 2; });
    await page.click('#welcomeConnect');
    await expect(page.locator('#connectHelp')).toBeVisible();
    expect(await page.evaluate(() => window.rfDevices.hub.entries.length)).toBe(0);
    expect(await page.evaluate(() => window.rfDevices.hub.busy)).toBe(false);
    await page.click('#connectHelpRetry');
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel');
  });

  test('con un allenamento in corso il passo giusto torna dopo la caduta', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.click('#openWorkouts');
    await page.locator('#workoutList [data-wk]').first().click();
    await expect(page.locator('#workoutCard')).toBeVisible();
    await expect(page.locator('#target')).toContainText('W');
    await page.evaluate(() => window.__fakeBle.disconnectTrainer());
    await expect(page.locator('#trainerStatus')).toHaveText('Searching…');
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 8000 });
    await expect(page.locator('#workoutCard')).toBeVisible();
    const shown = parseInt(await page.locator('#target').textContent(), 10);
    await expect.poll(async () => (await erg(page)).pop()).toBe(shown); // il watt del passo, non quello di prima dell'allenamento
    await page.click('#wkStop'); await page.click('.dlg [data-ok]');
  });

  test('con un gioco aperto: nessun errore, il gioco resta aperto e al ritorno i watt riprendono', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.click('#openGame');
    await page.evaluate(() => document.body.classList.add('dev'));
    await page.click('.game-card[data-game="mattoni"]');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__fakeBle.disconnectTrainer());
    await expect(page.locator('#dropBanner')).toBeVisible();
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 8000 });
    await expect(page.locator('#gamePanel')).toBeVisible();
    await page.evaluate(() => window.__fakeBle.setPower(210));
    await expect(page.locator('#power')).toHaveText('210');
  });

  test('cardio: cade e torna, il battito riprende senza dati doppi', async ({ page }) => {
    await boot(page);
    await next(page, 'hr'); await page.click('#welcomeConnect');
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM');
    const base = await hrEvents(page);
    await page.evaluate(() => window.__fakeBle.drop('hr'));
    await expect(page.locator('#hr')).not.toHaveText('120');
    await expect(page.locator('#dropText')).toContainText('Fake HRM');
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM', { timeout: 6000 });
    await page.evaluate(() => window.__fakeBle.setHr(133));
    await expect(page.locator('#hr')).toHaveText('133');
    expect(await hrEvents(page)).toBe(base);
  });

  test('Click: cade e torna, un solo cambio per ogni pressione', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('mode', 'gears'); localStorage.setItem('autoPause', '0'); }); // marce virtuali; niente partenza/pausa automatica
    await boot(page);
    await connectTrainer(page);
    await next(page, 'click'); await page.click('#deviceBar'); await page.click('#addDevice');
    await expect(page.locator('#clickStatus')).toContainText('Zwift Click');
    await page.click('#devicesSheet .close');
    await page.click('#startStop'); // in uscita + e − cambiano marcia (da fermi il Click naviga i menu)
    await page.evaluate(() => window.__fakeBle.drop('click'));
    await expect(page.locator('#dropText')).toContainText('Zwift Click');
    await expect(page.locator('#clickStatus')).toContainText('Zwift Click', { timeout: 6000 });
    await page.waitForTimeout(1200); // la stretta di mano del Click finisce un attimo dopo il collegamento
    const g0 = await page.locator('#gearNum').textContent();
    await page.evaluate(() => window.__fakeBle.press(1));
    await expect(page.locator('#gearNum')).not.toHaveText(g0);
    expect(parseInt(await page.locator('#gearNum').textContent(), 10) - parseInt(g0, 10)).toBe(1);
  });

  test('fuori dall\'uscita non ci si arrende mai: continua da solo e si ricollega appena il rullo risponde, senza pulsanti', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.evaluate(() => { window.__fakeBle.failConnect = 99; window.__fakeBle.disconnectTrainer(); });
    await expect(page.locator('#dropText')).toContainText('disconnected. Reconnecting');
    await expect.poll(() => tries(page)).toBeGreaterThan(8); // ben più dei vecchi 4 tentativi "da fermo"
    await expect(page.locator('#dropText')).toContainText('Reconnecting');
    await expect(page.locator('#dropBanner button')).toHaveCount(0);
    await expect(page.locator('#toast.show, #toast.on')).toHaveCount(0);
    await page.evaluate(() => { window.__fakeBle.failConnect = 0; });
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 6000 });
    await expect(page.locator('#dropBanner')).toBeHidden();
  });

  test('in uscita non si molla mai: continua a ritentare finché dura', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.click('#startStop');
    await page.evaluate(() => { window.__fakeBle.failConnect = 8; window.__fakeBle.disconnectTrainer(); });
    await page.waitForTimeout(1500); // più dei 4 tentativi "da fermo"
    await expect(page.locator('#dropText')).toContainText('Reconnecting');
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel', { timeout: 8000 });
    await page.click('#startStop');
  });
});

test.describe('5 · dispositivi insoliti', () => {
  test('a Van Rysel trainer is known by its real Bluetooth name (VANRYSEL-HT-xxxx), also when its services cannot be listed', async ({ page }) => {
    await boot(page);
    const r = await page.evaluate(async () => {
      const m = await import('/js/devices.js');
      return { named: m.classify([], 'VANRYSEL-HT-45d3').roles, filters: m.REQUEST.filters.map((f) => f.namePrefix).filter(Boolean), other: m.classify([], 'Mystery Gadget').roles };
    });
    expect(r.named).toEqual(['trainer']); expect(r.filters).toContain('VANRYSEL'); expect(r.other).toEqual([]);
  });
  test('the phone drops the link right after connecting: the services are asked again and the trainer connects', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => { window.__fakeBle.servicesFail = 1; });
    await page.click('#welcomeConnect');
    await expect(page.locator('#power')).toHaveText('150');
    await expect(page.locator('#connectHelp')).toBeHidden();
    const diary = await page.evaluate(async () => (await new Promise((r) => setTimeout(r, 500)), localStorage.getItem('diagLog') || ''));
    expect(diary).toMatch(/services: none at first \(NetworkError: GATT Server is disconnected[^)]*; link down\), trying again/);
    expect(diary).toMatch(/services: [^"]*Fitness Machine/i);
  });
  test('dispositivo non supportato: nome e servizi, "Segnala questo dispositivo" senza dati personali', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => { window.__urls = []; window.open = (u) => { window.__urls.push(u); return null; }; });
    await next(page, 'weird');
    await page.click('#welcomeConnect');
    await expect(page.locator('#connectHelp')).toContainText('can\'t use “Mystery Gadget” yet');
    await expect(page.locator('#connectHelp')).toContainText('0x1234');
    await page.click('#connectHelpReport');
    // an e-mail ready in the person's own mail program (no GitHub account needed), with the device's name and services and nothing personal
    const raw = await page.evaluate(() => window.__urls[0]);
    expect(raw.startsWith('mailto:report@spindro.fit?')).toBe(true);
    const url = new URL(raw);
    expect(url.searchParams.get('subject')).toBe('[Device] Mystery Gadget');
    const details = url.searchParams.get('body');
    expect(details).toContain('BLE name: Mystery Gadget'); expect(details).toContain('0x1234'); expect(details).toContain('Protocol used: not supported');
    // the steps of the connection travel with the report: what was chosen and which services answered (a report used to arrive with "Last steps:" empty)
    expect(details).toContain('BLE · chosen: Mystery Gadget'); expect(details).toMatch(/BLE · services: .*0x1234/); expect(details).toContain('BLE · failed: Error: No supported service');
    expect(details).not.toMatch(/localStorage|127\.0\.0\.1|@/);
    await page.locator('.dlg [data-cancel]').click();
    expect(await page.evaluate(() => window.rfDevices.hub.entries.length)).toBe(0);
  });

  test('lo stesso dispositivo scelto due volte: lo dice con il nome, non lo raddoppia', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.click('#deviceBar');
    await page.click('#addDevice');
    await expect(page.locator('#toast')).toContainText('Van Rysel D100 (finto) is already connected');
    await expect(cards(page)).toHaveCount(1);
  });

  test('due fonti di battito: vince l\'ultima, la precedente si toglie e lo dice', async ({ page }) => {
    await boot(page);
    await next(page, 'hr'); await page.click('#welcomeConnect');
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM');
    await page.click('#deviceBar');
    await next(page, 'hr2'); await page.click('#addDevice');
    await expect(page.locator('#toast')).toContainText('Fake HRM was disconnected');
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toContainText('Fake HRM 2');
    await page.evaluate(() => window.__fakeBle.setHr(150));
    await expect(page.locator('#hr')).toHaveText('150');
  });

  test('un rullo che ritrasmette il battito non viene staccato dalla fascia aggiunta dopo', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => { window.__fakeBle.next = 'trainer-zwift'; });
    await connectTrainer(page);
    await next(page, 'hr'); await page.click('#deviceBar'); await page.click('#addDevice');
    await expect(page.locator('#trainerStatus')).toContainText('Van Rysel');
    await expect(page.locator('#hrStatus')).toContainText('Fake HRM');
    expect(await page.evaluate(() => window.rfDevices.hub.trainer.connected)).toBe(true);
  });

  test('secondo controller: entrambi restano collegati', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await next(page, 'click'); await page.click('#deviceBar'); await page.click('#addDevice');
    await page.evaluate(() => { window.__fakeBle.clickModel = 'play'; window.__fakeBle.next = 'click'; });
    await page.click('#addDevice');
    await expect(cards(page)).toHaveCount(3);
    expect(await page.evaluate(() => window.rfDevices.hub.click.links.length)).toBe(2);
  });

  test('misuratore di potenza + rullo "muto" (solo cadenza): dice che non c\'è nulla da comandare', async ({ page }) => {
    await boot(page);
    await next(page, 'cps-csc'); await page.click('#welcomeConnect');
    await page.click('#deviceBar');
    await expect(page.locator('#srcNote')).toContainText('No trainer is connected');
    await openAdv(page);
    await expect(adv(page).first()).toContainText("can't change resistance");
    await expect(page.locator('#srcPower')).toBeVisible();
  });
});

test.describe('Prova il rullo e stato nel pannello', () => {
  test('la resistenza sale e scende, poi si rimette il valore di prima; disabilitata in uscita', async ({ page }) => {
    test.setTimeout(45_000);
    await page.addInitScript(() => localStorage.setItem('autoPause', '0')); // nessuna partenza automatica: la prova è da fermi
    await boot(page);
    await connectTrainer(page);
    await page.click('#deviceBar');
    await expect(page.locator('[data-test]')).toHaveCount(0); // la prova sta fra le opzioni avanzate
    await openAdv(page);
    await expect(page.locator('[data-test]')).toBeEnabled();
    await expect(adv(page).first()).toContainText('Only when you are not riding');
    const before = await erg(page);
    await page.click('[data-test]');
    await expect(page.locator('.dev-test-note')).toContainText('Testing');
    await expect(page.locator('.dev-test-note')).toContainText('previous setting is back', { timeout: 20_000 });
    const sent = (await erg(page)).slice(before.length);
    const idx = sent.findIndex((w) => w < 180);
    const lowHighLow = sent.slice(idx);
    expect(lowHighLow[0]).toBe(50); expect(lowHighLow).toContain(110);
    expect(lowHighLow.pop(), 'alla fine il bersaglio di prima').toBe(180);
    // a uscita avviata il pulsante non c'è più
    await page.evaluate(() => document.getElementById('startStop').click()); // l'uscita parte con il pannello aperto
    await expect(page.locator('[data-test]')).toBeDisabled();
    await expect(adv(page).first()).toContainText('only available when you are not riding');
  });

  test('la scheda è semplice: nome, batteria, tipo, stato; il resto sta nelle opzioni avanzate', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.click('#deviceBar');
    const c = cards(page).first();
    await expect(c.locator('.dev-name')).toContainText('Van Rysel');
    await expect(c.locator('.dev-bat')).toHaveText('83%');
    await expect(c.locator('.dev-type')).toHaveText('Trainer');
    await expect(c.locator('.dev-state')).toHaveText('Connected');
    await expect(c.locator('button')).toHaveText(['Forget']);
    await expect(c.locator('.dev-life, .dev-why, .pill')).toHaveCount(0);
    // opzioni avanzate: chiuse; segno di vita, protocollo, spiegazione
    await expect(page.locator('#devAdvanced')).not.toHaveJSProperty('open', true);
    await openAdv(page);
    const a = adv(page).first();
    await expect(a.locator('.pill')).toContainText('Trainer');
    await expect(a.locator('.dev-life')).toHaveText('Live data');
    await expect(a.locator('.dev-why')).not.toBeEmpty();
    await page.evaluate(() => { window.__fakeBle.state.trainer.gatt.connected && clearInterval(window.__fakeBle.state.timer); });
    await expect(a.locator('.dev-life')).toContainText('Last data', { timeout: 6000 });
    // chiudendo e riaprendo il pannello, le opzioni avanzate tornano chiuse (non ricorda nulla)
    await page.click('#devicesSheet .close'); await page.evaluate(() => document.getElementById('deviceBar').click()); // la pedalata può aver nascosto la barra: si apre come dal menu Click
    await expect(page.locator('#devAdvanced')).not.toHaveJSProperty('open', true);
  });

  test('carta "Cerco…" (grigia) e "Serve un tocco" (ambra) usano i colori dell\'app, senza contorni, con bersagli di almeno 44 px', async ({ page }) => {
    await page.addInitScript((k) => { localStorage.setItem('devKnown', JSON.stringify(k)); window.__fakeBle.known = [window.__fakeBle.make('trainer')]; window.__fakeBle.failConnect = 1000; }, [{ id: 'fake-trainer', name: 'Van Rysel D100 (finto)', roles: ['trainer'] }, { id: 'fake-gone', name: 'Not permitted', roles: ['hr'] }]);
    await page.goto('/index.html');
    await page.click('#deviceBar');
    await expect(cards(page).nth(1).locator('.dev-state')).toHaveText('Needs a tap');
    const r = await page.evaluate(() => {
      const dot = (i) => { const el = document.querySelectorAll('#deviceList .dev-card')[i].querySelector('.dev-dot'); return getComputedStyle(el).backgroundColor; };
      const tok = (n) => { const d = document.createElement('i'); d.style.background = `var(${n})`; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
      const btns = [...document.querySelectorAll('#deviceList button, #addDevice, #devAdvanced > summary')].map((b) => Math.round(b.getBoundingClientRect().height));
      const card = getComputedStyle(document.querySelector('#deviceList .dev-card'));
      return { search: dot(0), tap: dot(1), warn: tok('--warn'), grey: tok('--t3'), minBtn: Math.min(...btns), border: card.borderTopWidth, style: card.borderTopStyle };
    });
    expect(r.tap).toBe(r.warn);
    expect(r.minBtn).toBeGreaterThanOrEqual(44);
    expect(r.border === '0px' || r.style === 'none').toBe(true);
    await expect(cards(page).first().locator('.dev-state')).toHaveText('Searching…');
  });
});

test.describe('layout e controller', () => {
  test('360×640: avviso, suggerimento e pannello non si sovrappongono né escono dallo schermo', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.addInitScript(() => localStorage.setItem('autoPause', '0')); // prova da fermi: la partenza automatica nasconderebbe avviso e suggerimento
    await withHistory(page); await boot(page);
    await connectTrainer(page);
    await next(page, 'click'); await page.click('#deviceBar'); await page.click('#addDevice'); await page.click('#devicesSheet .close');
    await expect(page.locator('#suggestAdd')).toHaveText('Add heart rate');
    await page.evaluate(() => { window.rfDevices.hub.backoffMs = [60000]; window.__fakeBle.drop('click'); });
    await expect(page.locator('#dropBanner')).toBeVisible();
    await expect(page.locator('#suggest')).toBeHidden(); // un solo avviso alla volta: il dispositivo perso ha la precedenza sul suggerimento
    const boxes = await page.evaluate(() => ['deviceBar', 'dropBanner'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [id, r.top, r.bottom, r.left, r.right]; }));
    for (let i = 1; i < boxes.length; i++) expect(boxes[i][1], `${boxes[i][0]} sotto ${boxes[i - 1][0]}`).toBeGreaterThanOrEqual(boxes[i - 1][2] - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.click('#deviceBar');
    await expect(page.locator('#addDevice')).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('devicesSheet').querySelector('.sheet-body').scrollWidth <= innerWidth)).toBe(true);
  });

  test('tutto si raggiunge con la tastiera: solo bottoni e select veri, con nome accessibile', async ({ page }) => {
    await boot(page);
    await connectTrainer(page);
    await page.evaluate(() => { window.__fakeBle.next = 'cps'; });
    await page.click('#deviceBar');
    await page.click('#addDevice');
    const bad = await page.evaluate(() => [...document.querySelectorAll('#devicesSheet button, #devicesSheet select, #suggest button, #dropBanner button')].filter((e) => e.offsetParent).filter((e) => e.tabIndex < 0 || !(e.textContent.trim() || e.getAttribute('aria-label'))).map((e) => e.outerHTML.slice(0, 80)));
    expect(bad).toEqual([]);
    await page.focus('#addDevice');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.tagName)).toMatch(/BUTTON|SELECT|A|INPUT/);
  });
});

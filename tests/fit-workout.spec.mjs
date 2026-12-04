// Workout export to .fit (Garmin): the watch must get warm-up, recovery and cool-down steps in every language of the app,
// not only in Italian, and Italian must keep getting exactly what it got before.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['it', 'en', 'fr', 'de', 'es'];
const locale = (l) => JSON.parse(readFileSync(join(root, 'locales', `${l}.json`), 'utf8'));
const WARM = 2, COOL = 3, REST = 1, ACTIVE = 0;
// the step names the app writes, by what they are
const KIND = {
  'workouts.step.warm': WARM, 'editor.label.warm': WARM,
  'workouts.step.cool': COOL, 'editor.label.cool': COOL,
  'workouts.step.rest': REST, 'workouts.step.recover': REST, 'editor.label.recovery': REST,
};
// the rule before the fix: Italian only
const before = (label) => { const l = (label || '').toLowerCase(); return l.startsWith('riscald') ? 2 : l.startsWith('defatic') ? 3 : l.startsWith('recuper') ? 1 : 0; };

/** Reads the workout steps of a .fit file: name and intensity, plus the checks that make it a valid file. */
function decodeWorkout(bytes) {
  const T = [0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400];
  const crc = (b, c = 0) => { for (const x of b) { let t = T[c & 0xf]; c = (c >> 4) & 0xfff; c = c ^ t ^ T[x & 0xf]; t = T[c & 0xf]; c = (c >> 4) & 0xfff; c = c ^ t ^ T[(x >> 4) & 0xf]; } return c; };
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); const hl = bytes[0]; const size = dv.getUint32(4, true);
  const out = { ok: crc(bytes.subarray(0, 12)) === dv.getUint16(12, true) && crc(bytes.subarray(0, bytes.length - 2)) === dv.getUint16(bytes.length - 2, true) && bytes.length === hl + size + 2, steps: [], declared: null };
  const defs = {}; let p = hl;
  while (p < hl + size) {
    const h = bytes[p++];
    if (h & 0x40) { p += 2; const global = dv.getUint16(p, true); p += 2; const n = bytes[p++]; const f = []; for (let i = 0; i < n; i++) { f.push([bytes[p], bytes[p + 1]]); p += 3; } defs[h & 0xf] = { global, f }; continue; }
    const d = defs[h & 0xf]; const v = {};
    for (const [num, len] of d.f) { v[num] = len > 4 ? new TextDecoder().decode(bytes.subarray(p, p + len)).replace(/\0+$/, '') : len === 4 ? dv.getUint32(p, true) : len === 2 ? dv.getUint16(p, true) : bytes[p]; p += len; }
    if (d.global === 26) out.declared = v[6];
    if (d.global === 27) out.steps.push({ name: v[0], intensity: v[7], ms: v[2], low: v[5], high: v[6] });
  }
  out.ok = out.ok && p === hl + size;
  return out;
}

test('step names: warm-up, cool-down and recovery are recognised in all five languages, and nothing else is', async () => {
  const { stepIntensity } = await import(join(root, 'js/fit.js'));
  for (const lang of LANGS) {
    const loc = locale(lang);
    const names = Object.keys(loc).filter((k) => /^(workouts\.step\.|editor\.label\.|zwo\.(free|maxEffort)$)/.test(k));
    expect(names.length, lang).toBeGreaterThan(20);
    for (const key of Object.keys(KIND)) expect(names, `${lang}: ${key}`).toContain(key);
    for (const key of names) {
      const label = loc[key].replace('{i}', '3').replace('{n}', '5').replace('{rpm}', '100');
      expect(stepIntensity(label), `${lang}: ${key} = "${label}"`).toBe(KIND[key] ?? ACTIVE);
      expect(stepIntensity(label.toUpperCase()), `${lang}: ${key} in capitals`).toBe(KIND[key] ?? ACTIVE);
    }
  }
  // Italian: the same answer as before the fix, for every name the app writes
  const it = locale('it');
  for (const [key, label] of Object.entries(it)) if (/^(workouts\.step\.|editor\.label\.|zwo\.)/.test(key)) expect(stepIntensity(label), `it: ${key}`).toBe(before(label));
  for (const label of ['', null, undefined, 'Z2', '4x4', 'Sweet spot']) expect(stepIntensity(label), String(label)).toBe(ACTIVE);
});

test('every built-in workout exports to .fit with the same step types in every language as in Italian', async ({ page }) => {
  await page.goto('/index.html');
  const byLang = await page.evaluate(async (langs) => {
    const i18n = await import('./js/i18n.js'); const { workouts } = await import('./js/workouts.js'); const { encodeWorkoutFit } = await import('./js/fit.js');
    const out = {};
    for (const l of langs) {
      await i18n.setLang(l);
      out[l] = workouts().filter((w) => !w.test).map((w) => ({ id: w.id, labels: w.steps.map((x) => x.label), secs: w.steps.map((x) => x.d), bytes: [...encodeWorkoutFit(w.name, w.steps, 200)] }));
    }
    return out;
  }, LANGS);
  const decoded = Object.fromEntries(LANGS.map((l) => [l, byLang[l].map((w) => ({ ...w, fit: decodeWorkout(Uint8Array.from(w.bytes)) }))]));
  const ref = decoded.it; expect(ref.length).toBeGreaterThan(20);
  for (const w of ref) {
    expect(w.fit.ok, `it ${w.id}: valid file`).toBe(true);
    expect(w.fit.steps.length, `it ${w.id}`).toBe(w.labels.length); expect(w.fit.declared, `it ${w.id}`).toBe(w.labels.length);
    expect(w.fit.steps.map((s) => s.intensity), `it ${w.id}: unchanged for Italian`).toEqual(w.labels.map(before));
    expect(w.fit.steps.map((s) => s.ms), `it ${w.id}`).toEqual(w.secs.map((d) => d * 1000));
  }
  const all = ref.flatMap((w) => w.fit.steps.map((s) => s.intensity));
  for (const code of [WARM, COOL, REST, ACTIVE]) expect(all, `the library has steps of type ${code}`).toContain(code);
  for (const lang of LANGS.filter((l) => l !== 'it')) {
    expect(decoded[lang].map((w) => w.id), lang).toEqual(ref.map((w) => w.id));
    decoded[lang].forEach((w, i) => {
      expect(w.fit.ok, `${lang} ${w.id}: valid file`).toBe(true);
      expect(w.fit.steps.map((s) => s.intensity), `${lang} ${w.id}: ${w.labels.join(' | ')}`).toEqual(ref[i].fit.steps.map((s) => s.intensity));
      // everything but the names is the same file: durations and power targets do not depend on the language
      expect(w.fit.steps.map((s) => [s.ms, s.low, s.high]), `${lang} ${w.id}`).toEqual(ref[i].fit.steps.map((s) => [s.ms, s.low, s.high]));
    });
  }
});

test('the texts that name a button or a number say what the app does', async () => {
  // the sample climb measured with the app's own route code (in a plain node process: route.js loads the app's i18n module)
  const code = `const { SAMPLES, at } = await import(${JSON.stringify(pathToFileURL(join(root, 'js/route.js')).href)}); const c = SAMPLES.find((s) => s.id === 'colle').make();
    let steepest = 0; for (let d = 0; d < c.total; d += 10) steepest = Math.max(steepest, at(c, d).grade);
    console.log(JSON.stringify({ km: (c.total / 1000).toFixed(1), avg: (((c.pts[c.pts.length - 1].e - c.pts[0].e) / c.total) * 100).toFixed(1), steepest }));`;
  const { km, avg, steepest } = JSON.parse(execFileSync('node', ['--input-type=module', '--no-warnings', '-e', code], { stdio: ['ignore', 'pipe', 'pipe'] }).toString());
  const src = readFileSync(join(root, 'js/app.js'), 'utf8');
  // the ramp test ends from the workout's own button; the ride's "End" only pauses and opens the summary
  expect(src).toMatch(/\$\('wkStop'\)\.addEventListener\('click', async \(\) => \{ if \(workout\?\.w\.test\) finishWorkout\(true\);/);
  expect(readFileSync(join(root, 'index.html'), 'utf8')).toMatch(/<button id="wkStop"[^>]*data-i18n="workout\.end"/);
  // a game with no workout under it puts the trainer in ERG, so in the video + / − do not shift gear
  expect(src).toMatch(/if \(!workout\) \{\s*modeBeforeGame = state\.mode; ergBeforeGame = state\.erg;[^\n]*\n\s*if \(state\.mode !== 'erg'\) setMode\('erg'\);/);
  for (const lang of LANGS) {
    const loc = locale(lang); const dec = (x) => (lang === 'en' ? x : x.replace('.', ','));
    expect(loc['workouts.ramp.desc'], `${lang}: ramp test names its button`).toContain(loc['workout.end']);
    expect(loc['routes.colle.desc'], `${lang}: length of the sample climb`).toContain(`${dec(km)} km`);
    expect(loc['routes.colle.desc'].replace(/\s/g, ''), `${lang}: average gradient`).toContain(`${dec(avg)}%`);
    expect(loc['routes.colle.desc'].replace(/\s/g, ''), `${lang}: steepest stretch`).toContain(`${Math.floor(steepest)}%`);
    for (const key of ['games.video.desc', 'games.video.help']) expect(loc[key], `${lang}: ${key}`).not.toMatch(/\+ \/ −|\+\/−/);
    expect(loc['games.video.help'], lang).toContain('ERG');
  }
});

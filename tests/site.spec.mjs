// Showcase site: builds site/ into a temp folder and checks every page (no browser needed, except for the comparison table on a phone
// at the end): one h1, titles and descriptions, canonical and hreflang, images with size and alt, every internal link / image / anchor
// resolves, sitemap and robots, contrast.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, statSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { join, resolve, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'site/config.json'), 'utf8'));
const SITE = cfg.siteUrl.replace(/\/$/, '');
let dist; const pages = {}; // url path -> html
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

test.beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), 'spindro-site-'));
  execFileSync('node', [join(root, 'site/build.mjs'), '--out', dist], { stdio: 'pipe' });
  for (const f of walk(dist).filter((x) => x.endsWith('.html'))) {
    const rel = '/' + f.slice(dist.length + 1).replace(/index\.html$/, '');
    pages[rel] = readFileSync(f, 'utf8');
  }
});
test.afterAll(() => { if (dist) rmSync(dist, { recursive: true, force: true }); });

// `tag` is the attribute part of a tag (what follows its name): every attribute counts, the first one included
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? '']));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'g'))].map((m) => attrs(m[1]));
const exists = (p) => { const f = join(dist, decodeURIComponent(p)); return existsSync(f) && (statSync(f).isFile() || existsSync(join(f, 'index.html'))); };

test('every page has one h1, a title, a description and a correct canonical', () => {
  const seen = new Map();
  for (const [url, html] of Object.entries(pages)) {
    expect([...html.matchAll(/<h1\b/g)].length, `${url}: h1 count`).toBe(1);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]; expect(title, `${url}: title`).toBeTruthy();
    const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1]; expect(desc, `${url}: description`).toBeTruthy();
    if (url !== '/404.html') expect(desc.length, `${url}: description length`).toBeGreaterThan(60); expect(desc.length, `${url}: description length`).toBeLessThan(260);
    expect(html).toMatch(/<html lang="(en|it)"/);
    if (url === '/404.html') continue;
    expect(html, url).toContain(`<link rel="canonical" href="${SITE}${url}">`);
    expect([...html.matchAll(/<link rel="canonical"/g)].length, `${url}: one canonical`).toBe(1); expect(SITE, 'canonical URLs are absolute and HTTPS').toMatch(/^https:\/\/[^/]+$/);
    expect(seen.has(title), `${url}: duplicate title with ${seen.get(title)}`).toBe(false); seen.set(title, url);
  }
  expect(Object.keys(pages)).toEqual(expect.arrayContaining(['/', '/it/', '/blog/', '/it/blog/', '/developers/', '/it/developers/', '/compatibility/', '/compare/', '/it/compare/', '/404.html']));
});

test('hreflang alternates exist and point back', () => {
  for (const [url, html] of Object.entries(pages)) {
    if (/noindex/.test(html)) continue;
    // every indexable page names itself, and x-default is the English version
    const alts = Object.fromEntries(tags(html, 'link').filter((l) => l.rel === 'alternate' && l.hreflang).map((l) => [l.hreflang, l.href]));
    expect(Object.values(alts), `${url}: lists itself`).toContain(SITE + url);
    expect(alts['x-default'], `${url}: x-default is the English page`).toBe(alts.en);
    for (const a of tags(html, 'link').filter((l) => l.rel === 'alternate' && l.hreflang)) {
      expect(a.href.startsWith(SITE), `${url}: ${a.href}`).toBe(true);
      const path = a.href.slice(SITE.length); expect(pages[path], `${url}: hreflang target ${path}`).toBeTruthy();
      if (a.hreflang !== 'x-default') expect(pages[path], `${path} must link back to ${url}`).toContain(`href="${SITE}${url}"`);
    }
  }
});

test('internal links, images, scripts and anchors all resolve', () => {
  const bad = [];
  for (const [url, html] of Object.entries(pages)) {
    const refs = [...tags(html, 'a').map((a) => a.href), ...tags(html, 'img').map((a) => a.src), ...tags(html, 'link').map((a) => a.href), ...tags(html, 'script').map((a) => a.src)].filter(Boolean);
    for (let ref of refs) {
      if (/^(mailto:|tel:|data:|javascript:)/.test(ref)) continue;
      if (ref.startsWith(SITE + '/') || ref === SITE) ref = ref.slice(SITE.length) || '/';
      if (/^https?:|^\/\//.test(ref)) continue; // external: not fetched here
      const [pathPart, hash] = ref.split('#'); const base = pathPart.split('?')[0] || url;
      const target = base.startsWith('/') ? base : resolve(url, base);
      if (target === '/app/' || target.startsWith('/app/') || target === '/beta/') continue; // the app is deployed next to the site
      if (!exists(target)) bad.push(`${url} -> ${ref}`);
      else if (hash && pages[target] && !new RegExp(`id="${decodeURIComponent(hash)}"`).test(pages[target])) bad.push(`${url} -> ${ref} (no such anchor)`);
    }
  }
  expect(bad).toEqual([]);
});

test('images have size and alt; below-the-fold images are lazy', () => {
  for (const [url, html] of Object.entries(pages)) {
    const imgs = tags(html, 'img');
    imgs.forEach((i, n) => {
      expect(i.width && i.height, `${url}: ${i.src} needs width and height`).toBeTruthy();
      expect(i.alt, `${url}: ${i.src} needs alt`).toBeTruthy();
      if (n > 0) expect(i.loading, `${url}: ${i.src} should be lazy`).toBe('lazy');
    });
  }
});

test('sitemap, robots, feeds', () => {
  const sm = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const l of locs) expect(pages[l.slice(SITE.length)], `sitemap ${l}`).toBeTruthy();
  for (const p of ['/', '/it/', '/blog/', '/it/blog/', '/developers/', '/it/developers/', '/compatibility/', '/compare/', '/it/compare/', '/blog/why-we-built-spindro/', '/it/blog/games-that-are-workouts/']) expect(locs, p).toContain(SITE + p);
  expect(locs.some((l) => l.includes('/404'))).toBe(false);
  // each entry lists its language versions and x-default (the English one), like the <link> tags of the page
  for (const [, loc, rest] of sm.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)) {
    const alt = Object.fromEntries([...rest.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
    expect(Object.values(alt), loc).toContain(loc);
    if (alt.en) expect(alt['x-default'], `${loc}: x-default`).toBe(alt.en);
    for (const [l, href] of Object.entries(alt)) expect(pages[loc.slice(SITE.length)], `${loc}: ${l}`).toContain(`<link rel="alternate" hreflang="${l}" href="${href}">`);
  }
  const robots = readFileSync(join(dist, 'robots.txt'), 'utf8');
  expect(robots).toContain('Disallow: /beta/'); expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  for (const f of ['/blog/feed.xml', '/it/blog/feed.xml']) {
    const x = readFileSync(join(dist, f), 'utf8'); expect(x).toContain('<rss'); expect((x.match(/<item>/g) || []).length).toBeGreaterThanOrEqual(3);
  }
  const post = pages['/blog/why-we-built-spindro/'];
  expect(post).toContain('"@type":"Article"'); expect(post).toContain('application/rss+xml');
});

test('no account-deletion page while accounts are switched off', () => {
  const cfgJs = readFileSync(join(root, 'js/config.js'), 'utf8');
  if (!/export const FIREBASE_CONFIG\s*=\s*null/.test(cfgJs)) return;
  expect(Object.keys(pages).filter((u) => u.includes('account-deletion'))).toEqual([]);
  expect(readFileSync(join(dist, 'sitemap.xml'), 'utf8')).not.toContain('account-deletion');
  expect(pages['/']).not.toContain('account-deletion');
});

// Articoli del blog: 700-1000 parole; guide (kind: guide, pensate per le ricerche): 500-900.
const posts = () => readdirSync(join(root, 'site/blog')).filter((x) => x.endsWith('.md')).map((f) => {
  const raw = readFileSync(join(root, 'site/blog', f), 'utf8'); const [, head, body] = raw.split(/^---$/m);
  const meta = Object.fromEntries(head.trim().split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  const [, slug, lang] = f.match(/^(.*)\.(en|it)\.md$/);
  return { f, slug, lang, meta, body, words: body.replace(/!\[[^\]]*\]\(shot:[^)]*\)/g, '').split(/\s+/).filter(Boolean).length };
});
test('blog articles are 700 to 1000 words, guides 500 to 900', () => {
  for (const p of posts()) {
    const [lo, hi] = p.meta.kind === 'guide' ? [500, 900] : [700, 1000];
    expect(p.words, p.f).toBeGreaterThanOrEqual(lo); expect(p.words, p.f).toBeLessThanOrEqual(hi);
  }
});

test('text colours have at least 4.5:1 contrast', () => {
  const css = readFileSync(join(root, 'site/assets/style.css'), 'utf8');
  const tok = Object.fromEntries([...css.matchAll(/--(paper-2|paper|ink|lime|mute): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const pairs = [[tok.ink, tok.paper], [tok.ink, tok['paper-2']], [tok.mute, tok.paper], [tok.mute, tok['paper-2']], [tok.ink, tok.lime], [tok.lime, tok.ink], [tok.paper, tok.ink], ['#a9a79b', tok.ink], ['#cfcdc1', tok.ink], ['#8f8d82', tok.ink], ['#2c2b27', tok['paper-2']]];
  for (const [fg, bg] of pairs) expect(ratio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
});

// ---------- SEO: dati strutturati, sitemap, feed, guide ----------
const GUIDES = ['free-smart-trainer-app-no-subscription', 'van-rysel-d100-without-zwift', 'zwift-click-without-zwift', 'free-erg-workouts-in-the-browser', 'which-smart-trainers-work-with-spindro'];
const ldBlocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const ldOf = (html, type) => ldBlocks(html).map((b) => JSON.parse(b)).find((o) => o['@type'] === type);
const ldAll = (html, type) => ldBlocks(html).map((b) => JSON.parse(b)).filter((o) => o['@type'] === type);
// what a reader sees of a piece of HTML: no tags, entities back to characters, single spaces
const visibleText = (h) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const facts = JSON.parse(readFileSync(join(root, 'site/data/facts.json'), 'utf8'));

test('structured data is valid JSON on every page; applications are free with operating systems and category', () => {
  for (const [url, html] of Object.entries(pages)) {
    for (const b of ldBlocks(html)) { let o; expect(() => { o = JSON.parse(b); }, `${url}: JSON-LD`).not.toThrow(); expect(o['@context'], url).toBe('https://schema.org'); expect(o['@type'], url).toBeTruthy(); }
  }
  for (const url of ['/', '/it/', '/compatibility/', '/it/compatibility/', '/compare/', '/it/compare/', ...GUIDES.flatMap((g) => [`/blog/${g}/`, `/it/blog/${g}/`])]) {
    const app = ldOf(pages[url], 'SoftwareApplication'); expect(app, `${url}: SoftwareApplication`).toBeTruthy();
    expect(app.offers.price, url).toBe('0'); expect(app.isAccessibleForFree, url).toBe(true);
    expect(app.operatingSystem, url).toMatch(/Android/); expect(app.operatingSystem, url).toMatch(/Web/); expect(app.applicationCategory, url).toBeTruthy();
  }
  // The brand name is shared with other products: the application says exactly which one it is (name, category, licence, repository, publisher).
  const licence = readFileSync(join(root, 'LICENSE'), 'utf8');
  expect(licence, 'LICENSE is the GNU AGPL version 3').toMatch(/^\s*GNU AFFERO GENERAL PUBLIC LICENSE\s+Version 3,/);
  for (const [url, html] of Object.entries(pages)) for (const app of ldAll(html, 'SoftwareApplication')) {
    expect(app.name, url).toBe('Spindro'); expect(app['@id'], url).toBe(`${SITE}/#app`); expect(app.url, url).toBe(`${SITE}/`);
    expect(app.applicationCategory, url).toBe('SportsApplication');
    expect(app.license, url).toBe('https://www.gnu.org/licenses/agpl-3.0.html'); expect(app.sameAs, url).toEqual([cfg.github]);
    expect(app.offers, url).toEqual({ '@type': 'Offer', price: '0', priceCurrency: 'EUR' });
    expect(app.publisher.name, url).toBe('Spindro'); expect(app.publisher['@type'], url).toBe('Organization');
    expect(app.disambiguatingDescription, url).toContain('spindro.fit');
    expect(app.inLanguage, url).toEqual(readdirSync(join(root, 'locales')).map((f) => f.replace('.json', '')).sort());
    expect(app.featureList.length, `${url}: featureList`).toBeGreaterThanOrEqual(10);
    for (const f of app.featureList) expect(f, `${url}: placeholder left in "${f}"`).not.toMatch(/[{}]/);
  }
  // the feature list is the one written in the texts of that language, with the numbers of facts.json
  for (const [lang, url] of [['en', '/'], ['it', '/it/']]) {
    const t = JSON.parse(readFileSync(join(root, `site/i18n/${lang}.json`), 'utf8'));
    expect(ldOf(pages[url], 'SoftwareApplication').featureList, url).toEqual(t.app.features.map((f) => f.replace(/\{(\w+)\}/g, (m, k) => facts[k])));
    expect(ldOf(pages[url], 'Organization').disambiguatingDescription, url).toBe(t.app.disambiguation);
  }
  expect(JSON.parse(readFileSync(join(root, 'site/i18n/en.json'), 'utf8')).app.features.length).toBe(JSON.parse(readFileSync(join(root, 'site/i18n/it.json'), 'utf8')).app.features.length);
  // nobody's name: authors and publishers are the project, never a person
  for (const [url, html] of Object.entries(pages)) for (const b of ldBlocks(html)) { expect(b, `${url}: a person in the structured data`).not.toMatch(/"@type":"Person"|"founder"|"givenName"|"familyName"/); }
  for (const p of posts()) {
    const url = `${p.lang === 'en' ? '' : '/it'}/blog/${p.slug}/`; const art = ldOf(pages[url], 'Article');
    expect(art.author, url).toEqual({ '@type': 'Organization', name: 'Spindro', url: SITE }); expect(art.publisher.name, url).toBe('Spindro');
    expect(art, `${url}: Article`).toBeTruthy(); expect(art.datePublished, url).toBe(p.meta.date); expect(art.headline, url).toBe(p.meta.title); expect(art.inLanguage, url).toBe(p.lang);
    expect(pages[url], url).toContain('<meta property="og:type" content="article">');
  }
});

test('FAQ structured data only where the page has a real FAQ, and it matches the visible questions', () => {
  for (const [url, html] of Object.entries(pages)) {
    const faq = ldOf(html, 'FAQPage');
    const visible = [...html.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1]).concat(/<h2 id="(questions|domande)">/.test(html) ? [...html.matchAll(/<h3 id="[^"]*">([^<]+)<\/h3>/g)].map((m) => m[1]) : []);
    if (!faq) { expect(/<h2 id="(questions|domande)">/.test(html) || /<details>/.test(html), `${url}: has a FAQ but no FAQPage data`).toBe(false); continue; }
    expect(visible.length, `${url}: FAQPage without a visible FAQ`).toBeGreaterThan(0);
    const names = faq.mainEntity.map((q) => q.name);
    for (const q of names) expect(visible.map((v) => v.replace(/&amp;|&quot;|&#39;/g, '')), `${url}: ${q}`).toContain(q.replace(/&amp;|&quot;|&#39;/g, ''));
    for (const q of faq.mainEntity) expect(q.acceptedAnswer.text.length, `${url}: ${q.name}`).toBeGreaterThan(20);
    // the answers too are word for word what the page shows: <details><summary>question</summary>answer</details>, or <h3>question</h3> + what follows it
    const shown = new Map([...html.matchAll(/<details><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => [visibleText(m[1]), visibleText(m[2])]));
    const section = html.match(/<h2 id="(?:questions|domande)">[\s\S]*?(?=<h2|<aside|<\/article>)/);
    if (section) for (const m of section[0].matchAll(/<h3 id="[^"]*">([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3|$)/g)) shown.set(visibleText(m[1]), visibleText(m[2]));
    expect(faq.mainEntity.length, `${url}: as many questions in the data as on the page`).toBe(shown.size);
    for (const q of faq.mainEntity) expect(q.acceptedAnswer.text, `${url}: answer to "${q.name}"`).toBe(shown.get(q.name));
  }
  for (const url of ['/', '/it/']) expect(ldOf(pages[url], 'FAQPage').mainEntity.length, url).toBeGreaterThanOrEqual(5);
  for (const g of GUIDES) for (const u of [`/blog/${g}/`, `/it/blog/${g}/`]) expect(ldOf(pages[u], 'FAQPage'), u).toBeTruthy();
});

test('HowTo structured data comes from the numbered steps on the page, and only where there are some', () => {
  let count = 0;
  for (const [url, html] of Object.entries(pages)) {
    const shown = [...html.matchAll(/<h2 id="([^"]+)">((?:(?!<\/h2>)[\s\S])*)<\/h2>\s*<ol>([\s\S]*?)<\/ol>/g)].map(([, id, name, items]) => ({ id, name: visibleText(name), steps: [...items.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => visibleText(m[1])) }));
    const data = ldAll(html, 'HowTo');
    if (!url.includes('/blog/')) { expect(data, `${url}: HowTo outside the guides`).toEqual([]); continue; }
    expect(data.length, `${url}: one HowTo per numbered section`).toBe(shown.length);
    const h1 = visibleText(html.match(/<h1>([\s\S]*?)<\/h1>/)[1]);
    data.forEach((d, i) => {
      count++;
      expect(d.name, url).toBe(`${h1} – ${shown[i].name}`); expect(d.url, url).toBe(`${SITE}${url}#${shown[i].id}`);
      expect(d.inLanguage, url).toBe(url.startsWith('/it/') ? 'it' : 'en');
      expect(d.step.map((x) => x.text), `${url}: steps`).toEqual(shown[i].steps);
      expect(d.step.map((x) => x.position), url).toEqual(shown[i].steps.map((_, n) => n + 1));
      for (const x of d.step) { expect(x['@type']).toBe('HowToStep'); expect(x.text, url).not.toMatch(/[<>*`\]\[]|\]\(/); }
    });
  }
  // the two onboarding sections and "which protocol does my trainer use", in both languages
  for (const [url, id] of [['/blog/van-rysel-d100-without-zwift/', 'connect-it-in-four-steps'], ['/it/blog/van-rysel-d100-without-zwift/', 'collegalo-in-quattro-passi'], ['/blog/free-erg-workouts-in-the-browser/', 'start-in-a-minute'], ['/it/blog/free-erg-workouts-in-the-browser/', 'parti-in-un-minuto'],
    ['/blog/which-smart-trainers-work-with-spindro/', 'how-to-find-out-which-protocol-your-trainer-uses'], ['/it/blog/which-smart-trainers-work-with-spindro/', 'come-scoprire-quale-protocollo-usa-il-tuo-rullo']]) {
    const d = ldOf(pages[url], 'HowTo'); expect(d, `${url}: HowTo`).toBeTruthy(); expect(d.url, url).toBe(`${SITE}${url}#${id}`); expect(d.step.length, url).toBe(4);
  }
  expect(count).toBe(6 + 2 * P2_GUIDES.reduce((n, g) => n + g.howTo.length, 0)); // the six above, and the numbered sections of the practical guides (end of this file) in both languages
});

// The numbers the site quotes about the app live in site/data/facts.json; here they are counted again from the app's own code.
test('the numbers quoted about the app match the code', () => {
  const mod = (f) => JSON.stringify(pathToFileURL(join(root, 'js', f)).href);
  const code = `const w = await import(${mod('workouts.js')}); const p = await import(${mod('plans.js')}); const g = await import(${mod('gears.js')}); const r = await import(${mod('games/registry.js')}); const i = await import(${mod('i18n.js')});
    const lib = w.workouts(); const mins = lib.filter((x) => !x.test).map((x) => w.duration(x) / 60);
    console.log(JSON.stringify({ workouts: lib.length, rampTests: lib.filter((x) => x.test).length, shortest: Math.min(...mins), longest: Math.max(...mins), plans: p.PLANS.length, weeks: p.PLANS.map((x) => x.weeks.length),
      games: r.GAMES.filter((x) => !x.dev && x.id !== 'video').length, video: r.GAMES.some((x) => x.id === 'video' && !x.dev), gears: g.GEARS.length, appLanguages: Object.keys(i.LANGS).sort() }));`;
  const real = JSON.parse(execFileSync('node', ['--input-type=module', '--no-warnings', '-e', code], { stdio: ['ignore', 'pipe', 'pipe'] }).toString());
  expect(facts.workouts, 'workouts in js/workouts.js (the ramp test is one of them)').toBe(real.workouts); expect(real.rampTests).toBe(1);
  expect(facts.plans, 'plans in js/plans.js').toBe(real.plans);
  expect(facts.games, 'games in js/games/registry.js, without the video ride and the developer templates').toBe(real.games); expect(real.video).toBe(true);
  expect(facts.gears, 'virtual gears in js/gears.js').toBe(real.gears);
  expect(facts.appLanguages, 'languages in js/i18n.js').toBe(real.appLanguages.length);
  expect(real.appLanguages, 'one locale file per language').toEqual(readdirSync(join(root, 'locales')).map((f) => f.replace('.json', '')).sort());
  expect(real.appLanguages).toEqual(['de', 'en', 'es', 'fr', 'it']); // the feature list names these five
  // the home page writes the same numbers in words and digits: "34, from 24 to 90 minutes", "4, three to eight weeks"
  const home = JSON.parse(readFileSync(join(root, 'site/i18n/en.json'), 'utf8')).home;
  expect(home.stages[1].rows[0][1]).toBe(`${real.workouts}, from ${Math.round(real.shortest)} to ${Math.round(real.longest)} minutes`);
  expect(home.stages[1].rows[1][1]).toMatch(new RegExp(`^${real.plans},`)); expect([Math.min(...real.weeks), Math.max(...real.weeks)]).toEqual([3, 8]);
  // Android: minSdkVersion in android/variables.gradle; the texts say "Android 6.0", which is API level 23
  expect(facts.androidMinSdk, 'minSdkVersion').toBe(Number(readFileSync(join(root, 'android/variables.gradle'), 'utf8').match(/minSdkVersion\s*=\s*(\d+)/)[1]));
  expect(facts.androidMinSdk, 'the texts name Android 6.0: change them together with the API level').toBe(23);
  for (const l of cfg.langs) expect(JSON.parse(readFileSync(join(root, `site/i18n/${l}.json`), 'utf8')).app.hardware, l).toMatch(/Android 6\.0 .*\{androidMinSdk\}/);
  // "about N MB": what the service worker stores at the first visit (ASSETS in sw.js) and the 3D models fetched on first use (assets/3d)
  const assets = [...readFileSync(join(root, 'sw.js'), 'utf8').match(/const ASSETS = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => (m[1] === './' ? 'index.html' : m[1]));
  const mb = (files) => files.reduce((n, f) => n + statSync(f).size, 0) / 1e6;
  const about = (real, said, what) => { expect(real, `${what}: ${real.toFixed(2)} MB is no longer "about ${said} MB": update site/data/facts.json`).toBeGreaterThan(said * 0.7); expect(real, `${what}: ${real.toFixed(2)} MB is no longer "about ${said} MB": update site/data/facts.json`).toBeLessThan(said * 1.3); };
  about(mb(assets.map((f) => join(root, f))), facts.precacheMB, 'precache'); about(mb(walk(join(root, 'assets/3d'))), facts.modelsMB, '3D models');
  expect(assets.some((f) => f.startsWith('assets/3d/')), 'the 3D models are not in the precache').toBe(false);
  for (const k of Object.keys(facts).filter((x) => x !== '_doc')) expect(typeof facts[k], k).toBe('number');
});

test('every article is in the sitemap (with lastmod) and in the RSS feed of its language', () => {
  const sm = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const entries = new Map([...sm.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map((m) => [m[1], m[2]]));
  for (const p of posts()) {
    const loc = `${SITE}${p.lang === 'en' ? '' : '/it'}/blog/${p.slug}/`;
    expect(entries.has(loc), `sitemap: ${loc}`).toBe(true);
    expect(entries.get(loc), `lastmod: ${loc}`).toContain(`<lastmod>${p.meta.updated || p.meta.date}</lastmod>`);
    const feed = readFileSync(join(dist, p.lang === 'en' ? '' : 'it', 'blog/feed.xml'), 'utf8');
    expect(feed, `feed: ${loc}`).toContain(`<link>${loc}</link>`);
  }
  for (const loc of [`${SITE}/blog/`, `${SITE}/it/blog/`]) expect(entries.get(loc), `lastmod ${loc}`).toMatch(/<lastmod>\d{4}-\d\d-\d\d<\/lastmod>/);
  for (const g of GUIDES) for (const loc of [`${SITE}/blog/${g}/`, `${SITE}/it/blog/${g}/`]) expect(entries.has(loc), loc).toBe(true);
});

test('guides: both languages, internal links to other guides, home and compatibility, a way to open the app and download for Android', () => {
  for (const g of GUIDES) for (const lang of ['en', 'it']) {
    const url = `${lang === 'en' ? '' : '/it'}/blog/${g}/`; const html = pages[url]; expect(html, url).toBeTruthy();
    const main = html.slice(html.indexOf('<article'), html.indexOf('</article>'));
    const hrefs = tags(main, 'a').map((a) => a.href).filter(Boolean);
    expect(hrefs.some((h) => h.startsWith(`${lang === 'en' ? '' : '/it'}/blog/`) && !h.includes(g)), `${url}: link to another article`).toBe(true);
    expect(hrefs, url).toContain('/app/'); expect(hrefs.some((h) => h.endsWith('.apk')), `${url}: Android download`).toBe(true);
    expect(hrefs.some((h) => h.endsWith('/compatibility/')), `${url}: compatibility link`).toBe(true);
    expect(main, url).toMatch(/<figure class="post-shot">/);
    expect([...html.matchAll(/<link rel="alternate" hreflang="(en|it|x-default)"/g)].length, url).toBe(3);
  }
  for (const url of ['/', '/it/', '/compatibility/', '/it/compatibility/', '/blog/', '/it/blog/']) for (const g of GUIDES) expect(pages[url], `${url} links ${g}`).toContain(`/blog/${g}/"`);
});

// A field of compatibility.json is a plain string (a product or protocol name, the same everywhere) or { en, it } (a description).
const nameOf = (r, lang, field = 'name') => (typeof r[field] === 'string' ? r[field] : r[field][lang] ?? r[field].en);
const escHtml = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

test('compatibility: descriptions are translated, product names stay as they are, every row is on the page', () => {
  const data = JSON.parse(readFileSync(join(root, 'site/data/compatibility.json'), 'utf8'));
  const rows = [...data.trainers, ...data.controllers, ...data.watches];
  const localized = [];
  for (const r of rows) for (const field of ['name', 'protocol']) {
    if (typeof r[field] === 'string') continue;
    for (const l of cfg.langs) expect(r[field][l], `${JSON.stringify(r[field])}: missing ${l}`).toBeTruthy();
    expect(r[field].it, 'the Italian text is a translation, not a copy').not.toBe(r[field].en);
    localized.push(r[field]);
  }
  // the strings the owner found in English on /it/compatibility/ are among them
  for (const en of ['Other FTMS trainers (Magene, Thinkrider, JetBlack…)', 'Trainers with a power meter or speed/cadence sensor', 'KICKR (recent firmware)', 'KICKR, SNAP, CORE (older firmware)']) expect(localized.map((v) => v.en)).toContain(en);
  for (const [lang, url] of [['en', '/compatibility/'], ['it', '/it/compatibility/']]) {
    const html = pages[url];
    for (const r of rows) {
      expect(html, `${url}: ${nameOf(r, lang)}`).toContain(`<strong>${escHtml(nameOf(r, lang))}</strong>`);
      expect(html, `${url}: ${nameOf(r, lang, 'protocol')}`).toContain(`>${escHtml(nameOf(r, lang, 'protocol'))}</td>`);
    }
    const other = lang === 'en' ? 'it' : 'en';
    for (const v of localized) expect(html, `${url} must not show the ${other} text "${v[other]}"`).not.toContain(escHtml(v[other]));
  }
  for (const w of ['recent firmware', 'older firmware', 'Other FTMS', 'Trainers with']) expect(pages['/it/compatibility/'], w).not.toContain(w);
  expect(pages['/it/'], 'main navigation label').toContain('<nav class="nav" aria-label="Principale">');
});

// /compatibility/ is the only page that lists devices and says how sure we are of each.
test('compatibility: exactly the trainers verified on real hardware carry the "verified" badge', () => {
  const data = JSON.parse(readFileSync(join(root, 'site/data/compatibility.json'), 'utf8'));
  const verified = data.trainers.filter((r) => r.status === 'verified');
  expect(verified.map((r) => r.name)).toEqual(['Van Rysel D100', 'KICKR CORE']);
  for (const [lang, url] of [['en', '/compatibility/'], ['it', '/it/compatibility/']]) {
    const t = JSON.parse(readFileSync(join(root, `site/i18n/${lang}.json`), 'utf8'));
    // the first table is the trainers': one row per trainer of the data file, each with the badge of its own status
    const rows = [...pages[url].match(/<table class="ctable">[\s\S]*?<\/table>/)[0].matchAll(/<tr><td[^>]*><strong>([^<]*)<\/strong>[\s\S]*?<span class="badge (\w+)">([^<]*)<\/span>/g)].map((m) => ({ name: m[1], status: m[2], label: m[3] }));
    expect(rows.map((r) => [r.name, r.status]), url).toEqual(data.trainers.map((r) => [escHtml(nameOf(r, lang)), r.status]));
    expect(rows.filter((r) => r.status === 'verified').map((r) => r.name), url).toEqual(['Van Rysel D100', 'KICKR CORE']);
    // the label is the one of the status, followed by the number of user reports when the data has one
    rows.forEach((r, i) => expect(r.label, `${url}: ${r.name}`).toBe(`${t.compat.status[r.status]}${data.trainers[i].reports ? ` (${data.trainers[i].reports})` : ''}`));
    for (const r of [...data.trainers, ...data.controllers, ...data.watches]) if (r.reports != null) { expect(r.status, `${nameOf(r, 'en')}: a number of reports goes with "reported"`).toBe('reported'); expect(Number.isInteger(r.reports) && r.reports > 0, nameOf(r, 'en')).toBe(true); }
  }
});

// The call to action at the top of /compatibility/ opens the same GitHub form the app opens to report a trainer (js/report.js).
test('compatibility: "tried it on your trainer?" opens the trainer report form of the app', () => {
  const report = readFileSync(join(root, 'js/report.js'), 'utf8');
  const repoName = report.match(/export const REPO = '([^']+)'/)[1]; const template = report.match(/export const TEMPLATE = '([^']+)'/)[1];
  expect(existsSync(join(root, '.github/ISSUE_TEMPLATE', template)), `${template} exists`).toBe(true);
  expect(readFileSync(join(root, '.github/ISSUE_TEMPLATE', template), 'utf8'), 'it is the trainer form').toMatch(/^name: Trainer compatibility$/m);
  expect(cfg.github, 'the site and the app name the same repository').toBe(`https://github.com/${repoName}`);
  const href = `https://github.com/${repoName}/issues/new?template=${template}`;
  const [en, it] = ['en', 'it'].map((l) => JSON.parse(readFileSync(join(root, `site/i18n/${l}.json`), 'utf8')).compat);
  expect(Object.keys(it)).toEqual(Object.keys(en));
  expect(en.reportTitle).toBe('Tried Spindro on your trainer? Confirm it in 30 seconds'); expect(it.reportTitle).toBe('Hai provato Spindro sul tuo rullo? Confermalo in 30 secondi');
  for (const [t, url] of [[en, '/compatibility/'], [it, '/it/compatibility/']]) {
    const html = pages[url]; const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const box = main.match(/<div class="confirm" id="confirm">([\s\S]*?)\n  <\/div>/)?.[1]; expect(box, `${url}: the box`).toBeTruthy();
    // above the tables, with its own heading, one button-style link to the form and the words of the texts
    expect(main.indexOf('id="confirm"'), `${url}: before the first table`).toBeLessThan(main.indexOf('<table'));
    expect(box, url).toContain(`<h2>${escHtml(t.reportTitle)}</h2>`);
    expect(box, url).toContain(`<a class="btn primary" href="${href}" rel="noopener">${escHtml(t.reportBtn)}</a>`);
    for (const k of ['reportText', 'reportFine', 'reportOther']) expect(visibleText(box), `${url}: ${k}`).toContain(t[k]);
    // said once: the form is linked from the box only, and the end of the page points back to it
    expect(tags(main, 'a').filter((a) => a.href === href).length, `${url}: one link to the form`).toBe(1);
    expect(main, url).toContain(`<a class="btn" href="#confirm">${escHtml(t.reportBack)}</a>`);
    expect(visibleText(main).split(t.reportTitle).length - 1, `${url}: the question is asked once`).toBe(1);
    expect(visibleText(box), `${url}: em dash`).not.toContain('\u2014');
  }
});

// The protocol guide (it keeps the address of the old "which trainers work" article) explains FTMS, Tacx FE-C, Wahoo legacy and the
// read-only services with the identifiers the app really uses. It repeats no device list and no status: for those it links to /compatibility/.
test('the protocol guide names the protocols with the identifiers of the code, links to compatibility and carries no device list or status', () => {
  const src = (f) => readFileSync(join(root, 'js', f), 'utf8');
  const hex = (text, re, what) => { const m = text.match(re); expect(m, what).toBeTruthy(); return `0x${Number(m[1]).toString(16).padStart(2, '0')}`; };
  const [ftms, fec, wahoo] = ['ftms.js', 'trainers/fec.js', 'trainers/wahoo.js'].map(src);
  const ids = [
    hex(ftms, /const FTMS = (0x[0-9a-f]+)/, 'FTMS service'), hex(ftms, /const CPS = (0x[0-9a-f]+)/, 'Cycling Power service'), hex(ftms, /const CSC = (0x[0-9a-f]+)/, 'Speed and Cadence service'),
    hex(ftms, /setTargetPower: (0x[0-9a-f]+)/, 'FTMS target power'), hex(ftms, /setSimulation: (0x[0-9a-f]+)/, 'FTMS simulation'),
    fec.match(/FEC_SERVICE = '([0-9a-f-]{36})'/)[1], hex(fec, /targetPower: (0x[0-9a-f]+)/, 'FE-C target power'), hex(fec, /track: (0x[0-9a-f]+)/, 'FE-C track resistance'),
    wahoo.match(/WAHOO_CONTROL = '([0-9a-f-]{36})'/)[1], hex(wahoo, /erg: (0x[0-9a-f]+)/, 'Wahoo ERG'), hex(wahoo, /sim: (0x[0-9a-f]+)/, 'Wahoo simulation'), hex(wahoo, /grade: (0x[0-9a-f]+)/, 'Wahoo grade'),
  ];
  expect(ids.slice(0, 5)).toEqual(['0x1826', '0x1818', '0x1816', '0x05', '0x11']);
  // the order the article gives is the order of the code: FTMS, then FE-C, then Wahoo, then read-only
  expect(src('trainers/index.js')).toMatch(/if \(ftms\) return 'ftms';\s*if \(fec\) return 'fec';\s*if \(wahoo\) return 'wahoo';\s*return 'basic';/);
  const data = JSON.parse(readFileSync(join(root, 'site/data/compatibility.json'), 'utf8'));
  for (const [lang, url] of [['en', '/blog/which-smart-trainers-work-with-spindro/'], ['it', '/it/blog/which-smart-trainers-work-with-spindro/']]) {
    const html = pages[url]; const p = lang === 'en' ? '' : '/it';
    const t = JSON.parse(readFileSync(join(root, `site/i18n/${lang}.json`), 'utf8'));
    const post = posts().find((x) => x.slug === 'which-smart-trainers-work-with-spindro' && x.lang === lang);
    const body = html.slice(html.indexOf('<article'), html.indexOf('<aside class="try">')); const text = visibleText(body);
    expect(post.meta.title, url).toMatch(/^FTMS.*Tacx FE-C.*Wahoo.*Bluetooth/);
    for (const proto of ['FTMS', 'Tacx FE-C', 'Wahoo legacy', 'Cycling Power', 'Cycling Speed and Cadence', 'ERG']) expect(text, `${url}: ${proto}`).toContain(proto);
    for (const id of ids) expect(text, `${url}: ${id}`).toContain(id);
    // no list of devices, no status badge, no status label, no build directive left in the source
    expect(html, `${url}: status badge`).not.toMatch(/class="badge|compat-list|class="ctable"/);
    for (const label of Object.values(t.compat.status)) expect(text, `${url}: status label "${label}"`).not.toContain(label);
    for (const r of data.trainers) expect(body, `${url}: a row of the compatibility table`).not.toContain(`<strong>${escHtml(nameOf(r, lang))}</strong>`);
    expect(post.body, post.f).not.toMatch(/^:::/m);
    // the device list is one click away, more than once, and the sections other pages point to are still there
    expect(tags(body, 'a').filter((a) => a.href === `${p}/compatibility/`).length, `${url}: links to compatibility`).toBeGreaterThanOrEqual(2);
    expect(html, url).toMatch(/id="iphone-(and|e)-ipad"/);
    expect(text, `${url}: em dash`).not.toContain('\u2014');
    // every list of guides names the article by its new title
    for (const u of [`${p}/`, `${p}/compatibility/`, `${p}/blog/`]) expect(pages[u], `${u}: link text`).toContain(`<a href="${url}">${escHtml(post.meta.title)}</a>`);
  }
  const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
  expect(llms).toContain(`- [FTMS vs Tacx FE-C vs Wahoo: smart trainer Bluetooth protocols](${SITE}/blog/which-smart-trainers-work-with-spindro/)`); expect(llms).not.toMatch(/Which smart trainers work|Quali rulli smart funzionano/);
});

test('search-engine verification tags come from config.json, and are absent while the values are empty', () => {
  for (const [url, html] of Object.entries(pages)) { expect(html, url).not.toContain('google-site-verification'); expect(html, url).not.toContain('msvalidate.01'); }
  expect(cfg.searchVerification, 'config has the optional field, empty').toEqual({ google: '', bing: '' });
  const tmp = mkdtempSync(join(tmpdir(), 'spindro-site-v-'));
  try {
    const cfgFile = join(tmp, 'config.json');
    writeFileSync(cfgFile, JSON.stringify({ ...cfg, searchVerification: { google: 'G-TOKEN_123', bing: 'B1NG0123456789' } }));
    execFileSync('node', [join(root, 'site/build.mjs'), '--out', join(tmp, 'out'), '--config', cfgFile], { stdio: 'pipe' });
    for (const rel of ['index.html', 'it/index.html', 'blog/van-rysel-d100-without-zwift/index.html']) {
      const html = readFileSync(join(tmp, 'out', rel), 'utf8');
      expect(html, rel).toContain('<meta name="google-site-verification" content="G-TOKEN_123">'); expect(html, rel).toContain('<meta name="msvalidate.01" content="B1NG0123456789">');
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

// Assistenti AI: llms.txt è l'indice, llms-full.txt i fatti e il testo delle guide; ogni link punta a una pagina costruita, robots.txt li lascia leggere tutto tranne la beta.
const builtFile = (href) => { const path = href.replace(`${SITE}/`, ''); return path === '' ? 'index.html' : path.endsWith('/') ? `${path}index.html` : path; };
test('llms.txt lists only pages that exist, and robots.txt lets AI crawlers in except on /beta/', () => {
  const read = (f) => readFileSync(join(dist, f), 'utf8');
  const llms = read('llms.txt');
  expect(llms.startsWith('# Spindro\n\n> ')).toBe(true);
  const links = [...llms.matchAll(/\]\((https:\/\/spindro\.fit\/[^)]*)\)/g)].map((m) => m[1]);
  for (const href of links) {
    if (/^https:\/\/spindro\.fit\/(app|beta)\//.test(href)) continue; // l'app e l'APK non fanno parte del sito costruito
    expect(existsSync(join(dist, builtFile(href))), `${href} exists in the built site`).toBe(true);
  }
  for (const p of ['/llms-full.txt', '/compatibility/', '/compare/', '/it/compare/', '/developers/', '/privacy/', '/it/', '/it/compatibility/', '/blog/van-rysel-d100-without-zwift/', '/it/blog/zwift-click-without-zwift/']) expect(links, p).toContain(SITE + p);
  expect(llms).toContain(cfg.github); expect(llms).toContain('AGPL-3.0');
  // what is verified is read from compatibility.json, not written by hand (it once said "only the Van Rysel D100" after a second trainer was verified)
  const data = JSON.parse(readFileSync(join(root, 'site/data/compatibility.json'), 'utf8'));
  const verified = data.trainers.filter((r) => r.status === 'verified').map((r) => `${nameOf(r, 'en')} (${r.brand})`).join(', ');
  expect(llms).toContain(`Trainers verified on real hardware: ${verified}.`); expect(llms).not.toMatch(/Only the Van Rysel/);
  const robots = read('robots.txt');
  for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Google-Extended', 'PerplexityBot']) expect(robots).toContain(`User-agent: ${bot}\nAllow: /\nDisallow: /beta/`);
});

test('llms-full.txt states the facts of the site texts and data, with nothing left to fill in', () => {
  const full = readFileSync(join(dist, 'llms-full.txt'), 'utf8');
  const t = JSON.parse(readFileSync(join(root, 'site/i18n/en.json'), 'utf8'));
  const data = JSON.parse(readFileSync(join(root, 'site/data/compatibility.json'), 'utf8'));
  const fill = (x) => x.replace(/\{(\w+)\}/g, (m, k) => (k in facts ? facts[k] : m));
  expect(full.startsWith('# Spindro')).toBe(true);
  for (const h of ['## What Spindro is', '## Where it runs', '## Trainer protocols', '## Hardware and how sure we are', '## Features', '## Limits', '## Who it suits', `## ${t.compare.h1}`, '## Questions and answers']) expect(full, h).toContain(`\n${h}\n`);
  for (const f of t.app.features) expect(full, f).toContain(`- ${fill(f)}\n`);
  for (const f of t.app.limits) expect(full, f).toContain(`- ${fill(f).split('{verified}')[0]}`);
  for (const f of t.app.uses) expect(full, f).toContain(`- ${fill(f)}\n`);
  expect(full).toContain(fill(t.app.hardware)); expect(full).toContain(t.app.disambiguation);
  for (const q of t.home.faq) expect(full, q.q).toContain(`### ${q.q}\n${q.a}`);
  for (const r of [...data.trainers, ...data.controllers, ...data.watches]) expect(full, nameOf(r, 'en')).toContain(`- ${nameOf(r, 'en')}${r.brand ? ` (${r.brand})` : ''}. Protocol: ${nameOf(r, 'en', 'protocol')}. Status: ${t.compat.status[r.status]}. ${r.note.en}`);
  expect((full.match(/Status: Verified\./g) || []).length).toBe([...data.trainers, ...data.controllers, ...data.watches].filter((r) => r.status === 'verified').length);
  for (const proto of ['FTMS', 'Tacx FE-C over Bluetooth', 'Wahoo legacy']) expect(full).toContain(proto);
  expect(full).toContain('Licence: GNU AGPL-3.0'); expect(full).toContain(cfg.github);
  for (const p of posts().filter((x) => x.lang === 'en')) expect(full, p.slug).toContain(`## Guide: ${p.meta.title}\n\nSource: ${SITE}/blog/${p.slug}/`);
  // nothing unfinished: no build directive, no placeholder, no site-relative link, no image syntax
  expect(full).not.toMatch(/^:::/m); expect(full).not.toMatch(/\{\w+\}/); expect(full).not.toMatch(/\]\(\//); expect(full).not.toMatch(/!\[/); expect(full).not.toMatch(/undefined|\[object/);
  for (const [, href] of full.matchAll(/\]\((https:\/\/spindro\.fit\/[^)#]*)(?:#[^)]*)?\)/g)) {
    if (/^https:\/\/spindro\.fit\/(app|beta)\//.test(href)) continue;
    expect(existsSync(join(dist, builtFile(href))), `${href} exists in the built site`).toBe(true);
  }
});

// Confronto con le altre app: ogni cella ha testo in ogni lingua, fonte e data; le fonti dei prodotti degli altri sono pagine del loro sito;
// la pagina mostra valori, fonti e data, e i dati strutturati ripetono le stesse domande e risposte.
test('comparison page: every cell has its source and check date, the page shows them, and the facts about Spindro come from the code', () => {
  const data = JSON.parse(readFileSync(join(root, 'site/data/compare.json'), 'utf8'));
  const data2 = JSON.parse(readFileSync(join(root, 'site/data/compatibility.json'), 'utf8'));
  const ids = data.products.map((p) => p.id); expect(ids).toEqual(['spindro', 'zwift', 'mywhoosh', 'rouvy']);
  const VENDOR = { zwift: /(^|\.)zwift\.com$/, mywhoosh: /(^|\.)mywhoosh\.com$/, rouvy: /(^|\.)rouvy\.com$/ };
  const today = new Date().toISOString().slice(0, 10);
  const dates = [];
  const checkSources = (c, what) => {
    expect(c.sources.length, `${what}: at least one source`).toBeGreaterThan(0);
    for (const x of c.sources) expect(x.url, `${what}: source`).toMatch(/^https:\/\/[^\s]+$/);
    expect(c.checked, `${what}: check date`).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(c.checked <= today, `${what}: checked in the future`).toBe(true); dates.push(c.checked);
  };
  for (const r of data.rows) {
    for (const l of cfg.langs) expect(r.label[l], `${r.id}: label ${l}`).toBeTruthy();
    expect(Object.keys(r.cells), r.id).toEqual(ids);
    for (const id of ids) {
      const c = r.cells[id]; const what = `${r.id}/${id}`;
      for (const l of cfg.langs) expect(c.value[l], `${what}: ${l}`).toBeTruthy();
      checkSources(c, what);
      for (const x of c.sources) {
        const u = new URL(x.url);
        if (id !== 'spindro') { expect(u.hostname, `${what}: the source is the maker's own site`).toMatch(VENDOR[id]); continue; }
        // Spindro: a file of this repository (as published on main) or a page of the site
        if (u.hostname === 'github.com') { const m = u.pathname.match(/^\/C1aud1o\/Spindro\/blob\/main\/(.+)$/); expect(m, what).toBeTruthy(); expect(existsSync(join(root, m[1])), `${what}: ${m[1]} exists`).toBe(true); }
        else { expect(x.url.startsWith(SITE + '/'), what).toBe(true); expect(pages[x.url.slice(SITE.length)], `${what}: ${x.url}`).toBeTruthy(); }
      }
      // a price names its currency, as the source does
      if (r.id === 'price' && id !== 'spindro' && /\d/.test(c.value.en)) for (const l of cfg.langs) expect(c.value[l], `${what}: currency`).toMatch(/\b(EUR|USD)\b/);
    }
  }
  for (const o of data.others) { for (const l of cfg.langs) expect(o.text[l], `${o.name}: ${l}`).toBeTruthy(); checkSources(o, o.name); }
  const oldest = dates.sort()[0];
  const verified = (lang) => data2.trainers.filter((r) => r.status === 'verified').map((r) => `${nameOf(r, lang)} (${r.brand})`).join(', ');
  const fillc = (x, lang) => x.replace(/\{(\w+)\}/g, (m, k) => (k in facts ? facts[k] : k === 'verified' ? verified(lang) : m));
  const sm = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  for (const [lang, url] of [['en', '/compare/'], ['it', '/it/compare/']]) {
    const html = pages[url]; expect(html, url).toBeTruthy();
    const t = JSON.parse(readFileSync(join(root, `site/i18n/${lang}.json`), 'utf8'));
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    // canonical, both languages and x-default, sitemap
    expect(html).toContain(`<link rel="canonical" href="${SITE}${url}">`);
    for (const [l, href] of [['en', `${SITE}/compare/`], ['it', `${SITE}/it/compare/`], ['x-default', `${SITE}/compare/`]]) expect(html, `${url}: hreflang ${l}`).toContain(`<link rel="alternate" hreflang="${l}" href="${href}">`);
    expect(sm).toContain(`<loc>${SITE}${url}</loc>`);
    // a real table: one header row with a column per product, one row per topic with a row header, a cell per product with its sources
    const table = main.match(/<table class="vs">[\s\S]*?<\/table>/)[0];
    expect([...table.matchAll(/<th scope="col">([^<]*)<\/th>/g)].map((m) => m[1]), url).toEqual([t.compare.topic, ...data.products.map((p) => p.name)]);
    const rows = [...table.matchAll(/<tr><th scope="row">([^<]*)<\/th>([\s\S]*?)<\/tr>/g)];
    expect(rows.map((m) => visibleText(m[1])), url).toEqual(data.rows.map((r) => r.label[lang]));
    rows.forEach((m, i) => {
      const cells = [...m[2].matchAll(/<td>([\s\S]*?)<small class="src">([\s\S]*?)<\/small><\/td>/g)];
      expect(cells.length, `${url}: ${data.rows[i].id}`).toBe(ids.length);
      cells.forEach((c, j) => {
        const cell = data.rows[i].cells[ids[j]];
        expect(visibleText(c[1]), `${url}: ${data.rows[i].id}/${ids[j]}`).toBe(fillc(cell.value[lang], lang));
        expect(tags(c[2], 'a').map((a) => a.href.replace(/&amp;/g, '&')), `${url}: sources of ${data.rows[i].id}/${ids[j]}`).toEqual(cell.sources.map((x) => x.url));
        expect(visibleText(c[2]).startsWith(`${cell.sources.length > 1 ? t.compare.sources : t.compare.source}: `), url).toBe(true);
      });
    });
    for (const o of data.others) { expect(visibleText(main), `${url}: ${o.name}`).toContain(fillc(o.text[lang], lang)); for (const x of o.sources) expect(main, `${url}: ${x.url}`).toContain(`href="${escHtml(x.url)}"`); }
    // the date of the check, readable and machine-readable; the same date in the structured data
    expect(main, url).toContain(`<time datetime="${oldest}">`);
    const wp = ldOf(html, 'WebPage'); expect(wp.lastReviewed, url).toBe(oldest); expect(wp.url, url).toBe(SITE + url); expect(wp.about, url).toEqual({ '@id': `${SITE}/#app` }); expect(wp.reviewedBy.name, url).toBe('Spindro');
    expect(ldOf(html, 'SoftwareApplication'), url).toBeTruthy();
    // questions: the structured data repeats the visible ones, with the numbers of facts.json
    const faq = ldOf(html, 'FAQPage'); expect(faq.inLanguage, url).toBe(lang);
    expect(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), url).toEqual(t.compare.faq.map((f) => [fillc(f.q, lang), fillc(f.a, lang)]));
    // where each side is better, what Spindro does and does not do: the same lists as llms-full.txt and the structured data
    const text = visibleText(main);
    for (const x of [...t.compare.short, ...t.compare.loses, ...t.compare.wins, ...t.app.features, ...t.app.limits, ...t.app.uses, t.app.hardware, t.compare.names]) expect(text, `${url}: ${x.slice(0, 40)}`).toContain(fillc(x, lang));
    expect(t.compare.loses.length, `${lang}: the page says where the others are better`).toBeGreaterThanOrEqual(4); expect(t.compare.wins.length).toBeGreaterThanOrEqual(4);
    // nothing left to fill in, no em dash, nobody's name
    expect(text, url).not.toMatch(/\{\w+\}|undefined|\[object/); expect(text, `${url}: em dash`).not.toContain('\u2014');
    // reachable: footer of every page, guide lists of home, compatibility and blog, and the two articles that talk about subscriptions
    const p = lang === 'en' ? '' : '/it';
    for (const [u, h] of Object.entries(pages)) if (u !== '/404.html' && h.includes(`<html lang="${lang}"`)) expect(h.slice(h.indexOf('<footer')), `${u}: footer link`).toContain(`href="${url}"`);
    for (const u of [`${p}/`, `${p}/compatibility/`, `${p}/blog/`, `${p}/blog/free-smart-trainer-app-no-subscription/`, `${p}/blog/why-we-built-spindro/`]) { const h = pages[u]; expect(h.slice(h.indexOf('<main'), h.indexOf('</main>')), `${u} links the comparison`).toContain(`href="${url}"`); }
  }
  // same keys and same number of items in both languages
  const [en, it] = ['en', 'it'].map((l) => JSON.parse(readFileSync(join(root, `site/i18n/${l}.json`), 'utf8')).compare);
  expect(Object.keys(it)).toEqual(Object.keys(en)); for (const k of ['short', 'loses', 'wins', 'faq']) expect(it[k].length, k).toBe(en[k].length);
  // llms-full.txt carries the table too, each value with its source links
  const full = readFileSync(join(dist, 'llms-full.txt'), 'utf8');
  for (const r of data.rows) { expect(full, r.id).toContain(`### ${r.label.en}\n`); for (const id of ids) { const c = r.cells[id]; expect(full, `${r.id}/${id}`).toContain(`${fillc(c.value.en, 'en')} (${c.sources.length > 1 ? 'Sources' : 'Source'}: ${c.sources.map((x) => x.url).join(', ')})`); } }
  for (const f of en.faq) expect(full, f.q).toContain(`### ${fillc(f.q, 'en')}\n${fillc(f.a, 'en')}`);
  expect(JSON.stringify(data), 'em dash in compare.json').not.toContain('\u2014');
});

// The comparison table in a real browser. It stays one <table> that scrolls sideways inside its wrapper (no copy of the data for phones);
// below 1020 px the first column, the row headers, stays put while the products scroll under it.
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const serveDist = async () => {
  const server = createServer((req, res) => {
    let f = join(dist, decodeURIComponent(req.url.split('?')[0])); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!f.startsWith(dist) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
};
const openCompare = async (browser, base, url, width, height) => {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600, isMobile: width < 600 });
  await page.route(/goatcounter|zgo\.at/, (r) => r.abort());
  await page.goto(base + url); await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
  await page.evaluate(() => document.querySelector('.vs-page .tablewrap').scrollIntoView({ block: 'start' }));
  return page;
};
// what the reader sees of the table at the current scroll position
const tableBox = () => {
  const wrap = document.querySelector('.vs-page .tablewrap'), w = wrap.getBoundingClientRect(), box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
  const heads = [...wrap.querySelectorAll('thead th:first-child, tbody th')];
  return {
    pageWidth: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth, wrap: box(wrap), scrollLeft: wrap.scrollLeft, scrollWidth: wrap.scrollWidth, clientWidth: wrap.clientWidth,
    heads: heads.map((th) => {
      const range = document.createRange(); range.selectNodeContents(th);
      const cs = getComputedStyle(th), r = th.getBoundingClientRect(), text = range.getBoundingClientRect(), y = Math.min(Math.max(r.top + 4, w.top + 1), r.bottom - 1), inView = r.bottom > 0 && r.top < innerHeight;
      // the cell under a point just inside its right edge: the row header itself, not a product cell showing through or painted over it
      return { ...box(th), position: cs.position, background: cs.backgroundColor, fits: text.right <= r.right + 0.5 && text.left >= r.left - 0.5, onTop: !inView || th.contains(document.elementFromPoint(r.right - 3, y)) };
    }),
    firstRow: [...wrap.querySelectorAll('tbody tr:first-child td')].map(box),
  };
};

for (const [width, height] of [[390, 844], [360, 640]]) {
  test(`comparison table on a ${width}x${height} phone: the row headers stay in view while the products scroll, and the page does not scroll sideways`, async ({ browser }) => {
    const data = JSON.parse(readFileSync(join(root, 'site/data/compare.json'), 'utf8')), ids = data.products.map((p) => p.id);
    const { base, close } = await serveDist();
    try {
      for (const url of ['/compare/', '/it/compare/']) {
        const page = await openCompare(browser, base, url, width, height), at = `${url} ${width}px`;
        // still one accessible table: a header row with scope="col", one scope="row" header per row, nothing duplicated for phones
        expect(await page.locator('main table.vs').count(), at).toBe(1);
        expect(await page.locator('table.vs thead th[scope="col"]').count(), at).toBe(ids.length + 1);
        expect(await page.locator('table.vs tbody tr').count(), at).toBe(data.rows.length);
        expect(await page.locator('table.vs tbody tr > th[scope="row"]:first-child').count(), at).toBe(data.rows.length);
        expect(await page.locator('table.vs tbody td').count(), at).toBe(data.rows.length * ids.length);

        const start = await page.evaluate(tableBox);
        expect(start.pageWidth, `${at}: the page itself has no horizontal overflow`).toBeLessThanOrEqual(start.viewport);
        expect(start.scrollWidth, `${at}: the table scrolls inside its wrapper`).toBeGreaterThan(start.clientWidth + 200);
        expect(start.wrap.right, `${at}: wrapper inside the screen`).toBeLessThanOrEqual(width);
        // the labels take a small part of the screen; one whole product fits next to them and the next one shows at the edge
        const label = start.heads[1];
        expect(label.right - label.left, `${at}: narrow label column`).toBeLessThanOrEqual(start.clientWidth * 0.36);
        expect(start.firstRow[0].left, at).toBeGreaterThanOrEqual(label.right - 0.5); expect(start.firstRow[0].right, `${at}: first product fully visible`).toBeLessThanOrEqual(start.wrap.right + 0.5);
        expect(start.firstRow[1].left, `${at}: the second product peeks in`).toBeLessThan(start.wrap.right - 16);
        // the phone width of the table is written for the number of products in the data
        expect(readFileSync(join(root, 'site/assets/style.css'), 'utf8'), 'style.css: product columns of the phone table').toContain(`calc(var(--label) + ${ids.length} * var(--col))`);
        for (const h of start.heads) expect(h.fits, `${at}: the text of every label stays inside its column`).toBe(true);

        // scroll the products: halfway, then to the end
        for (const to of [260, 99999]) {
          await page.evaluate((x) => { document.querySelector('.vs-page .tablewrap').scrollLeft = x; }, to);
          const s = await page.evaluate(tableBox);
          expect(s.scrollLeft, `${at}: scrolled`).toBeGreaterThanOrEqual(Math.min(to, 260));
          expect(s.pageWidth, `${at}: no horizontal overflow after scrolling`).toBeLessThanOrEqual(s.viewport);
          expect(s.heads.length, at).toBe(data.rows.length + 1);
          for (const h of s.heads) {
            expect(h.position, at).toBe('sticky');
            expect(Math.abs(h.left - s.wrap.left), `${at}: row header still at the left edge of the table (scrollLeft ${s.scrollLeft})`).toBeLessThanOrEqual(1);
            expect(h.right, at).toBeLessThanOrEqual(s.viewport);
            expect(h.background, `${at}: opaque background, the products must not show through`).toMatch(/^rgb\(/);
            expect(h.onTop, `${at}: row header painted above the scrolling cells`).toBe(true);
          }
          // the products did move under it
          expect(s.firstRow[0].left, at).toBeLessThan(start.firstRow[0].left - 200);
        }
        const end = await page.evaluate(tableBox);
        expect(end.firstRow.at(-1).right, `${at}: the last product can be read to its end`).toBeLessThanOrEqual(end.wrap.right + 1);
        await page.close();
      }
    } finally { await close(); }
  });
}

test('comparison table on a desktop: all the columns fit, nothing scrolls and nothing is sticky', async ({ browser }) => {
  const { base, close } = await serveDist();
  try {
    for (const url of ['/compare/', '/it/compare/']) {
      const page = await openCompare(browser, base, url, 1280, 900), s = await page.evaluate(tableBox);
      expect(s.pageWidth, url).toBeLessThanOrEqual(s.viewport); expect(s.scrollWidth, `${url}: the table fits its wrapper`).toBeLessThanOrEqual(s.clientWidth);
      for (const h of s.heads) expect(h.position, url).toBe('static');
      expect(s.firstRow.at(-1).right, url).toBeLessThanOrEqual(s.wrap.right + 0.5);
      await page.close();
    }
  } finally { await close(); }
});

// ---------- Practical guides: .zwo player and .fit export, video rides and GPX routes, FTP ramp test ----------
// They are checked like the earlier guides (both languages, structured data, pictures, links) and, because every sentence in them
// says what the app does, against the app itself: the labels they quote are the strings of locales/<lang>.json (the same key in
// both languages) and the numbers they state are read again from js/. When the app changes, these tests name the guide to update.
// howTo: [anchor in English, anchor in Italian, number of steps] for every "## heading" followed by a numbered list.
const P2_GUIDES = [
  { slug: 'free-zwo-workout-player-fit-export', shots: ['zwo'], howTo: [['import-a-zwo-file-in-four-steps', 'importa-un-file-zwo-in-quattro-passi', 4]],
    labels: ['quick.workouts', 'workouts.title', 'workouts.importZwo', 'workouts.imported', 'workouts.start', 'home.start', 'ui.edit', 'ui.delete', 'workouts.play', 'workouts.fitHint',
      'ride.end', 'finish.saveFit', 'finish.garmin', 'finish.shareFit', 'finish.openFit', 'finish.uploadStrava'],
    literals: ['Garmin (.FIT)', '.zwo'] }, // the two export links are written in js/app.js, the same in every language
  { slug: 'free-kinomap-rouvy-alternative-youtube-gpx', shots: ['videopick', 'route'],
    howTo: [['ride-a-youtube-video-in-four-steps', 'pedala-su-un-video-youtube-in-quattro-passi', 4], ['load-a-gpx-route-in-three-steps', 'carica-un-percorso-gpx-in-tre-passi', 3]],
    labels: ['welcome.connect', 'nav.games', 'games.video.name', 'video.refSpeed', 'video.ref.run', 'video.ref.easy', 'video.ref.fast', 'video.link', 'video.watch', 'video.paste', 'video.search', 'video.fromDevice',
      'workouts.play', 'quick.workouts', 'routes.title', 'routes.realism', 'routes.load', 'routes.colle.name', 'routes.onde.name', 'routes.piano.name', 'mode.sim'] },
  { slug: 'free-ftp-ramp-test-at-home', shots: ['ramptest'], howTo: [['run-the-test-in-five-steps', 'fai-il-test-in-cinque-passi', 5]],
    labels: ['welcome.connect', 'quick.workouts', 'workouts.start', 'workouts.ramp.name', 'home.start', 'workout.skip', 'workout.end', 'ui.ok', 'ftpAsk.title', 'ftpAsk.test', 'workout.ftpFound', 'workout.testTooShort',
      'settings.title', 'settings.you', 'ride.end'] },
];
const p2Url = (g, lang) => `${lang === 'en' ? '' : '/it'}/blog/${g.slug}/`;
// what a reader sees of the guide itself: the article without the "try it" box and the cards of the other articles
const p2Text = (g, lang) => { const html = pages[p2Url(g, lang)]; return visibleText(html.slice(html.indexOf('<article'), html.indexOf('<aside class="try">'))); };

test('practical guides: both languages, structured data, pictures, links to home, comparison, compatibility and another guide, and a place in every list', () => {
  const sm = readFileSync(join(dist, 'sitemap.xml'), 'utf8'), llms = readFileSync(join(dist, 'llms.txt'), 'utf8'), full = readFileSync(join(dist, 'llms-full.txt'), 'utf8');
  for (const g of P2_GUIDES) for (const lang of ['en', 'it']) {
    const p = lang === 'en' ? '' : '/it'; const url = p2Url(g, lang); const html = pages[url]; expect(html, url).toBeTruthy();
    const post = posts().find((x) => x.slug === g.slug && x.lang === lang);
    expect(post.meta.kind, url).toBe('guide');
    expect(post.meta.title.length, `${url}: title of about 60 characters`).toBeLessThanOrEqual(65);
    expect(post.meta.description.length, `${url}: description of about 155 characters`).toBeGreaterThanOrEqual(120); expect(post.meta.description.length, `${url}: description of about 155 characters`).toBeLessThanOrEqual(180);
    // structured data: the article, the app, the questions and one HowTo per numbered section, with the anchors of the page
    for (const type of ['Article', 'SoftwareApplication', 'FAQPage']) expect(ldOf(html, type), `${url}: ${type}`).toBeTruthy();
    expect(ldOf(html, 'FAQPage').mainEntity.length, `${url}: questions`).toBeGreaterThanOrEqual(3);
    const how = ldAll(html, 'HowTo'); expect(how.length, `${url}: HowTo`).toBe(g.howTo.length);
    g.howTo.forEach(([en, it, steps], i) => { expect(how[i].url, url).toBe(`${SITE}${url}#${lang === 'en' ? en : it}`); expect(how[i].step.length, `${url}: steps of ${en}`).toBe(steps); });
    // pictures: screenshots of the app in the language of the page, within the size the screenshot script keeps
    const main = html.slice(html.indexOf('<article'), html.indexOf('</article>')); const body = main.slice(0, main.indexOf('<aside class="try">'));
    for (const shot of g.shots) {
      expect(body, `${url}: picture ${shot}`).toContain(`<img src="/assets/shots/${shot}-${lang}.webp"`);
      expect(statSync(join(root, 'site/assets/shots', `${shot}-${lang}.webp`)).size, `${shot}-${lang}.webp`).toBeLessThanOrEqual(120 * 1024);
    }
    expect(ldOf(html, 'Article').image, url).toBe(`${SITE}/assets/shots/${g.shots[0]}-${lang}.webp`);
    // links in the text: home, comparison, compatibility, the app, another article; the Android download is in the box under it
    const hrefs = tags(body, 'a').map((a) => a.href).filter(Boolean);
    for (const h of [`${p}/`, `${p}/compare/`, `${p}/compatibility/`, '/app/']) expect(hrefs, `${url}: link to ${h}`).toContain(h);
    expect(hrefs.some((h) => h.startsWith(`${p}/blog/`) && !h.includes(g.slug)), `${url}: link to another article`).toBe(true);
    expect(tags(main, 'a').some((a) => (a.href || '').endsWith('.apk')), `${url}: Android download`).toBe(true);
    expect([...html.matchAll(/<link rel="alternate" hreflang="(en|it|x-default)"/g)].length, url).toBe(3);
    const text = visibleText(body);
    expect(text, `${url}: em dash`).not.toContain('—'); expect(text, url).not.toMatch(/\{\w+\}|undefined|\[object/);
    // listed wherever guides are listed, by title, and in the sitemap and the files for AI assistants
    for (const u of [`${p}/`, `${p}/compatibility/`, `${p}/compare/`, `${p}/blog/`]) expect(pages[u], `${u} lists ${g.slug}`).toContain(`<a href="${url}">${escHtml(post.meta.title)}</a>`);
    expect(sm, url).toContain(`<loc>${SITE}${url}</loc>`); expect(llms, url).toContain(`- [${post.meta.title}](${SITE}${url})`);
    if (lang === 'en') expect(full, url).toContain(`## Guide: ${post.meta.title}\n\nSource: ${SITE}${url}`);
  }
});

test('practical guides: every app label they quote is the exact string the app shows, in both languages', () => {
  const app = readFileSync(join(root, 'js/app.js'), 'utf8');
  for (const lang of ['en', 'it']) {
    const dict = JSON.parse(readFileSync(join(root, `locales/${lang}.json`), 'utf8'));
    for (const g of P2_GUIDES) {
      const text = p2Text(g, lang);
      for (const key of g.labels) {
        const label = String(dict[key] ?? '').split('{')[0].trim(); // a label with a value in it ("Imported: {name}") is quoted up to the value
        expect(label.length, `${key} in locales/${lang}.json`).toBeGreaterThan(1);
        expect(text, `${p2Url(g, lang)}: the label "${label}" (${key})`).toContain(label);
      }
      for (const literal of g.literals || []) { expect(app, `js/app.js: ${literal}`).toContain(`>${literal}</button>`); expect(text, `${p2Url(g, lang)}: ${literal}`).toContain(literal); }
    }
  }
});

// The numbers and limits a guide states are read again from the code, one test per guide.
const p2Src = (f) => readFileSync(join(root, f), 'utf8');
const p2Num = (text, re, what) => { const m = text.match(re); expect(m, what).toBeTruthy(); return Number(m[1]); };
const p2Pct = (x) => Math.round(Number(x) * 100);
const p2Guide = (slug) => { const g = P2_GUIDES.find((x) => x.slug === slug); expect(g, slug).toBeTruthy(); return g; };
const p2Says = (g, list) => { for (const lang of ['en', 'it']) { const text = p2Text(g, lang); for (const x of list[lang]) expect(text, `${p2Url(g, lang)}: "${x}"`).toContain(x); } };
const p2FreeRide = () => p2Num(p2Src('js/app.js'), /const ergDefault = \(\) => [^\n]*state\.ftp \* ([\d.]+)/, 'first target of a free ride in ERG');
// the app's own modules, loaded in Node: the steps of the ramp test, the sample routes, the plans that contain the test
const p2Real = () => {
  const mod = (f) => JSON.stringify(pathToFileURL(join(root, 'js', f)).href);
  const code = `const w = await import(${mod('workouts.js')}); const r = await import(${mod('route.js')}); const p = await import(${mod('plans.js')}); const t = w.workouts().find((x) => x.test);
    console.log(JSON.stringify({ steps: t.steps.map((x) => [x.d, x.w]), samples: r.SAMPLES.length, plans: p.PLANS.length, plansWithTest: p.PLANS.filter((x) => x.weeks.flat().some((s) => s.wk === t.id)).length }));`;
  return JSON.parse(execFileSync('node', ['--input-type=module', '--no-warnings', '-e', code], { stdio: ['ignore', 'pipe', 'pipe'] }).toString());
};

test('practical guide, FTP ramp test: warm-up, steps, formula, what ends it, what follows and the power cap are those of the code', () => {
  const g = p2Guide('free-ftp-ramp-test-at-home'); const app = p2Src('js/app.js'), wk = p2Src('js/workouts.js'), hist = p2Src('js/history.js'), index = p2Src('index.html'); const real = p2Real();
  const [[warmS, warmW], [stepS, first], [, second]] = real.steps; const add = second - first; const last = real.steps.length - 1;
  expect(real.steps.slice(1).every(([d, w], i) => d === stepS && w === first + i * add), 'every step lasts the same and adds the same watts').toBe(true); expect(stepS).toBe(60);
  const factor = p2Num(app, /const ftp = Math\.round\(best \* ([\d.]+)\)/, 'FTP as a share of the best minute'), minBest = p2Num(app, /if \(best > (\d+)\) \{/, 'best minute under which the test is too short');
  expect(app, 'the best minute is the best 60 seconds in a row').toMatch(/for \(let i = 60; i <= wkPower\.length; i\+\+\) best = Math\.max\(best, wkPower\.slice\(i - 60, i\)\.reduce\(\(a, b\) => a \+ b, 0\) \/ 60\)/);
  const maxW = p2Num(app, /const MAX_W = (\d+);/, 'most watts asked of the trainer'), lowS = p2Num(app, /if \(wkLowCad >= (\d+)\) finishWorkout\(true\)/, 'seconds of low cadence that end the test');
  const lowRpm = p2Num(app, /st\.i > 0 && currentCadence\(\) < (\d+) \? wkLowCad \+ dt : 0/, 'cadence under which the test ends, after the warm-up');
  const after = p2Num(app, /state\.erg = Math\.round\(state\.ftp \* ([\d.]+)\); syncInputs\(\); applyMode\(true\);\s*return;/, 'target after the test');
  const free = p2FreeRide(), best20 = hist.match(/all\[(\d+)\] \? Math\.round\(all\[\1\] \* ([\d.]+)\)/); expect(best20, 'FTP estimate of the history').toBeTruthy();
  expect(wk, 'the steps of the test are not scaled by the intensity keys').toMatch(/this\.wattsOf\(cur\.x, cur\.into\) \* \(this\.w\.test \? 1 : this\.bias\)/);
  expect(app, 'a test in progress is not saved for a restart').toMatch(/workout: workout && !workout\.w\.test \?/);
  expect(index, 'FTP typed by hand: 80 to 500 W').toContain('<input id="ftp" type="number" min="80" max="500"');
  expect(real.plansWithTest, 'the guide says "the four training plans, which all include this test"').toBe(real.plans); expect(real.plans).toBe(4);
  const capStep = (maxW - first) / add + 1;
  p2Says(g, {
    en: [`${warmS / 60} minutes at ${warmW} W`, `Step 1 is ${first} W`, `adds ${add} W`, `up to step ${last}`, `${(warmS + last * stepS) / 60}:00`, `${p2Pct(factor)}% of`, `is ${minBest} W or less`, `more than ${maxW} W`, `Step ${capStep} is ${maxW} W`, `about ${maxW * factor} W`,
      `${lowS} seconds under ${lowRpm} rpm`, `${p2Pct(after)}% of your FTP`, `${p2Pct(free)}% of FTP`, `${p2Pct(best20[2])}% of your best ${best20[1] / 60} minutes`],
    it: [`${warmS / 60} minuti a ${warmW} W`, `Il gradino 1 è a ${first} W`, `aggiunge ${add} W`, `fino al gradino ${last}`, `${(warmS + last * stepS) / 60}:00`, `il ${p2Pct(factor)}% d`, `non supera gli ${minBest} W`, `più di ${maxW} W`, `Il gradino ${capStep} è a ${maxW} W`, `circa ${maxW * factor} W`,
      `${lowS} secondi sotto le ${lowRpm} rpm`, `al ${p2Pct(after)}% della FTP`, `il ${p2Pct(free)}% della FTP`, `il ${p2Pct(best20[2])}% dei tuoi ${best20[1] / 60} minuti migliori`],
  });
});

test('practical guide, .zwo player: the elements read, what FreeRide and MaxEffort become, the caps and the intensity keys are those of the code', () => {
  const g = p2Guide('free-zwo-workout-player-fit-export'); const app = p2Src('js/app.js'), wk = p2Src('js/workouts.js');
  for (const tag of ['Warmup', 'Cooldown', 'Ramp', 'SteadyState', 'IntervalsT', 'FreeRide', 'MaxEffort']) { expect(wk, `parseZwo reads ${tag}`).toContain(`'${tag.toLowerCase()}'`); p2Says(g, { en: [tag], it: [tag] }); }
  const own = p2Num(app, /\[w, \.\.\.customWorkouts\(\)\]\.slice\(0, (\d+)\)/, 'own workouts kept'), reps = p2Num(wk, /const n = Math\.min\((\d+), Math\.max\(0, Math\.round\(num\(el, 'Repeat'/, 'most repeats of an interval block');
  const eff = wk.match(/p: tag === 'maxeffort' \? ([\d.]+) : ([\d.]+)/), nameLen = p2Num(wk, /fileName\.replace\([^)]*\)\)\.slice\(0, (\d+)\)/, 'longest name');
  const bias = app.match(/workout\.bias = Math\.min\(([\d.]+), Math\.max\(([\d.]+), \+\(workout\.bias \+ dir \* ([\d.]+)\)/);
  expect(eff, 'FreeRide and MaxEffort').toBeTruthy(); expect(bias, 'intensity keys').toBeTruthy();
  expect(wk, 'targets rounded to 5 W').toMatch(/\/ 5\) \* 5;/); expect(p2Src('js/fit.js'), 'Garmin workout: 5 W either side').toMatch(/watts\(lo\) - 5; const high = [^;]*watts\(hi\) \+ 5;/);
  p2Says(g, {
    en: [`${own} most recent workouts`, `up to ${reps} times`, `${p2Pct(eff[2])}% of FTP`, `${p2Pct(eff[1])}% of FTP`, `${nameLen} characters`, `by ${p2Pct(bias[3])}%, between ${p2Pct(bias[2])}% and ${p2Pct(bias[1])}%`, 'rounded to 5 W', '5 W either side'],
    it: [`${own} allenamenti più recenti`, `fino a ${reps} volte`, `al ${p2Pct(eff[2])}% della FTP`, `al ${p2Pct(eff[1])}% della FTP`, `${nameLen} caratteri`, `del ${p2Pct(bias[3])}%, tra il ${p2Pct(bias[2])}% e il ${p2Pct(bias[1])}%`, 'arrotondati a 5 W', '5 W di margine'],
  });
});

test('practical guide, video rides and GPX routes: filmed speeds, how the rate follows the rider, the slope of a route and ERG during the video are those of the code', () => {
  const g = p2Guide('free-kinomap-rouvy-alternative-youtube-gpx'); const app = p2Src('js/app.js'), video = p2Src('js/videoride.js'), route = p2Src('js/route.js'), index = p2Src('index.html'); const real = p2Real();
  const refs = [...video.match(/const REF_KMH = \[(.*)\];/)[1].matchAll(/v: (\d+)/g)].map((m) => `${m[1]} km/h`); expect(refs.length).toBe(3);
  const rate = video.match(/const want = kmh < (\d+) \? 0 : Math\.max\(([\d.]+), Math\.min\(([\d.]+), kmh \/ this\.ref\)\);/); expect(rate, 'video rate').toBeTruthy();
  expect(video, 'YouTube takes quarter steps').toMatch(/Math\.round\(want \* 4\) \/ 4/); expect(video, 'YouTube is muted').toMatch(/this\.yt\.mute\(\)/); expect(video, 'a file is muted and loops').toMatch(/this\.video\.muted = true;[^\n]*this\.video\.loop = true;/);
  expect(video, 'no background play').toMatch(/document\.hidden\) \{ try \{ this\.yt\?\.pauseVideo/);
  const grade = route.match(/grade: Math\.max\((-?\d+), Math\.min\((\d+), grade\)\)/), ahead = p2Num(route, /const front = ahead\(dist \+ (\d+)\);/, 'slope over the metres ahead'); expect(grade, 'slope limits').toBeTruthy();
  const realism = [...index.matchAll(/<button data-r="([\d.]+)">/g)].map((m) => `${p2Pct(m[1])}%`), startAt = p2Num(app, /let routeRealism = Number\(localStorage\.getItem\('routeRealism'\)\) \|\| ([\d.]+);/, 'realism at the start');
  expect(realism.length).toBe(3); expect(real.samples, 'the guide names three sample routes').toBe(3);
  expect(app, 'opening a game with no workout puts the trainer in ERG: "while a video is on screen the trainer is in ERG"').toMatch(/if \(!workout\) \{\s*modeBeforeGame = state\.mode; ergBeforeGame = state\.erg;[^\n]*\n\s*if \(state\.mode !== 'erg'\) setMode\('erg'\);/);
  expect(app, 'a route runs in virtual gears unless the mode is already Grade').toMatch(/if \(state\.mode !== 'gears' && state\.mode !== 'sim'\) setMode\('gears'\);/);
  const comma = (x) => String(x).replace('.', ','); const free = p2FreeRide();
  p2Says(g, {
    en: [...refs, `between ${rate[2]} and ${rate[3]} times`, `below ${rate[1]} km/h`, `next ${ahead} metres`, `between −${-grade[1]}% and +${grade[2]}%`, `${realism[0]}, ${realism[1]} or ${realism[2]}`, `starts at ${p2Pct(startAt)}%`, `${p2Pct(free)}% of your FTP`],
    it: [...refs, `tra ${comma(rate[2])} e ${rate[3]} volte`, `sotto i ${rate[1]} km/h`, `sui ${ahead} metri`, `tra −${-grade[1]}% e +${grade[2]}%`, `${realism[0]}, ${realism[1]} o ${realism[2]}`, `Parte dal ${p2Pct(startAt)}%`, `dal ${p2Pct(free)}% della FTP`],
  });
});

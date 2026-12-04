#!/usr/bin/env node
// Generatore del sito vetrina Spindro: template + JSON di testi -> site/dist/. Nessuna dipendenza.
//   node site/build.mjs            costruisce site/dist/
//   node site/build.mjs --out dir  scrive altrove (per i test)
//   node site/build.mjs --config f usa un'altra configurazione (per i test)
// Per aggiungere una lingua: site/i18n/<lingua>.json (i testi di en.json più "data" con le traduzioni dei file in site/data/), gli articoli
// site/blog/<slug>.<lingua>.md che si vogliono tradurre e la sigla in "langs" di site/config.json. La ricetta completa è in site/README.md.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');
const outArg = process.argv.indexOf('--out');
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(here, 'dist');

const read = (p) => readFileSync(p, 'utf8');
const json = (p) => JSON.parse(read(p));
const cfgArg = process.argv.indexOf('--config'); // --config file.json: un'altra configurazione (per i test)
const cfg = json(cfgArg > 0 ? resolve(process.argv[cfgArg + 1]) : join(here, 'config.json'));
// Senza account (FIREBASE_CONFIG nullo in js/config.js) la pagina «Elimina l'account» non ha senso: fuori da menu, pagine e sitemap (i file Markdown restano).
const ACCOUNTS_ON = !/export const FIREBASE_CONFIG\s*=\s*null/.test(readFileSync(join(repo, 'js/config.js'), 'utf8'));
if (!ACCOUNTS_ON) cfg.legalPages = cfg.legalPages.filter((p) => p !== 'account-deletion');
const SITE_URL = cfg.siteUrl.replace(/\/$/, '');   // dominio: l'unica costante da cambiare è in config.json
const compat = json(join(here, 'data/compatibility.json'));
// Tabella della pagina di confronto: ogni cella ha testo, fonti e data del controllo (vedi _doc nel file).
const compare = json(join(here, 'data/compare.json'));
// Numeri dell'app ({workouts}, {plans}…) usati nei testi app.* e compare.*: un solo posto, controllato dai test contro il codice dell'app.
const facts = json(join(here, 'data/facts.json'));
// Il modulo per segnalare un rullo è quello che apre l'app (js/report.js: stesso repository, stesso template di .github/ISSUE_TEMPLATE).
const REPORT_TEMPLATE = read(join(repo, 'js/report.js')).match(/export const TEMPLATE = '([^']+)'/)[1];
if (!existsSync(join(repo, '.github/ISSUE_TEMPLATE', REPORT_TEMPLATE))) throw new Error(`manca .github/ISSUE_TEMPLATE/${REPORT_TEMPLATE}`);
const trainerReportUrl = `${cfg.github}/issues/new?template=${encodeURIComponent(REPORT_TEMPLATE)}`;
// Le lingue dell'app (non del sito): i file in locales/
const APP_LANGS = readdirSync(join(repo, 'locales')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();

// ---------- lingue del sito ----------
// "langs" in config.json elenca le lingue previste, nell'ordine del menu. Una lingua si costruisce quando esiste site/i18n/<lingua>.json:
// finché il file manca non compare da nessuna parte (né pagine, né hreflang, né menu) e la build lo dice in fondo.
const DEF = cfg.defaultLang;
const LANGS = cfg.langs.filter((l) => existsSync(join(here, `i18n/${l}.json`)));
const PLANNED = cfg.langs.filter((l) => !LANGS.includes(l));
if (!LANGS.includes(DEF)) throw new Error(`manca site/i18n/${DEF}.json, la lingua di riferimento`);
/** Tipografia per lingua, applicata dalla build ai testi (i18n e articoli): chi traduce scrive spazi normali.
 *  Francese: spazio non separabile prima di : ; ? ! », dopo «, fra le migliaia e fra un numero e la sua unità. */
const NBSP = '\u00a0';
const TYPO = {
  fr: (s) => s.replace(/ (?=[:;?!»])/g, NBSP).replace(/« /g, `«${NBSP}`).replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NBSP}`)
    .replace(/([\d}]) (?=(?:%|€|W|kJ|Go|Mo|GB|MB|EUR|USD|min|km\/h|tr\/min)(?![\wÀ-ÿ]))/g, `$1${NBSP}`),
  de: (s) => s.replace(/([\d}]) (?=(?:%|€|W|kJ|GB|MB|EUR|USD|km\/h|U\/min|Min\.)(?![\wÀ-ÿ]))/g, `$1${NBSP}`),
  es: (s) => s.replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NBSP}`).replace(/([\d}]) (?=(?:%|€|W|kJ|GB|MB|EUR|USD|min|km\/h|rpm)(?![\wÀ-ÿ]))/g, `$1${NBSP}`),
};
const typo = (lang, s) => (TYPO[lang] ? TYPO[lang](s) : s);
/** Ritocchi alle date che Intl non fa: in francese il primo del mese si scrive «1er». */
const DATE_FIX = { fr: (d) => d.replace(/^1 /, '1er ') };
const mapStrings = (o, fn) => (typeof o === 'string' ? fn(o) : Array.isArray(o) ? o.map((x) => mapStrings(x, fn)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, mapStrings(v, fn)])) : o);
/** Sezioni di en.json che una lingua può non avere: senza "dev" la pagina /developers/ non esiste in quella lingua e i link vanno a quella inglese. */
const OPTIONAL = ['dev'];
/** Un testo che manca in una lingua ripiega sull'inglese (gli elenchi si prendono interi). Ogni ripiego è annotato in FALLBACKS:
 *  la build li elenca in fondo e tests/site.spec.mjs fallisce, così non restano nascosti. */
const FALLBACKS = Object.fromEntries(LANGS.map((l) => [l, []]));
function withFallback(ref, own, lang, path = '') {
  if (own === undefined) { FALLBACKS[lang].push(path); return ref; }
  if (!ref || typeof ref !== 'object' || Array.isArray(ref)) return own;
  const o = { ...own };
  for (const k of Object.keys(ref)) if (!(path === '' && OPTIONAL.includes(k) && own[k] === undefined)) o[k] = withFallback(ref[k], own?.[k], lang, path ? `${path}.${k}` : k);
  return o;
}
const T = {};
T[DEF] = mapStrings(json(join(here, `i18n/${DEF}.json`)), (s) => typo(DEF, s));
for (const l of LANGS) if (l !== DEF) T[l] = withFallback(T[DEF], mapStrings(json(join(here, `i18n/${l}.json`)), (s) => typo(l, s)), l);
/** I numeri di facts.json nei testi, scritti come li scrive la lingua della pagina. */
const fill = (s, lang = DEF) => String(s).replace(/\{(\w+)\}/g, (m, k) => (typeof facts[k] === 'number' ? facts[k].toLocaleString(T[lang].htmlLang) : m));
const tpl = Object.fromEntries(['base', 'home', 'compat', 'compare', 'legal', 'notfound', 'dev', 'blogindex', 'post'].map((n) => [n, read(join(here, `templates/${n}.html`))]));
const cssVersion = createHash('sha1').update(read(join(here, 'assets/style.css'))).digest('hex').slice(0, 8);

// ---------- utilità ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
/** {{a.b}} = testo con escape, {{{a.b}}} = HTML già pronto. Una chiave mancante è un errore, non una pagina rotta. */
function render(template, ctx) {
  return template
    .replace(/\{\{\{\s*([\w.]+)\s*\}\}\}/g, (_, k) => { const v = get(ctx, k); if (v == null) throw new Error(`manca ${k}`); return v; })
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => { const v = get(ctx, k); if (v == null) throw new Error(`manca ${k}`); return esc(v); });
}
const langPrefix = (l) => (l === DEF ? '' : `/${l}`);
const pageUrl = (l, slug = '') => `${langPrefix(l)}/${slug ? `${slug}/` : ''}`;
const abs = (path) => SITE_URL + path;

// ---------- icone (SVG semplici, 24x24, tratto) ----------
const ICONS = {
  gears: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  modes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  workouts: '<path d="M4 20V13M9 20V8M14 20v-9M19 20V4"/>',
  route: '<path d="M5 19c4 0 3-6 7-6s3-8 7-8"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
  game: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4M16 11h.01M18 14h.01"/>',
  history: '<path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/>',
  strava: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  coach: '<path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  app: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5"/><path d="M5 20h14"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
const iconBox = (name) => `<div class="ico">${svg(name)}</div>`;

// ---------- segnaposto o screenshot veri ----------
function imageSize(file) { // legge larghezza e altezza dai primi byte di PNG/JPEG/WebP
  const b = readFileSync(file);
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16);
    if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; // VP8 (con perdita)
  }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return [390, 844];
}
function shotHtml(s, t) {
  const file = ['jpg', 'png', 'webp'].map((e) => `${s.k}.${e}`).find((f) => existsSync(join(here, 'assets/shots', f)));
  const fig = file
    ? (([w, h]) => `<img src="/assets/shots/${file}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(s.c)}">`)(imageSize(join(here, 'assets/shots', file)))
    : `<div class="shot-ph" role="img" aria-label="${esc(s.c)}">${esc(t.home.shotPh)}</div>`;
  return `<figure>${fig}<figcaption>${esc(s.c)}</figcaption></figure>`;
}

/** Testi dei file in site/data/: una stringa è un nome di prodotto o di protocollo, uguale in ogni lingua; { "en": … } è un testo da tradurre.
 *  L'inglese sta nel file di dati, le altre lingue nel proprio site/i18n/<lingua>.json sotto data.<path> (path = id stabili, es. compat.tacx-fec.note,
 *  compare.rows.price.zwift). Una traduzione mancante ripiega sull'inglese e finisce in FALLBACKS.
 *  L'elenco dei dispositivi e il loro stato si leggono solo in /compatibility/: gli articoli lo collegano, non lo ripetono. */
const loc = (v, lang, path) => {
  if (!v || typeof v !== 'object') return v;
  if (lang === DEF) return v[DEF];
  const own = get(T[lang].data || {}, path);
  if (typeof own === 'string' && own) return own;
  if (!FALLBACKS[lang].includes(`data.${path}`)) FALLBACKS[lang].push(`data.${path}`);
  return v[DEF];
};
const compatRows = [...compat.trainers, ...compat.controllers, ...compat.watches];
const cName = (r, lang) => loc(r.name, lang, `compat.${r.id}.name`);
const cProtocol = (r, lang) => loc(r.protocol, lang, `compat.${r.id}.protocol`);
const cNote = (r, lang) => loc(r.note, lang, `compat.${r.id}.note`);

// ---------- markdown -> html (solo quello che usano i testi legali) ----------
function inline(s, lang) {
  const parts = String(s).split(/(`[^`]+`)/g);
  return parts.map((p, i) => {
    if (i % 2) return `<code>${esc(p.slice(1, -1))}</code>`;
    let h = esc(p);
    h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, href) => {
      const m = href.match(/^(privacy|terms|account-deletion|licenses|trademarks)\.\w+\.md$/);
      if (m && !cfg.legalPages.includes(m[1])) return text; // pagina non pubblicata (account spenti): resta il testo, senza collegamento
      if (m) return `<a href="${pageUrl(lang, m[1])}">${text}</a>`;
      // Un link interno scritto per la lingua dell'articolo (/fr/blog/…/) a una pagina che in quella lingua non esiste va alla versione inglese,
      // con hreflang e la dicitura «(in inglese)» dopo il link: chi traduce scrive sempre il link nella propria lingua, e quando la pagina
      // viene tradotta il link si aggiorna da solo.
      const int = href.match(/^\/(?:([a-z]{2})\/)?((?:[\w-]+\/)*)(#.*)?$/);
      if (int && cfg.langs.includes(int[1]) && int[1] !== DEF) {
        const pslug = int[2].replace(/\/$/, '');
        if (!PAGES[int[1]]?.has(pslug) && PAGES[DEF].has(pslug)) return `<a href="${pageUrl(DEF, pslug)}${int[3] || ''}" hreflang="${DEF}">${text}</a> (${esc(T[lang].x.inEnglish)})`;
      }
      return `<a href="${href}"${/^https?:/.test(href) ? ' rel="noopener"' : ''}>${text}</a>`;
    });
    return h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*]+)\*/g, '$1<em>$2</em>');
  }).join('');
}
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function md(src, lang) {
  const lines = src.replace(/\r/g, '').split('\n');
  const html = []; let title = ''; let i = 0;
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^!\[([^\]]*)\]\(shot:([\w-]+)\)\s*$/))) { // ![didascalia](shot:nome): screenshot a due righe di testo, per lingua
      html.push(`<figure class="post-shot"><div class="phone">${shotImg(m[2], lang, m[1])}</div><figcaption>${esc(m[1])}</figcaption></figure>`); i++;
    } else if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      const n = m[1].length; if (n === 1 && !title) title = m[2];
      html.push(`<h${n} id="${slug(m[2])}">${inline(m[2], lang)}</h${n}>`); i++;
    } else if (/^---+\s*$/.test(l)) { html.push('<hr>'); i++; }
    else if (l.startsWith('>')) {
      const q = []; while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^>\s?/, ''));
      html.push(`<blockquote><p>${inline(q.join(' '), lang)}</p></blockquote>`);
    } else if (l.startsWith('|')) {
      const rows = []; while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const head = cells(rows[0]); const body = rows.slice(2).map(cells);
      html.push(`<div class="tablewrap" tabindex="0"><table><thead><tr>${head.map((c) => `<th>${inline(c, lang)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c, lang)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (/^[-*]\s+/.test(l) || /^\d+\.\s+/.test(l)) {
      const ordered = /^\d+\./.test(l); const re = ordered ? /^\d+\.\s+/ : /^[-*]\s+/; const items = [];
      while (i < lines.length && re.test(lines[i])) {
        let t = lines[i++].replace(re, '');
        while (i < lines.length && lines[i].trim() && /^\s+\S/.test(lines[i]) && !re.test(lines[i])) t += ' ' + lines[i++].trim();
        items.push(`<li>${inline(t, lang)}</li>`);
      }
      html.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
    } else {
      const p = []; while (i < lines.length && lines[i].trim() && !/^(#|>|\||---|[-*]\s|\d+\.\s)/.test(lines[i])) p.push(lines[i++].trim());
      html.push(`<p>${inline(p.join(' '), lang)}</p>`);
    }
  }
  return { html: html.join('\n'), title };
}


// ---------- blog: site/blog/<slug>.<lang>.md con intestazione "chiave: valore" tra due righe ---
const HAS_WORKOUT_PLAN = existsSync(join(repo, 'js/games/kit/workout-plan.js'));
const docsGames = existsSync(join(repo, 'docs/games')) ? readdirSync(join(repo, 'docs/games')).filter((f) => f.endsWith('.md')) : [];
const readTime = (text) => Math.max(1, Math.round(text.split(/\s+/).length / 200));
function parsePost(file) {
  const raw = read(file).replace(/\r/g, '');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: manca l'intestazione`);
  const meta = Object.fromEntries(m[1].split('\n').map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  return { meta, body: m[2] };
}
/** La tipografia della lingua su titolo, descrizione e testo di un articolo; il codice fra apici inversi resta com'è. */
const typoPost = (lang, p) => ({ ...p, meta: { ...p.meta, title: typo(lang, p.meta.title), description: typo(lang, p.meta.description) }, body: p.body.split(/(`[^`\n]+`)/g).map((x, i) => (i % 2 ? x : typo(lang, x))).join('') });
const blogDir = join(here, 'blog');
const POSTS = {}; // lang -> [{ slug, meta, body }] dal più recente
for (const lang of LANGS) {
  POSTS[lang] = existsSync(blogDir) ? readdirSync(blogDir).filter((f) => f.endsWith(`.${lang}.md`)).map((f) => ({ slug: f.replace(`.${lang}.md`, ''), ...typoPost(lang, parsePost(join(blogDir, f))) })) : [];
  POSTS[lang].sort((a, b) => b.meta.date.localeCompare(a.meta.date) || Number(a.meta.order || 99) - Number(b.meta.order || 99));
}
// Un articolo esiste in una lingua solo se c'è il suo file: niente pagine segnaposto e niente testo inglese sotto /fr/.
for (const f of existsSync(blogDir) ? readdirSync(blogDir).filter((x) => x.endsWith('.md')) : []) {
  const l = f.match(/\.([a-z]{2})\.md$/)?.[1];
  if (!cfg.langs.includes(l)) throw new Error(`site/blog/${f}: "${l}" non è fra le lingue di config.json`);
}

// ---------- quali pagine esistono in quale lingua ----------
// Home, compatibilità e confronto esistono in ogni lingua. /developers/ dove i testi hanno "dev", il blog dove c'è almeno un articolo,
// ogni articolo dove c'è il suo file, le pagine legali dove c'è docs/legal/<pagina>.<lingua>.md.
// Da qui vengono hreflang, sitemap, menu delle lingue e la destinazione di ogni link interno.
const hasLegal = (p, l) => existsSync(join(repo, `docs/legal/${p}.${l}.md`));
const PAGES = Object.fromEntries(LANGS.map((l) => [l, new Set(['', 'compatibility', 'compare',
  ...(T[l].dev ? ['developers'] : []),
  ...(POSTS[l].length ? ['blog', ...POSTS[l].map((p) => `blog/${p.slug}`)] : []),
  ...cfg.legalPages.filter((p) => hasLegal(p, l))])]));
const langsOf = (pslug) => LANGS.filter((l) => PAGES[l].has(pslug));
/** Dove porta un link a una pagina da una pagina in `lang`: alla propria lingua se esiste, altrimenti alla versione inglese.
 *  attrs e mark servono a dirlo: hreflang sul link e l'etichetta «EN» (con il testo per i lettori di schermo). */
function linkTo(lang, pslug) {
  const own = PAGES[lang].has(pslug); const l = own ? lang : DEF;
  if (!PAGES[l].has(pslug)) throw new Error(`${lang}: la pagina "${pslug}" non esiste né in ${lang} né in ${DEF}`);
  return { href: pageUrl(l, pslug), lang: l, attrs: own ? '' : ` hreflang="${DEF}"`, mark: own ? '' : ` <span class="xl"><span aria-hidden="true">${DEF.toUpperCase()}</span><span class="sr"> (${esc(T[lang].x.inEnglish)})</span></span>` };
}
const isGuide = (p) => p.meta.kind === 'guide';
const lastmodOf = (p) => p.meta.updated || p.meta.date;
/** Il titolo «## Questions» / «## Domande»… (blog.faqHeading nei testi della lingua) seguito da «### domanda» + risposta è una vera sezione FAQ:
 *  ne escono i dati strutturati FAQPage. Si parte dall'HTML dell'articolo, così domande e risposte sono parola per parola quelle in pagina. */
function faqFrom(html, lang) {
  const m = html.match(new RegExp(`<h2 id="${slug(T[lang].blog.faqHeading)}">[\\s\\S]*?(?=<h2 |$)`));
  if (!m) return [];
  return [...m[0].matchAll(/<h3 id="[^"]*">([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3 |$)/g)].map(([, q, a]) => ({ q: textOf(q), a: textOf(a) })).filter((x) => x.q && x.a);
}
function guideLinks(lang, except = '') {
  const items = POSTS[lang].filter((p) => isGuide(p) && p.slug !== except).map((p) => [pageUrl(lang, `blog/${p.slug}`), p.meta.title]);
  if (except !== 'compare') items.push([pageUrl(lang, 'compare'), T[lang].compare.link]); // la pagina di confronto chiude l'elenco
  return items.length ? `<ul class="guide-links">${items.map(([href, text]) => `<li><a href="${href}">${esc(text)}</a></li>`).join('')}</ul>` : '';
}
/** Gli articoli che in questa lingua non ci sono: l'indice del blog li elenca con il titolo inglese, il link alla versione inglese e la dicitura. */
function untranslated(lang) {
  if (lang === DEF) return '';
  const rest = POSTS[DEF].filter((p) => !PAGES[lang].has(`blog/${p.slug}`));
  if (!rest.length) return '';
  return `<h2>${esc(T[lang].blog.onlyEnTitle)}</h2>\n<ul class="guide-links">${rest.map((p) => `<li><a href="${pageUrl(DEF, `blog/${p.slug}`)}" hreflang="${DEF}" lang="${T[DEF].htmlLang}">${esc(p.meta.title)}</a></li>`).join('')}</ul>`;
}
/** Date scritte come le scrive la lingua («3 décembre 2026», «3. Dezember 2026»); in francese il primo del mese è «1er». */
const fmtDate = (iso, lang) => { const d = new Date(iso + 'T12:00:00Z').toLocaleDateString(T[lang].htmlLang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); return DATE_FIX[lang] ? DATE_FIX[lang](d) : d; };
function blogCards(lang, n = 99) {
  return POSTS[lang].slice(0, n).map((p) => `<li><a class="card" href="${pageUrl(lang, `blog/${p.slug}`)}"><time datetime="${p.meta.date}">${esc(fmtDate(p.meta.date, lang))}</time><h3>${esc(p.meta.title)}</h3><p>${esc(p.meta.description)}</p><span class="more">${esc(T[lang].blog.read)} · ${readTime(p.body)} ${esc(T[lang].blog.minutes)}</span></a></li>`).join('');
}

// ---------- contesto comune di una pagina ----------
const written = []; // { path, url, alternates, index }
function ctxFor(lang, extra) {
  const t = T[lang];
  const androidLive = cfg.playStoreLive;
  const releases = `${cfg.github}/releases`;
  return {
    ...t, ...extra,
    htmlLang: t.htmlLang, cssVersion,
    // contatore di visite senza cookie (GoatCounter): solo se configurato in config.json
    analytics: cfg.goatcounter ? `<script data-goatcounter="${cfg.goatcounter}" async src="https://gc.zgo.at/count.js"></script>` : '',
    verification: [['google-site-verification', cfg.searchVerification?.google], ['msvalidate.01', cfg.searchVerification?.bing]]
      .filter(([, v]) => v).map(([n, v]) => `<meta name="${n}" content="${esc(v)}">`).join('\n'),
    homeUrl: pageUrl(lang), compatUrl: pageUrl(lang, 'compatibility'), compareUrl: pageUrl(lang, 'compare'), appUrl: cfg.appPath,
    // blog e /developers/ possono non esistere in questa lingua: il link va alla versione inglese, con hreflang e l'etichetta «EN»
    blogUrl: linkTo(lang, 'blog').href, blogLang: linkTo(lang, 'blog').attrs, blogMark: linkTo(lang, 'blog').mark,
    devUrl: linkTo(lang, 'developers').href, devLang: linkTo(lang, 'developers').attrs, devMark: linkTo(lang, 'developers').mark,
    // il feed RSS c'è solo dove c'è un blog in questa lingua
    feedUrl: `${pageUrl(lang, 'blog')}feed.xml`,
    footRss: PAGES[lang].has('blog') ? `<li><a href="${pageUrl(lang, 'blog')}feed.xml">${esc(t.footer.rss)}</a></li>` : '',
    github: cfg.github, issues: cfg.contactIssues,
    androidUrl: androidLive ? cfg.playStore : cfg.apk,
    androidNote: androidLive
      ? `<a href="${esc(cfg.apk)}" rel="noopener">${esc(t.cta.apk)}</a>`
      : `${esc(t.cta.soon)} · <a href="${esc(releases)}" rel="noopener">${esc(t.cta.apk)}</a>`,
    ogImage: abs('/assets/og.png'), ogAlt: t.og.alt,
    icon: Object.fromEntries(['app', 'download', 'code'].map((n) => [n, svg(n)])),
    legalLinks: cfg.legalPages.map((p) => { const to = linkTo(lang, p); return `<li><a href="${to.href}"${to.attrs}>${esc(t.legalNames[p])}${to.mark}</a></li>`; }).join(''),
  };
}

// Content-Security-Policy: solo ciò che il sito usa davvero (stile e font propri, GoatCounter se configurato, nessuna richiesta ad altri).
// Lo script in linea del modello è ammesso per hash, calcolato su ogni pagina.
function withCsp(html) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  const gc = cfg.goatcounter ? new URL(cfg.goatcounter).origin : '';
  const policy = [
    "default-src 'none'",
    `script-src 'self' ${hashes.join(' ')}${gc ? ' https://gc.zgo.at' : ''}`.trim(),
    "style-src 'self' 'unsafe-inline'", // gli attributi style="" del modello
    `img-src 'self' data:${gc ? ` ${gc}` : ''}`,
    "font-src 'self'",
    gc ? `connect-src ${gc}` : "connect-src 'none'",
    "base-uri 'self'", "form-action 'none'", "object-src 'none'",
  ].join('; ');
  return html.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${policy}">`);
}

/** Il menu delle lingue: un <details> (si apre con tastiera, tocco e mouse, senza JavaScript) con tutte le lingue del sito.
 *  Ogni voce porta alla stessa pagina in quella lingua se esiste, altrimenti alla home di quella lingua; la lingua corrente ha aria-current. */
function langMenu(lang, pslug, langsAvailable) {
  const t = T[lang];
  const items = LANGS.map((l) => `<li><a href="${pageUrl(l, langsAvailable.includes(l) ? pslug : '')}" hreflang="${l}" lang="${T[l].htmlLang}"${l === lang ? ' aria-current="true"' : ''}>${esc(T[l].langName)}</a></li>`).join('');
  // il nome del pulsante contiene la sigla che si vede (chi usa i comandi vocali dice quello che legge) e il nome per esteso della lingua
  return `<details class="langs"><summary aria-label="${esc(t.nav.lang)} ${lang.toUpperCase()} – ${esc(t.langName)}">${lang.toUpperCase()}</summary><ul>${items}</ul></details>`;
}

/** Una pagina. langsAvailable = le lingue in cui questa pagina esiste davvero (da PAGES): solo quelle finiscono in hreflang, og:locale:alternate e sitemap,
 *  più x-default verso l'inglese. La canonical è sempre l'indirizzo della pagina stessa. */
function writePage({ lang, slug: pslug = '', tplName, extra, title, description, jsonld = '', index = true, langsAvailable = langsOf(pslug), file, ogType = 'website', lastmod = '', headExtra = '' }) {
  const t = T[lang];
  const path = pageUrl(lang, pslug);
  if (!file && !langsAvailable.includes(lang)) throw new Error(`${path}: la pagina non è fra quelle previste per ${lang}`);
  const alternates = langsAvailable.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(pageUrl(l, pslug))}">`);
  if (langsAvailable.includes(DEF)) alternates.push(`<link rel="alternate" hreflang="x-default" href="${abs(pageUrl(DEF, pslug))}">`);
  const langLinks = langMenu(lang, pslug, file ? [] : langsAvailable);
  const body = render(tpl[tplName], { ...ctxFor(lang, extra) });
  const ctx = {
    ...ctxFor(lang, extra), title, description, content: body,
    robots: index ? 'index, follow' : 'noindex, follow',
    canonical: abs(path), alternates: alternates.join('\n'), langLinks,
    ogLocaleAlt: langsAvailable.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${T[l].ogLocale}">`).join('\n'),
    compatCurrent: pslug === 'compatibility' ? ' aria-current="page"' : '',
    blogCurrent: pslug.startsWith('blog') ? ' aria-current="page"' : '', devCurrent: pslug === 'developers' ? ' aria-current="page"' : '',
    jsonld, csp: '<!--CSP-->', ogType, headExtra,
  };
  const outFile = file || join(out, path, 'index.html');
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, withCsp(render(tpl.base, ctx)));
  if (!file) written.push({ path, lang, alternates: langsAvailable.map((l) => [l, pageUrl(l, pslug)]), index, lastmod });
}

// Data dell'ultima modifica dai commit (per lastmod della sitemap); senza git resta vuota e il campo si omette.
function gitDate(paths) {
  try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...paths], { cwd: repo, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; }
}

// ---------- costruzione ----------
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true });
// icone alla radice del dominio: Google e i browser cercano /favicon.ico e /apple-touch-icon.png lì
for (const f of ['favicon.ico', 'apple-touch-icon.png']) cpSync(join(here, f), join(out, f));

// profilo altimetrico della pagina: cinque "tappe" = cinque sezioni
const ROUTE = [[0, 128], [60, 124], [120, 116], [180, 120], [240, 100], [300, 108], [360, 84], [420, 96], [480, 70], [540, 88], [600, 60], [660, 78], [720, 52], [780, 70], [840, 44], [900, 66], [960, 36], [1020, 48], [1080, 18], [1140, 40], [1200, 34]];
const STOPS = [2, 6, 10, 14, 18]; // indici dei punti con la bandierina
const routeSvg = (() => {
  const line = ROUTE.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const flags = STOPS.map((i) => { const [x, y] = ROUTE[i]; return `<line x1="${x}" y1="${y}" x2="${x}" y2="150" class="drop"/><circle cx="${x}" cy="${y}" r="7" class="dot"/>`; }).join('');
  return `<svg viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" class="hatch"/></pattern></defs><path d="${line} L1200 150 L0 150 Z" fill="url(#hatch)"/><path d="${line}" class="line" pathLength="1"/>${flags}</svg>`;
})();
const pad2 = (n) => String(n).padStart(2, '0');
/** Lo screenshot di una schermata nella lingua della pagina; se non c'è, quello inglese (il testo alternativo e la didascalia restano nella lingua della pagina). */
function shotFile(key, lang) {
  const file = [`${key}-${lang}.webp`, `${key}-${DEF}.webp`, `${key}.webp`].find((f) => existsSync(join(here, 'assets/shots', f)));
  if (!file) throw new Error(`manca lo screenshot ${key}`);
  return file;
}
function shotImg(key, lang, alt, { eager = false } = {}) {
  const file = shotFile(key, lang);
  const [w, h] = imageSize(join(here, 'assets/shots', file));
  return `<img src="/assets/shots/${file}" width="${w}" height="${h}" alt="${esc(alt)}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
}

/** SoftwareApplication: gratis, web + Android, categoria, licenza, elenco delle funzioni. Una sola definizione per home, compatibilità, confronto e guide.
 *  Il nome è «Spindro» e basta: altri prodotti e account si chiamano così, quindi categoria, descrizione breve, licenza e repository dicono di quale si parla.
 *  featureList viene da app.features dei testi (gli stessi elenchi che si leggono nella pagina di confronto e in llms-full.txt). */
const appFeatures = (lang) => T[lang].app.features.map((x) => fill(x, lang));
/** Limiti, usi adatti e nota sull'hardware: gli stessi testi per la pagina di confronto e per llms-full.txt. I rulli verificati vengono da compatibility.json. */
const verifiedNames = (lang) => compat.trainers.filter((r) => r.status === 'verified').map((r) => `${cName(r, lang)}${r.brand ? ` (${r.brand})` : ''}`).join(', ');
const appLimits = (lang) => [...T[lang].app.limits.map((x) => fill(x, lang).replace('{verified}', verifiedNames(lang))), ...(cfg.playStoreLive ? [] : [T[lang].app.limitNoPlay])];
const appUses = (lang) => T[lang].app.uses.map((x) => fill(x, lang));
const orgRef = () => ({ '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: 'Spindro', url: `${SITE_URL}/` });
const appLd = (lang, description) => ({
  '@context': 'https://schema.org', '@type': 'SoftwareApplication', '@id': `${SITE_URL}/#app`, name: 'Spindro', alternateName: ['Spindro: Smart Trainer Cycling', 'Spindro.fit'],
  description, disambiguatingDescription: T[lang].app.disambiguation,
  applicationCategory: 'SportsApplication', operatingSystem: 'Web (Chrome, Edge), Android',
  url: `${SITE_URL}/`, downloadUrl: cfg.apk, inLanguage: APP_LANGS, isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  featureList: appFeatures(lang),
  image: abs('/assets/og.png'), sameAs: [cfg.github], license: 'https://www.gnu.org/licenses/agpl-3.0.html', publisher: orgRef(),
});
/** Il nome del sito e il logo per i motori di ricerca ("Spindro" invece del dominio, il logo accanto al risultato). Solo sulle home. */
const siteLd = (lang) => ({ '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'Spindro', alternateName: ['Spindro.fit', 'spindro.fit'], url: `${SITE_URL}/`, inLanguage: lang, publisher: { '@id': `${SITE_URL}/#org` } });
const orgLd = (lang) => ({ '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: 'Spindro', url: `${SITE_URL}/`, disambiguatingDescription: T[lang].app.disambiguation, logo: { '@type': 'ImageObject', url: abs('/assets/logo-512.png'), width: 512, height: 512 }, sameAs: [cfg.github] });
const ldTag = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
/** Testo visibile di un pezzo di HTML già generato: senza tag, con le entità riportate ai caratteri. */
const textOf = (h) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** Un «## titolo» seguito subito da un elenco numerato è una procedura: ne escono i dati strutturati HowTo.
 *  Si parte dall'HTML dell'articolo (lo stesso <h2> e lo stesso <ol> che si leggono in pagina), così i passi non possono divergere dal testo. */
const howToFrom = (html) => [...html.matchAll(/<h2 id="([^"]+)">((?:(?!<\/h2>)[\s\S])*)<\/h2>\n<ol>([\s\S]*?)<\/ol>/g)]
  .map(([, id, name, items]) => ({ id, name: textOf(name), steps: [...items.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1])) })).filter((h) => h.steps.length > 1);
const howToLd = (h, lang, url, title) => ({ '@context': 'https://schema.org', '@type': 'HowTo', name: `${title} – ${h.name}`, inLanguage: lang, url: `${url}#${h.id}`,
  step: h.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })) });
/** Pagina di confronto: testi di compare.json e di compare.* nella lingua chiesta, con i numeri di facts.json e i rulli verificati di compatibility.json.
 *  Gli stessi valori vanno nella pagina, nei dati strutturati e in llms-full.txt. La data mostrata è la più vecchia fra quelle delle celle. */
const cfill = (s, lang) => fill(s, lang).replace('{verified}', verifiedNames(lang));
const compareFor = (lang) => ({
  checked: [...compare.rows.flatMap((r) => Object.values(r.cells)), ...compare.others].map((c) => c.checked).sort()[0],
  rows: compare.rows.map((r) => ({ id: r.id, label: loc(r.label, lang, `compare.rows.${r.id}.label`), cells: compare.products.map((p) => ({ product: p.name, value: cfill(loc(r.cells[p.id].value, lang, `compare.rows.${r.id}.${p.id}`), lang), sources: r.cells[p.id].sources })) })),
  others: compare.others.map((o) => ({ name: o.name, url: o.url, text: cfill(loc(o.text, lang, `compare.others.${o.id}`), lang), sources: o.sources })),
  short: T[lang].compare.short.map((x) => cfill(x, lang)), loses: T[lang].compare.loses.map((x) => cfill(x, lang)), wins: T[lang].compare.wins.map((x) => cfill(x, lang)),
  faq: T[lang].compare.faq.map((f) => ({ q: cfill(f.q, lang), a: cfill(f.a, lang) })),
});
/** Testo dei link alle fonti: l'etichetta scritta nei dati oppure il nome del sito; due fonti dello stesso sito nella stessa cella si numerano. */
const sourceLabels = (sources) => {
  const names = sources.map((s) => s.label || new URL(s.url).hostname.replace(/^www\./, ''));
  return sources.map((s, i) => [s.url, names.filter((n) => n === names[i]).length > 1 ? `${names[i]} (${names.slice(0, i + 1).filter((n) => n === names[i]).length})` : names[i]]);
};
const faqLd = (faq, lang) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });

for (const lang of LANGS) {
  const t = T[lang]; const h = t.home;
  const ld = appLd(lang, h.description);
  writePage({
    lang, tplName: 'home', title: h.title, description: h.description,
    lastmod: gitDate(['site/i18n', 'site/templates/home.html']),
    jsonld: ldTag(siteLd(lang)) + ldTag(orgLd(lang)) + ldTag(ld) + ldTag(faqLd(h.faq.map((f) => ({ q: f.q, a: f.a })), lang)),
    extra: (() => {
      const bib = (i) => `<p class="bib"><span>${esc(h.stageWord)}</span><b>${pad2(i + 1)}</b></p>`;
      const stage = (i, flip) => {
        const st = h.stages[i];
        return `<section class="stage${flip ? ' flip' : ''}" id="${st.id}"><div class="wrap stage-grid"><div class="stage-copy">${bib(i)}<h2>${esc(st.title)}</h2><p class="lead">${esc(st.text)}</p><dl class="roadbook">${st.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div><figure class="stage-shot"><div class="phone">${shotImg(st.img, lang, st.alt)}</div></figure></div></section>`;
      };
      const gameShots = ['game-strike', 'game-horde', 'game-gruppetto', 'game-racer', 'game-planata', 'game-mattoni'];
      return {
        heroImg: shotImg('home', lang, h.heroAlt, { eager: true }),
        routeSvg,
        routeLinks: h.stages.map((st, i) => `<li><a href="#${st.id}"><span>${pad2(i + 1)}</span>${esc(st.nav)}</a></li>`).join(''),
        stageConnect: stage(0, false), stageTrain: stage(1, true), stageRecord: stage(3, false),
        bibPlay: bib(2), playTitle: h.stages[2].title, playText: h.stages[2].text,
        bibOwn: bib(4), ownTitle: h.stages[4].title,
        games: h.games.map(([name, text], i) => `<li><figure><div class="phone">${shotImg(gameShots[i], lang, h.gamesAlt[i])}</div><figcaption><b>${esc(name)}</b><span>${esc(text)}</span></figcaption></figure></li>`).join(''),
        gamesFollow: HAS_WORKOUT_PLAN ? ` ${h.gamesFollow}` : '',
        devPoints: h.devPoints.map((p) => `<li>${esc(p)}</li>`).join(''),
        blogCards: blogCards(lang, 3),
        ownPoints: h.ownPoints.map((p) => `<li>${esc(p)}</li>`).join(''),
        compatRows: h.compatRows.map(([name, what, st, label]) => `<tr><th scope="row">${esc(name)}<small>${esc(what)}</small></th><td><span class="chip ${st}">${esc(label)}</span></td></tr>`).join(''),
        guideLinks: guideLinks(lang),
        faq: h.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join(''),
      };
    })(),
  });

  // compatibilità
  const c = t.compat;
  const table = (rows) => `<div class="tablewrap" tabindex="0"><table class="ctable"><thead><tr><th scope="col">${esc(c.cols.device)}</th><th scope="col">${esc(c.cols.protocol)}</th><th scope="col">${esc(c.cols.status)}</th><th scope="col">${esc(c.cols.note)}</th></tr></thead><tbody>${rows.map((r) => {
    const reports = r.reports ? ` (${r.reports})` : '';
    return `<tr><td data-l="${esc(c.cols.device)}"><strong>${esc(cName(r, lang))}</strong>${r.brand ? `<span class="brand">${esc(r.brand)}</span>` : ''}</td><td data-l="${esc(c.cols.protocol)}">${esc(cProtocol(r, lang))}</td><td data-l="${esc(c.cols.status)}"><span class="badge ${r.status}">${esc(c.status[r.status])}${reports}</span></td><td data-l="${esc(c.cols.note)}">${esc(cNote(r, lang))}</td></tr>`;
  }).join('')}</tbody></table></div>`;
  writePage({
    lang, slug: 'compatibility', tplName: 'compat', title: c.title, description: c.description,
    lastmod: gitDate(['site/data/compatibility.json', 'site/templates/compat.html', 'site/i18n']), jsonld: ldTag(appLd(lang, t.home.description)),
    extra: {
      guideLinks: guideLinks(lang),
      protocolsUrl: linkTo(lang, 'blog/which-smart-trainers-work-with-spindro').href, // la guida ai protocolli esiste in ogni lingua del sito
      connectRows: c.connect.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(''),
      connectDoc: `${cfg.github}/blob/main/docs/connecting-devices.md`,
      reportUrl: trainerReportUrl,
      legend: ['verified', 'partial', 'expected', 'reported'].map((k) => `<li><span class="badge ${k}">${esc(c.status[k])}</span> ${esc(c.statusDesc[k])}</li>`).join(''),
      tableTrainers: table(compat.trainers), tableControllers: table(compat.controllers), tableWatches: table(compat.watches),
    },
  });

  // confronto con le altre app: tabella da data/compare.json (fonti e data in ogni cella), elenchi e domande dai testi
  const v = t.compare; const cmp = compareFor(lang);
  const srcHtml = (sources) => `<small class="src">${esc(sources.length > 1 ? v.sources : v.source)}: ${sourceLabels(sources).map(([url, label]) => `<a href="${esc(url)}" rel="noopener">${esc(label)}</a>`).join(', ')}</small>`;
  const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join('');
  const compareUrl = abs(pageUrl(lang, 'compare'));
  writePage({
    lang, slug: 'compare', tplName: 'compare', title: v.title, description: v.description,
    lastmod: [gitDate(['site/data/compare.json', 'site/templates/compare.html', 'site/i18n']), cmp.checked].sort().pop(),
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: v.h1, description: v.description, url: compareUrl, inLanguage: lang, about: { '@id': `${SITE_URL}/#app` },
        lastReviewed: cmp.checked, reviewedBy: orgRef(), publisher: orgRef(), mentions: [...compare.products.filter((p) => p.id !== 'spindro'), ...compare.others].map((p) => ({ '@type': 'Thing', name: p.name, url: p.url })) },
      appLd(lang, t.home.description), faqLd(cmp.faq, lang),
    ].map(ldTag).join(''),
    extra: {
      checkedLine: esc(v.checked).replace('{date}', `<time datetime="${cmp.checked}">${esc(fmtDate(cmp.checked, lang))}</time>`),
      short: li(cmp.short), loses: li(cmp.loses), wins: li(cmp.wins),
      table: `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(v.tableLabel)}"><table class="vs"><thead><tr><th scope="col">${esc(v.topic)}</th>${compare.products.map((p) => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${cmp.rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th>${r.cells.map((c) => `<td>${esc(c.value)}${srcHtml(c.sources)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
      hardware: fill(t.app.hardware, lang),
      features: li(appFeatures(lang)), limits: li(appLimits(lang)), uses: li(appUses(lang)),
      others: cmp.others.map((o) => `<li><strong><a href="${esc(o.url)}" rel="noopener">${esc(o.name)}</a></strong> ${esc(o.text)}${srcHtml(o.sources)}</li>`).join(''),
      faq: cmp.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join(''),
      guideLinks: guideLinks(lang, 'compare'),
    },
  });
}

// pagine legali da docs/legal/*.md: una pagina esiste solo nelle lingue che hanno il documento (oggi en e it).
// Nelle altre lingue il piè di pagina porta alla versione inglese, con l'etichetta «EN»: nessuna copia del testo inglese sotto /fr/.
const legalWarnings = [];
for (const lang of LANGS) {
  const t = T[lang];
  for (const p of cfg.legalPages.filter((x) => PAGES[lang].has(x))) {
    const contentLang = lang;
    const src = read(join(repo, `docs/legal/${p}.${contentLang}.md`));
    const { html, title } = md(src, lang);
    const placeholders = [...new Set(src.match(/\[[A-ZÀ-Ü][A-ZÀ-Ü0-9 .…\/-]{2,}\](?!\()/g) || [])];
    const draft = placeholders.length > 0 || /DRAFT|BOZZA/.test(src);
    if (draft && lang === DEF) legalWarnings.push(`${p}: ${placeholders.join(' ') || 'bozza'}`);
    writePage({
      lang, slug: p, tplName: 'legal', title: t.legal.title.replace('{title}', title), description: t.legal.description.replace('{title}', title),
      index: !draft, lastmod: gitDate([`docs/legal/${p}.${contentLang}.md`]),
      extra: { body: html, contentLang, draftNote: draft ? `<blockquote><p>${esc(t.legal.draft)}</p></blockquote>` : '' },
    });
  }
}


// ---------- sviluppatori ----------
// Le guide vivono nel repository (docs/games/*.md); i link ci sono solo per i file che esistono davvero.
const DEV_COMMANDS = ['git clone https://github.com/C1aud1o/Spindro.git && cd Spindro', 'git checkout -b game/mygame beta', 'npm ci', 'npm run dev', '# then open  http://127.0.0.1:5173/index.html?game=tempo&demo=1', '', 'mkdir js/games/mygame', 'cp js/games/template/tempo.js js/games/mygame/index.js', '# add one line to js/games/registry.js, add games.mygame.* to the 5 locale files', '', 'npm run game:check -- mygame'].join('\n');
for (const lang of langsOf('developers')) {
  const d = T[lang].dev;
  const ghBlob = (f) => `${cfg.github}/blob/main/${f}`;
  const DOCS = [['CREATE-A-GAME.md', d.docsGuide], ['API.md', d.docsApi], ['DESIGN-RULES.md', d.docsRules]];
  const docLinks = DOCS.filter(([f]) => existsSync(join(repo, 'docs/games', f))).map(([f, label], i) => `<a class="btn${i ? '' : ' primary'}" href="${ghBlob(`docs/games/${f}`)}" rel="noopener">${esc(label)}</a>`);
  writePage({
    lang, slug: 'developers', tplName: 'dev', title: d.title, description: d.description, lastmod: gitDate(['site/templates/dev.html', 'site/i18n']),
    jsonld: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'TechArticle', headline: d.h1, description: d.description, inLanguage: lang, url: abs(pageUrl(lang, 'developers')), publisher: { '@type': 'Organization', name: 'Spindro', url: SITE_URL } }).replace(/</g, '\\u003c')}</script>`,
    extra: {
      kit: d.kit.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(''),
      rules: d.rules.map((r) => `<li>${esc(r)}</li>`).join(''),
      three: d.three.map((r) => `<li>${esc(r)}</li>`).join(''),
      ship: d.ship.map((r) => `<li>${esc(r)}</li>`).join(''),
      commands: esc(DEV_COMMANDS),
      docLinks: docLinks.join(''),
      tempoShot: shotImg('tempo-menu', lang, d.tempoAlt),
    },
  });
}

// ---------- blog ----------
// Indice, articoli e feed RSS solo nelle lingue che hanno almeno un articolo. Un articolo senza file in una lingua non viene costruito in quella lingua.
for (const lang of langsOf('blog')) {
  const t = T[lang]; const b = t.blog;
  const feedHref = `${pageUrl(lang, 'blog')}feed.xml`;
  const feedLink = `<link rel="alternate" type="application/rss+xml" title="Spindro: ${esc(b.h1)} (${lang})" href="${feedHref}">`;
  writePage({ lang, slug: 'blog', tplName: 'blogindex', title: b.title, description: b.description, jsonld: feedLink, lastmod: POSTS[lang].map(lastmodOf).sort().pop() || '', extra: { cards: blogCards(lang), guideLinks: guideLinks(lang), untranslated: untranslated(lang) } });
  for (const post of POSTS[lang]) {
    const m = post.meta; const url = abs(pageUrl(lang, `blog/${post.slug}`));
    const { html } = md(post.body, lang);
    const others = POSTS[lang].filter((x) => x.slug !== post.slug);
    const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: m.title, description: m.description, datePublished: m.date, dateModified: lastmodOf(post), inLanguage: lang,
      author: { '@type': 'Organization', name: 'Spindro', url: SITE_URL }, publisher: { '@type': 'Organization', name: 'Spindro', url: SITE_URL, logo: { '@type': 'ImageObject', url: abs('/assets/og.png') } },
      mainEntityOfPage: url, image: abs(`/assets/shots/${shotFile(m.image, lang)}`), ...(isGuide(post) ? { about: { '@id': `${SITE_URL}/#app` } } : {}) };
    const faq = faqFrom(html, lang);
    // le guide parlano di un'app: la descrivono anche come SoftwareApplication (gratis, sistemi operativi, categoria); la FAQ solo se la pagina ne ha una vera
    const ldAll = [ld, ...(isGuide(post) ? [appLd(lang, T[lang].home.description)] : []), ...(faq.length ? [faqLd(faq, lang)] : []), ...howToFrom(html).map((h) => howToLd(h, lang, url, m.title))].map(ldTag).join('');
    writePage({
      lang, slug: `blog/${post.slug}`, tplName: 'post', title: `${m.title} | Spindro`, description: m.description, ogType: 'article', lastmod: lastmodOf(post),
      headExtra: `<meta property="article:published_time" content="${m.date}">\n<meta property="article:modified_time" content="${lastmodOf(post)}">`,
      jsonld: feedLink + ldAll,
      extra: { postTitle: m.title, postDate: m.date, postDateText: fmtDate(m.date, lang), postRead: `${readTime(post.body)} ${b.minutes}`, postBody: html, moreCards: others.length ? `<h2>${esc(b.more)}</h2><ul class="cards">${blogCards(lang).split('</li>').filter(Boolean).filter((c) => !c.includes(`/blog/${post.slug}/`)).map((c) => c + '</li>').join('')}</ul>` : '' },
    });
  }
  // feed RSS 2.0
  const items = POSTS[lang].map((p) => `    <item>\n      <title>${esc(p.meta.title)}</title>\n      <link>${abs(pageUrl(lang, `blog/${p.slug}`))}</link>\n      <guid isPermaLink="true">${abs(pageUrl(lang, `blog/${p.slug}`))}</guid>\n      <pubDate>${new Date(p.meta.date + 'T12:00:00Z').toUTCString()}</pubDate>\n      <description>${esc(p.meta.description)}</description>\n    </item>`).join('\n');
  const feed = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>Spindro: ${esc(b.h1)}</title>\n    <link>${abs(pageUrl(lang, 'blog'))}</link>\n    <description>${esc(b.description)}</description>\n    <language>${T[lang].htmlLang}</language>\n    <atom:link href="${abs(feedHref)}" rel="self" type="application/rss+xml"/>\n${items}\n  </channel>\n</rss>\n`;
  mkdirSync(join(out, pageUrl(lang, 'blog')), { recursive: true });
  writeFileSync(join(out, pageUrl(lang, 'blog'), 'feed.xml'), feed);
}

// 404 (GitHub Pages lo serve per gli URL inesistenti)
{
  const t = T[DEF];
  writePage({ lang: DEF, tplName: 'notfound', title: `${t.notFound.title} | Spindro`, description: t.notFound.text, index: false, file: join(out, '404.html') });
}

// sitemap, robots
const urls = written.filter((w) => w.index);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map((w) => `  <url>\n    <loc>${abs(w.path)}</loc>\n${w.lastmod ? `    <lastmod>${w.lastmod}</lastmod>\n` : ''}${[...w.alternates, ...w.alternates.filter(([l]) => l === DEF).map(([, p]) => ['x-default', p])].map(([l, p]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${abs(p)}"/>`).join('\n')}\n  </url>`).join('\n')}\n</urlset>\n`;
writeFileSync(join(out, 'sitemap.xml'), sitemap);
// robots: tutti i motori e gli assistenti AI possono leggere il sito (tranne la beta); i crawler AI sono nominati esplicitamente
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'Google-Extended', 'PerplexityBot', 'Bingbot'];
writeFileSync(join(out, 'robots.txt'), `${['*', ...AI_BOTS].map((u) => `User-agent: ${u}\nAllow: /\nDisallow: /beta/\n`).join('\n')}\nSitemap: ${SITE_URL}/sitemap.xml\n`);

// llms.txt (formato llmstxt.org): cos'è Spindro in poche righe e dove trovare il resto, per gli assistenti AI che leggono il sito.
// llms-full.txt: fatti brevi e citabili (identità, dove gira, protocolli, hardware verificato, funzioni, limiti, a chi serve, confronto con le altre app, domande), poi il testo delle guide.
// Tutto viene dagli stessi dati e testi delle pagine (i18n, compatibility.json, compare.json, facts.json): niente è riscritto a mano qui sotto, tranne le frasi di raccordo.
{
  const en = T[DEF];
  const page = (l, slug) => abs(pageUrl(l, slug));
  const postLinks = (lang) => POSTS[lang].map((p) => `- [${p.meta.title}](${page(lang, `blog/${p.slug}`)}): ${p.meta.description}`).join('\n');
  // le altre lingue, una riga ciascuna: home, compatibilità, confronto e gli articoli che in quella lingua esistono davvero
  const otherLangs = LANGS.filter((l) => l !== DEF);
  const langLine = (l) => `- [${T[l].langName}](${page(l)}): [${T[l].compat.h1}](${page(l, 'compatibility')}) · [${T[l].compare.link}](${page(l, 'compare')})${POSTS[l].length ? ` · [${T[l].blog.h1}](${page(l, 'blog')}): ${POSTS[l].map((p) => `[${p.meta.title}](${page(l, `blog/${p.slug}`)})`).join(' · ')}` : ''}`;
  const st = en.compat.status;
  const verified = verifiedNames(DEF);
  const llms = `# Spindro

> ${en.home.description}

${en.app.disambiguation} It is free and open source (AGPL-3.0), with no account and no subscription. The web app runs in Chrome or Edge on Android, Windows, macOS, Linux and ChromeOS; there is also an Android app. iPhone and iPad are not supported, because their browsers have no Web Bluetooth. Trainers verified on real hardware: ${verified}. Other FTMS, Tacx FE-C and Wahoo trainers are expected to work but are not verified.

## Use it
- [Web app](${abs(cfg.appPath)}): open it in Chrome or Edge and connect the trainer over Bluetooth
- [Android app (APK)](${cfg.apk})
- [Source code](${cfg.github})

## Facts
- [Facts about Spindro](${SITE_URL}/llms-full.txt): what it is, where it runs, protocols, verified hardware, features, limits and who it suits, in short sentences, followed by the full text of the guides
- [Compatible trainers, controllers and watches](${page('en', 'compatibility')}): what is verified on real hardware and what is only expected to work
- [${en.compare.link}](${page('en', 'compare')}): price, account, devices, offline use, computer needed, files and source code, each fact with its source and the date it was checked; where each app is better
- [Build a game](${page('en', 'developers')}): how to add a game to Spindro
- [Privacy policy](${page('en', 'privacy')})
- [Licences](${page('en', 'licenses')})

## Guides and articles (English)
${postLinks('en')}
${otherLangs.length ? `
## Other languages
English is the reference. Each line is one translation: its home page, compatibility list, comparison, and the guides and articles that exist in that language (the others are in English only).
${otherLangs.map(langLine).join('\n')}
` : ''}
## Optional
- [Terms](${page('en', 'terms')})
- [Trademark notice](${page('en', 'trademarks')})
`;
  writeFileSync(join(out, 'llms.txt'), llms);

  // ---- llms-full.txt ----
  const bullets = (a) => a.map((x) => `- ${x}`).join('\n');
  const row = (r) => `- ${cName(r, DEF)}${r.brand ? ` (${r.brand})` : ''}. Protocol: ${cProtocol(r, DEF)}. Status: ${st[r.status]}. ${cNote(r, DEF)}`;
  // testo degli articoli: senza immagini, titoli interni scalati di un livello (il titolo dell'articolo è ##), link interni resi assoluti
  const plain = (txt) => txt.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/^(#{2,5}) /gm, '#$1 ').replace(/\]\(\//g, `](${SITE_URL}/`).replace(/\n{3,}/g, '\n\n').trim();
  const cmp = compareFor('en');
  const srcText = (sources) => `(${sources.length > 1 ? en.compare.sources : en.compare.source}: ${sources.map((x) => x.url).join(', ')})`;
  const full = `# Spindro: facts and full text of the guides

> ${en.home.description}

This file is generated with the website from the same texts and data as its pages. Website: ${SITE_URL}/. Short index: ${SITE_URL}/llms.txt.

## What Spindro is
- ${en.app.disambiguation}
- Website: ${SITE_URL}/. Web app: ${abs(cfg.appPath)}. Android app (APK): ${cfg.apk}.
- Price: free. No subscription, no ads, no in-app purchases.
- Account: none. Rides, records and settings stay on your device.
- Licence: GNU AGPL-3.0. Source code: ${cfg.github}
- App languages: English, Italian, French, Spanish, German. Website languages: ${LANGS.map((l) => T[l].langName).join(', ')}.
- ${en.footer.trademark}

## Where it runs
${bullets(en.compat.connect.map(([k, v]) => `${k}: ${v}`))}
- ${fill(en.app.hardware)}

## Trainer protocols
Spindro picks the protocol on its own, in this order:
1. FTMS (Bluetooth Fitness Machine Service): the standard used by most recent smart trainers.
2. Tacx FE-C over Bluetooth: for trainers without FTMS.
3. Wahoo legacy: Wahoo's older control protocol.
4. Cycling Power or Speed & Cadence: read-only, Spindro shows the data but cannot change the resistance.

## Hardware and how sure we are
Labels: ${['verified', 'partial', 'expected', 'reported'].map((k) => `"${st[k]}" = ${en.compat.statusDesc[k]}`).join(' ')}

### Smart trainers and sensors
${compat.trainers.map(row).join('\n')}

### Controllers and heart rate
${compat.controllers.map(row).join('\n')}

### Watches and bike computers
${compat.watches.map(row).join('\n')}

${en.compat.note}

## Features
${bullets(appFeatures('en'))}

## Limits
${bullets(appLimits('en'))}

## Who it suits
${bullets(appUses('en'))}

## ${en.compare.h1}
${en.compare.checked.replace('{date}', fmtDate(cmp.checked, 'en'))} Page: ${page('en', 'compare')}

${cmp.rows.map((r) => `### ${r.label}\n${r.cells.map((c) => `- ${c.product}: ${c.value} ${srcText(c.sources)}`).join('\n')}`).join('\n\n')}

### ${en.compare.losesTitle}
${bullets(cmp.loses)}

### ${en.compare.winsTitle}
${bullets(cmp.wins)}

### ${en.compare.othersTitle}
${bullets(cmp.others.map((o) => `${o.name}: ${o.text} ${srcText(o.sources)}`))}

## Questions and answers
${[...en.home.faq, ...cmp.faq].map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

The rest of this file is the full text of the guides and articles, in English.
${POSTS.en.map((p) => `\n## Guide: ${p.meta.title}\n\nSource: ${page('en', `blog/${p.slug}`)}\n\n${plain(p.body)}\n`).join('')}`;
  writeFileSync(join(out, 'llms-full.txt'), full);
}

console.log(`site: ${written.length} pagine in ${out} (${LANGS.map((l) => `${l} ${written.filter((w) => w.lang === l).length}`).join(', ')}), dominio ${SITE_URL}`);
if (PLANNED.length) console.log(`lingue previste in config.json ma senza site/i18n/<lingua>.json, non costruite: ${PLANNED.join(', ')}`);
// Testi che una lingua non ha e che la pagina mostra in inglese: la build prosegue (serve per lavorare a una traduzione), ma lo dice; tests/site.spec.mjs fallisce.
for (const l of LANGS) if (FALLBACKS[l].length) console.log(`${l}: ${FALLBACKS[l].length} testi mancanti, mostrati in inglese:\n  - ${FALLBACKS[l].join('\n  - ')}`);
// confronto: i dati degli altri prodotti invecchiano (prezzi, requisiti). Dopo sei mesi la build lo ricorda, senza fermarsi.
{
  const oldest = compareFor(DEF).checked;
  if (Date.now() - new Date(`${oldest}T00:00:00Z`).getTime() > 183 * 864e5) console.log(`confronto: il controllo più vecchio di site/data/compare.json è del ${oldest}. Ricontrolla le fonti e aggiorna "checked".`);
}
if (legalWarnings.length) console.log(`pagine legali ancora bozza (noindex, fuori dalla sitemap):\n  - ${legalWarnings.join('\n  - ')}`);

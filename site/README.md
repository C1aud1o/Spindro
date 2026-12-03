# Sito vetrina di Spindro

Sito statico (senza framework, senza tracker) generato da `site/build.mjs` con template e JSON di testi. L'app non fa parte di questa cartella: verrà servita sotto `/app/`.

```sh
node site/build.mjs              # scrive site/dist/ (non versionata)
python3 -m http.server 4400 -d site/dist   # anteprima su http://127.0.0.1:4400
node scripts/site-shots.mjs      # TUTTI gli screenshot (app e giochi, 390x780 a scala 2, WebP < 120 KB, en e it) -> site/assets/shots/
node site/make-og.mjs            # immagine social site/assets/og.png (1200x630) dagli screenshot veri
```

| Cosa | Dove |
|---|---|
| Dominio, link GitHub / APK / Play Store, lingue attive | `config.json` (`siteUrl`, `apk`, `playStore`, `playStoreLive`, `langs`) |
| Testi di ogni lingua (home, compatibilità, footer, SEO) | `i18n/<lingua>.json` |
| Tabella rulli, controller e orologi | `data/compatibility.json` (stati: `verified`, `partial`, `expected`, `reported`). `name` e `protocol` sono una stringa quando sono nomi di prodotto o di protocollo, uguali in ogni lingua, oppure `{ "en": …, "it": … }` quando sono una descrizione da tradurre (una lingua mancante ripiega sull'inglese) |
| Numeri dell'app citati nei testi (allenamenti, piani, giochi, rapporti, lingue) | `data/facts.json`: nei testi `app.*` si scrivono `{workouts}`, `{plans}`…; `tests/site.spec.mjs` li riconta dal codice dell'app e fallisce se non coincidono |
| Layout | `templates/*.html`, `assets/style.css` |
| Pagine legali | generate da `docs/legal/*.md`; se contengono segnaposto `[...]` o la dicitura bozza escono con `noindex` e fuori dalla sitemap |

**Nuova lingua** (FR, ES, DE…): copia `i18n/en.json` in `i18n/fr.json`, traduci, aggiungi `"fr"` a `langs` in `config.json`, rilancia la build. Hreflang, sitemap, selettore lingua e `og:locale` si aggiornano da soli; le pagine legali ripiegano sull'inglese finché non esiste `docs/legal/*.fr.md`.

**Compatibilità**: solo il Van Rysel D100 è `verified`. Un modello passa a `reported` quando ci sono segnalazioni degli utenti, a `verified` solo se provato davvero.

I font Barlow sono serviti dal sito stesso (licenza OFL in `assets/fonts/`): nessuna richiesta a Google Fonts.

**Blog**: Markdown in `site/blog/<slug>.<lingua>.md` con intestazione `title`, `description`, `date`, `order`, `image`; `![didascalia](shot:nome)` inserisce uno screenshot di `assets/shots`. `build.mjs` genera `/blog/`, gli articoli (dati strutturati Article) e il feed `blog/feed.xml` per lingua. Le pagine `/developers/` leggono `docs/games/*.md` se esistono; altrimenti dicono che la guida è in arrivo. Un articolo con `kind: guide` è una guida per le ricerche (500–900 parole): compare in «Guide» sulla home, in `/blog/` e in `/compatibility/` e ha anche i dati SoftwareApplication; una sezione `## Questions` / `## Domande` con `### domanda` e la risposta produce i dati FAQPage; un `## titolo` seguito subito da un elenco numerato produce i dati HowTo (i passi sono letti dall'HTML generato, quindi coincidono con quelli in pagina). I dati SoftwareApplication (nome «Spindro», categoria, licenza, repository, elenco funzioni da `app.features`) sono definiti una volta sola in `build.mjs`. `:::compat FTMS` (nome del protocollo come in `compatibility.json`) e `:::compat-count` inseriscono elenchi generati da `data/compatibility.json`. `sitemap.xml` ha `lastmod` (data dell'articolo o dell'ultimo commit). `searchVerification` in `config.json` (valori `google` e `bing`, vuoti) diventa i meta di verifica per Search Console e Bing: vedi `docs/launch-seo.md`. Il paragrafo «un gioco può seguire il tuo allenamento» compare solo se esiste `js/games/kit/workout-plan.js`.

**Assistenti AI**: `llms.txt` (indice) e `llms-full.txt` (fatti brevi: cos'è, dove gira, protocolli, hardware verificato, funzioni, limiti, a chi serve, domande; poi il testo delle guide) sono generati da `build.mjs` dagli stessi testi e dati delle pagine: `app.*` in `i18n/en.json`, `data/compatibility.json`, `data/facts.json`. Per cambiare un fatto si cambia il dato, non il file generato.

**Controlli**: `tests/site.spec.mjs` costruisce il sito e verifica link, ancore, immagini, titoli, hreflang, sitemap, feed e contrasti.

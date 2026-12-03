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
| Numeri dell'app citati nei testi (allenamenti, piani, giochi, rapporti, lingue, megabyte salvati) | `data/facts.json`: nei testi `app.*` e `compare.*` e in `data/compare.json` si scrivono `{workouts}`, `{plans}`…; `tests/site.spec.mjs` li riconta dal codice dell'app e fallisce se non coincidono |
| Tabella del confronto con le altre app (`/compare/`) | `data/compare.json`: ogni cella ha il testo in ogni lingua, le fonti (`sources`) e la data del controllo (`checked`) |
| Layout | `templates/*.html`, `assets/style.css` |
| Pagine legali | generate da `docs/legal/*.md`; se contengono segnaposto `[...]` o la dicitura bozza escono con `noindex` e fuori dalla sitemap |

**Nuova lingua** (FR, ES, DE…): copia `i18n/en.json` in `i18n/fr.json`, traduci, aggiungi `"fr"` a `langs` in `config.json`, rilancia la build. Hreflang, sitemap, selettore lingua e `og:locale` si aggiornano da soli; le pagine legali ripiegano sull'inglese finché non esiste `docs/legal/*.fr.md`.

**Compatibilità**: è `verified` solo ciò che è stato provato su hardware vero (oggi il Van Rysel D100 e il Wahoo KICKR CORE). Un modello passa a `reported` quando ci sono segnalazioni degli utenti, a `verified` solo se provato davvero. Per un modello segnalato si scrive `"status": "reported"` e `"reports": <n>` (intero positivo: le segnalazioni davvero ricevute, per esempio le issue con l'etichetta `trainer-support`; non si stima): la pagina scrive «(n)» accanto all'etichetta, senza `reports` non scrive nulla. Alla prima segnalazione va corretta anche la frase `compat.statusDesc.reported` nei testi, che oggi dice che non ce ne sono. L'invito in cima alla pagina («Hai provato Spindro sul tuo rullo? Confermalo in 30 secondi», testi `compat.report*`) apre il modulo GitHub `.github/ISSUE_TEMPLATE/trainer_compatibility.yml`: il nome del template è letto da `js/report.js`, lo stesso che l'app usa per «Segnala il tuo rullo» quando non ha un indirizzo e-mail per le segnalazioni.

I font Barlow sono serviti dal sito stesso (licenza OFL in `assets/fonts/`): nessuna richiesta a Google Fonts.

**Blog**: Markdown in `site/blog/<slug>.<lingua>.md` con intestazione `title`, `description`, `date`, `order`, `image` e, se l'articolo è stato riscritto, `updated` (la data che va in `lastmod` della sitemap e in `dateModified`); `![didascalia](shot:nome)` inserisce uno screenshot di `assets/shots`. `build.mjs` genera `/blog/`, gli articoli (dati strutturati Article) e il feed `blog/feed.xml` per lingua. Le pagine `/developers/` leggono `docs/games/*.md` se esistono; altrimenti dicono che la guida è in arrivo. Un articolo con `kind: guide` è una guida per le ricerche (500–900 parole): compare in «Guide» sulla home, in `/blog/` e in `/compatibility/` e ha anche i dati SoftwareApplication; una sezione `## Questions` / `## Domande` con `### domanda` e la risposta produce i dati FAQPage; un `## titolo` seguito subito da un elenco numerato produce i dati HowTo (i passi sono letti dall'HTML generato, quindi coincidono con quelli in pagina). I dati SoftwareApplication (nome «Spindro», categoria, licenza, repository, elenco funzioni da `app.features`) sono definiti una volta sola in `build.mjs`. L'elenco dei dispositivi e il loro stato stanno solo in `/compatibility/`: gli articoli lo collegano e non lo ripetono. La guida ai protocolli (`which-smart-trainers-work-with-spindro`, l'indirizzo è rimasto quello del vecchio articolo) spiega FTMS, Tacx FE-C, Wahoo legacy e i servizi in sola lettura con gli identificativi di `js/ftms.js` e `js/trainers/`; un test li rilegge dal codice e fallisce se l'articolo dice altro. `sitemap.xml` ha `lastmod` (data dell'articolo o dell'ultimo commit). `searchVerification` in `config.json` (valori `google` e `bing`, vuoti) diventa i meta di verifica per Search Console e Bing: vedi `docs/launch-seo.md`. Il paragrafo «un gioco può seguire il tuo allenamento» compare solo se esiste `js/games/kit/workout-plan.js`.

**Confronto** (`/compare/`, `/it/compare/`): la tabella viene da `data/compare.json`, gli elenchi «dove le altre sono migliori» / «dove Spindro è migliore» e le domande da `compare.*` nei testi, funzioni, limiti e usi da `app.*` (gli stessi di `llms-full.txt`). Regole per i dati degli altri prodotti: solo ciò che si legge quel giorno sul sito del produttore (prezzi, requisiti, FAQ, termini), con il link nella cella; i prezzi nella valuta e per il mercato che la fonte indica; se una cosa non si riesce a verificare si scrive che va vista sul loro sito, senza stime. Quando si ricontrolla una cella si aggiorna il suo `checked`: la pagina mostra la data più vecchia e la mette in `lastReviewed` dei dati strutturati. I test falliscono se una cella non ha fonte o data o se una fonte non compare in pagina; la build avvisa quando il controllo più vecchio ha più di sei mesi.

**Assistenti AI**: `llms.txt` (indice) e `llms-full.txt` (fatti brevi: cos'è, dove gira, protocolli, hardware verificato, funzioni, limiti, a chi serve, confronto con le altre app, domande; poi il testo delle guide) sono generati da `build.mjs` dagli stessi testi e dati delle pagine: `app.*` e `compare.*` in `i18n/en.json`, `data/compatibility.json`, `data/compare.json`, `data/facts.json`. Per cambiare un fatto si cambia il dato, non il file generato.

**Controlli**: `tests/site.spec.mjs` costruisce il sito e verifica link, ancore, immagini, titoli, hreflang, sitemap, feed e contrasti.

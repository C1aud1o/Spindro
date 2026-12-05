---
title: Spindro Remote: comanda un video in un'altra scheda con lo Zwift Click
description: Come installare Spindro Remote, l'estensione gratuita per Chrome ed Edge che permette a uno Zwift Click collegato a Spindro di avviare, mettere in pausa e far scorrere un video in un'altra scheda del browser. Passaggi, tasti, permessi, privacy e limiti.
date: 2026-12-05
order: 8
kind: guide
image: keycheck
---
Spindro Remote è un'estensione gratuita per Chrome ed Edge su computer. Con questa estensione uno Zwift Click collegato a Spindro comanda un video in un'altra scheda del browser: riproduci, pausa, 10 secondi indietro o avanti, volume. L'allenamento continua in Spindro mentre guardi. L'estensione si installa a mano, da un file zip. Bastano circa due minuti.

![La verifica tasti di Spindro: mostra quale tasto riceve l'app da uno Zwift Click.](shot:keycheck)

## Installa Spindro Remote

1. Scarica [spindro-remote.zip](https://spindro.fit/app/spindro-remote.zip) ed estrai la cartella.
2. Apri `chrome://extensions` in Chrome, oppure `edge://extensions` in Edge, e attiva la **Modalità sviluppatore**.
3. In Chrome fai clic su **Carica estensione non pacchettizzata** e scegli la cartella estratta. In Edge usa il pulsante che carica un'estensione da una cartella.
4. Apri [Spindro](/app/) in una scheda, collega il rullo e il Click e inizia a pedalare.
5. Apri un video in un'altra scheda.
6. Premi + e − insieme sul Click per aprire il menu Click, poi scegli **Modalità Remote: comanda l'altra scheda**.

All'avvio Chrome mostra un avviso sulle estensioni in modalità sviluppatore. È il suo comportamento normale per un'estensione installata a mano.

## Cosa fanno i tasti in modalità Remote

- **+** salta 10 secondi avanti, **−** salta 10 secondi indietro.
- Su un controller con le frecce, su e giù cambiano il volume, sinistra e destra saltano di 10 secondi, A avvia o mette in pausa e B è il tasto indietro del browser.
- Premi + e − insieme, oppure tieni premuto −, per aprire il menu Click. In modalità Remote elenca tutti i comandi: riproduci e pausa, muto, video o episodio successivo, salta intro, riassunto o pubblicità, schermo intero, scorrimento, scheda successiva e precedente.
- Lo stesso menu ha **Più duro (+)** e **Più facile (−)**, così puoi ancora cambiare marcia o potenza, e **Torna alla modalità Spindro**.

L'estensione comanda l'ultima scheda che hai guardato, Spindro esclusa. Per tenere sempre la stessa scheda, apri il popup dell'estensione e fai clic su **Fissa questa scheda**.

La [pagina della compatibilità](/it/compatibility/) elenca i controller e i tasti verificati su ciascuno. La guida per [usare uno Zwift Click senza Zwift](/it/blog/zwift-click-without-zwift/) spiega come controllare i tasti del tuo.

## Siti e permessi

YouTube e Netflix sono consentiti fin dall'inizio. Ogni altro sito resta spento finché non lo consenti: apri il popup e fai clic su **Consenti il sito della scheda controllata**. Nello stesso punto puoi rimuovere un sito.

L'estensione chiede tre permessi:

- **tabs**, per sapere quale scheda comandare e per cambiare scheda;
- **scripting**, per eseguire riproduci, pausa e salto in quella scheda;
- **storage**, per ricordare la scheda fissata e le tue impostazioni.

Tutto il suo codice è nel pacchetto. Dopo l'installazione non scarica nulla.

## Privacy

Spindro Remote non raccoglie nulla. Non fa richieste di rete e non ha un server. Non legge e non salva il contenuto delle pagine, la cronologia o i tuoi video. Tiene tre cose nel browser: la scheda fissata, l'interruttore della modalità forte e l'elenco delle schede attive di recente, che si cancella alla chiusura del browser. Il suo codice gira solo nella scheda controllata, solo quando premi un tasto e solo sui siti che hai consentito.

## Schermo intero

Un browser lascia entrare una pagina a schermo intero solo dopo un vero clic o un vero tasto. Per questo il comando schermo intero mette a schermo intero la finestra del browser, e su YouTube passa anche alla modalità cinema. Il video riempie così lo schermo.

Per lo schermo intero del lettore, attiva la **Modalità forte** nel popup. Mentre un comando è in corso Chrome mostra l'avviso "Spindro Remote ha avviato il debug di questo browser". La modalità forte è spenta di default.

## Limiti

- Serve Chrome o Edge su computer, dalla versione 116. Non funziona su telefono o tablet.
- Comanda solo le schede del browser. Le app del computer, le pagine delle impostazioni del browser e il Chrome Web Store restano fuori.
- I lettori protetti come Netflix, Prime Video e Disney+ limitano ciò che un'estensione può raggiungere. Quando un comando non può essere eseguito, Spindro mostra un messaggio come "Nessun lettore video trovato in quella pagina."
- Salta, successivo e precedente usano i pulsanti di ogni sito, e i siti li cambiano.

## Domande

### Spindro Remote è gratuita?

Sì. L'estensione è gratuita, come Spindro, e non richiede un account.

### Funziona su telefono o tablet?

No. Serve Chrome o Edge su computer. Su Android il Click funziona dentro Spindro, come cambio e telecomando dell'app.

### Serve un account Zwift?

No. Spindro parla con il Click via Bluetooth e non si collega al servizio Zwift.

### Quali siti può comandare?

YouTube e Netflix fin dall'inizio, e ogni altro sito dopo che lo hai consentito nel popup.

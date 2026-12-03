---
title: Allenamenti .zwo gratis senza Zwift, ed export .fit per Garmin
description: Apri ed esegui i file .zwo gratis nel browser, senza Zwift e senza abbonamento. Esporta un allenamento in .fit per Garmin e un'uscita finita come attività .fit.
date: 2026-12-03
order: 1
kind: guide
image: zwo
---
[Spindro](/it/) apre i file .zwo gratis e senza Zwift. Il `.zwo` è il formato di allenamento che Zwift legge: Spindro lo importa e lo esegue in ERG sul tuo rullo smart, senza account e senza abbonamento. Fa anche da convertitore da .zwo a .fit: ogni allenamento esce come allenamento per Garmin, e un'uscita finita esce come attività `.fit`. Questa pagina spiega come si fa, e cosa l'importazione tiene e cosa scarta.

![L'elenco degli allenamenti dopo un'importazione: l'allenamento .zwo è in cima, con i link per esportarlo.](shot:zwo)

## Importa un file .zwo in quattro passi

1. Apri [la web app](/app/) in Chrome o Edge, oppure l'app Android.
2. Tocca **Allenamenti**. Si apre la scheda **Allenamenti e percorsi**.
3. Tocca **Importa .zwo** e scegli il file. Nell'app Android il selettore mostra tutti i file, perché Android non conosce il tipo `.zwo`.
4. L'app risponde **Importato:** con il nome dell'allenamento, che ora è il primo dell'elenco. Tocca **Scegli**, poi pedala oppure tocca **Avvia**.

Per eseguirlo serve un rullo che l'app possa controllare: guarda la [pagina di compatibilità](/it/compatibility/) e [allenamenti ERG gratis nel browser](/it/blog/free-erg-workouts-in-the-browser/). Il file viene letto sul tuo dispositivo. L'app conserva i tuoi 30 allenamenti più recenti, importati o creati con l'editor.

## Cosa legge l'importazione

Un file `.zwo` scrive la potenza come frazione della FTP, quindi l'allenamento si adatta alla FTP impostata in Spindro. Se non la conosci, [il test a rampa](/it/blog/free-ftp-ramp-test-at-home/) la stima. L'importazione legge questi elementi:

- `Warmup`, `Cooldown` e `Ramp`: una rampa da `PowerLow` a `PowerHigh`.
- `SteadyState`: una sola potenza per tutto il tratto.
- `IntervalsT`: i blocchi di lavoro e di recupero, ripetuti fino a 100 volte.
- `FreeRide`: diventa un tratto al 65% della FTP, perché l'allenamento gira in ERG.
- `MaxEffort`: diventa un tratto al 150% della FTP.

Tutto il resto viene ignorato: gli obiettivi di cadenza, i messaggi di testo e i tratti senza durata. Il nome viene dal file (60 caratteri al massimo) oppure, se manca, dal nome del file.

Gli obiettivi sono arrotondati a 5 W. Mentre pedali, + e − cambiano l'intensità del 5%, tra il 50% e il 150%. Un allenamento importato si comporta come quelli già pronti: puoi toccare **Modifica**, **Elimina** oppure **Gioca**.

## Converti il .zwo in un allenamento .fit per Garmin

Sotto ogni allenamento, tranne il test a rampa, ci sono due link: **Garmin (.FIT)** e **.zwo**.

**Garmin (.FIT)** scrive un allenamento nel formato FIT: un allenamento di ciclismo con un passo per ogni tratto, ciascuno con la sua durata e un obiettivo di potenza in watt. I watt vengono dalla FTP impostata in Spindro al momento dell'esportazione, con 5 W di margine sopra e sotto. Una rampa diventa un solo passo, con un intervallo che va dalla potenza più bassa alla più alta. Il file contiene watt: se la FTP cambia, esportalo di nuovo.

Sul computer il file viene scaricato. Dove il browser sa condividere i file, si apre la condivisione. Poi l'app dice: «Copialo sull'orologio in GARMIN/NewFiles (USB) oppure importalo su intervals.icu». Il file segue il formato pubblico FIT, ma nella nostra pagina di compatibilità nessun dispositivo Garmin è indicato come verificato: se il tuo lo rifiuta, scrivici.

**.zwo** fa il percorso inverso: esporta qualunque allenamento, anche uno che hai modificato, in un file `.zwo`. Le rampe restano rampe, tutto il resto diventa tratti costanti.

## Esporta un'uscita finita come attività .fit

Tocca **Fine** quando hai finito. Nel riepilogo ci sono i pulsanti per esportare:

- **Salva file .FIT** salva l'uscita come `spindro-`, data e ora, `.fit`.
- **Salva e apri Garmin Connect** salva lo stesso file e apre la pagina di importazione di Garmin Connect. Spindro non lo carica al posto tuo: il file lo scegli tu lì.
- **Condividi .FIT** compare dove i file si possono condividere, **Apri .FIT con…** solo nell'app Android, **Carica su Strava** solo se hai collegato Strava.

Il file ha una riga al secondo: potenza, cadenza, frequenza cardiaca, velocità e distanza. Con un percorso GPX contiene anche posizione e quota.

## Limiti

- Si importa solo il `.zwo`. Gli altri formati di allenamento non vengono letti.
- Niente si sincronizza da solo: non c'è un account, i file li sposti tu.
- Niente iPhone né iPad: i loro browser non hanno il Web Bluetooth.

Anche Zwift e Rouvy importano i file `.zwo`. Cos'altro fanno con i file, e quanto costano, è scritto nel [confronto](/it/compare/).

## Domande

### Posso aprire un file .zwo senza Zwift?

Sì. Spindro legge il file da solo e lo esegue in ERG sul tuo rullo. Non servono né l'account né l'app di Zwift.

### Come converto un .zwo in .fit per Garmin?

Importa il file .zwo, poi tocca Garmin (.FIT) sotto l'allenamento. Ottieni un allenamento FIT con obiettivi di potenza in watt, calcolati dalla tua FTP.

### L'importazione tiene gli obiettivi di cadenza e i messaggi di testo?

No. Tiene le durate e la potenza. Gli obiettivi di cadenza e i messaggi a schermo presenti nel file vengono ignorati.

---
title: FTMS, Tacx FE-C e Wahoo: i protocolli Bluetooth dei rulli smart
description: Cosa sono FTMS, Tacx FE-C via Bluetooth, Wahoo legacy e il servizio Cycling Power in sola lettura, come ciascuno imposta ERG e pendenza, in che ordine Spindro li prova e come scoprire quale protocollo usa il tuo rullo.
date: 2026-11-18
updated: 2026-12-03
order: 7
kind: guide
image: devices
---
Spindro comanda un rullo smart via Bluetooth con uno di tre protocolli: FTMS, Tacx FE-C o Wahoo legacy. Un quarto gruppo di dispositivi manda solo dati. Questa guida spiega cos'è ciascuno, come imposta ERG e pendenza, in che ordine Spindro li sceglie e come capire quale usa il tuo rullo. I modelli stanno in un posto solo: la [pagina di compatibilità](/it/compatibility/), che dice anche quanto ne siamo sicuri.

![La scheda Dispositivi con un rullo collegato. Il protocollo è nelle Opzioni avanzate.](shot:devices)

## I protocolli a confronto

|Protocollo|Servizio Bluetooth|ERG|Pendenza|
|---|---|---|---|
|FTMS|`0x1826`|Opcode `0x05`|Opcode `0x11`|
|Tacx FE-C|`6e40fec1-b5a3-f393-e0a9-e50e24dcca9e`|Pagina `0x31`|Pagina `0x33`|
|Wahoo legacy|`0x1818`, con la caratteristica `a026e005-0a7d-4ab3-97fa-f1500f9feb8b`|Opcode `0x42`|Opcode `0x43`, `0x46`|
|Sola lettura|`0x1818` o `0x1816`|Nessuno|Nessuno|

## FTMS

FTMS (Fitness Machine Service) è lo standard Bluetooth per le macchine fitness. Il rullo manda velocità, cadenza e potenza con le notifiche Indoor Bike Data (`0x2AD2`) e riceve i comandi sul Control Point (`0x2AD9`). L'app chiede il controllo con l'opcode `0x00`, poi scrive un comando per volta. Il rullo risponde a ciascuno sulla stessa caratteristica: `0x80`, l'opcode e l'esito (1: riuscito).

L'[ERG](/it/blog/virtual-gears-and-erg/) è l'opcode `0x05` seguito dai watt, un intero a 16 bit. La pendenza è l'opcode `0x11` con velocità del vento, pendenza in unità di 0,01 %, resistenza al rotolamento e coefficiente del vento. La caratteristica Feature (`0x2ACC`) dice se il rullo li supporta.

Stranezze note: alcuni rulli non rispondono a ogni comando, quindi Spindro aspetta 1,5 secondi e prosegue. Altri, come il [Van Rysel D100](/it/blog/van-rysel-d100-without-zwift/), non mettono la cadenza nei dati FTMS, quindi Spindro ascolta anche il servizio Cycling Power.

## Tacx FE-C via Bluetooth

FE-C è il profilo ANT+ per le macchine fitness. I rulli Tacx, come Flux, Neo e Vortex Smart, ne trasportano i messaggi dentro un servizio Bluetooth seriale: il rullo notifica su `6e40fec2-…`, l'app scrive su `6e40fec3-…`.

L'ERG è la pagina dati `0x31`, in unità di 0,25 W. La pendenza è la pagina `0x33`, in unità di 0,01 % con un offset di −200 %, dopo il peso del ciclista (`0x37`) e il vento (`0x32`). Potenza e cadenza tornano nella pagina `0x19`, la velocità nella `0x10`. A differenza di FTMS, un comando non riceve una risposta diretta: l'esito va chiesto con la pagina `0x47`.

## Wahoo legacy

I KICKR, KICKR SNAP e KICKR CORE con firmware precedente a FTMS (prima del 2020 circa) ricevono i comandi su una caratteristica proprietaria dentro il normale servizio Cycling Power. Potenza e cadenza arrivano con la solita Cycling Power Measurement (`0x2A63`). Non esiste documentazione pubblica ufficiale: i formati vengono da progetti di terze parti.

L'app sblocca il controllo con `0x20 0xEE 0xFC`. L'ERG è `0x42` seguito dai watt. La simulazione si attiva con `0x43` (peso, resistenza al rotolamento, coefficiente del vento); la pendenza si manda con `0x46`. Il rullo risponde `0x01` seguito dall'opcode; alcuni firmware saltano la risposta.

## Sola lettura: Cycling Power, Velocità e Cadenza

Un dispositivo con solo Cycling Power (`0x1818`) o Cycling Speed and Cadence (`0x1816`) manda i watt, oppure i giri di ruota e di pedivella da cui si ricavano velocità e cadenza. Non c'è un canale di controllo: la resistenza la regoli sul rullo.

## L'ordine che segue Spindro, e perché

Dopo il collegamento Spindro legge i servizi del rullo e prende il primo che trova: FTMS, poi Tacx FE-C, poi Wahoo legacy, poi la sola lettura. FTMS viene prima anche sui Tacx, che con il firmware recente offrono entrambi. FTMS è la strada che l'app percorre di più, e nessun difetto documentato e riproducibile del FTMS di Tacx giustifica un elenco di eccezioni.

## Come scoprire quale protocollo usa il tuo rullo

1. Chiudi le altre app collegate al rullo, apri Spindro e tocca **Collega il rullo**.
2. Guarda la riga di stato in cima alla home. Accanto a **Rullo** compare il nome del dispositivo e poi il protocollo: FTMS, FE-C o Wahoo. In sola lettura compare solo il nome.
3. Tocca la riga di stato per aprire **Dispositivi**, poi apri **Opzioni avanzate**.
4. Leggi la voce del rullo: «Rullo · FTMS» e, sotto, «Protocollo: FTMS». I valori possibili: FTMS, FE-C, Wahoo e CP/CSC, cioè sola lettura.

## Controlla con un'app scanner Bluetooth

Una qualsiasi app scanner Bluetooth che mostri i servizi di un dispositivo dà la stessa risposta senza Spindro. Collegati al rullo e confronta i suoi servizi con la tabella sopra. La caratteristica Wahoo sta dentro il servizio Cycling Power. Scollega lo scanner prima di aprire Spindro: un rullo parla con una sola app per volta.

Se Spindro non sa usare un dispositivo, il messaggio elenca i servizi Bluetooth che offre.

## iPhone e iPad

Il protocollo è metà del collegamento; l'altra metà è il Web Bluetooth. Ogni browser di iOS usa il motore di Apple, che non ce l'ha, e non esiste un'app Spindro per iOS. Usa un telefono Android, oppure un computer con Chrome o Edge.

## Domande

### Quale protocollo usa Spindro se il mio rullo ha sia FTMS sia FE-C?

FTMS. Nella web app la scelta si può forzare, per fare prove, dalla console del browser: `localStorage.setItem('trainerProtocol', 'fec')` (oppure `'ftms'`, `'wahoo'`); togli la chiave per tornare alla scelta automatica.

### Il mio rullo supporta la modalità ERG?

Se Spindro mostra FTMS, FE-C o Wahoo, il rullo accetta comandi, e i rulli FTMS e FE-C dichiarano anche se l'ERG è fra questi. Un dispositivo indicato come CP/CSC è in sola lettura: niente ERG.

### Quali rulli usano quale protocollo?

La [pagina di compatibilità](/it/compatibility/) elenca ogni rullo con il suo protocollo e quanto siamo sicuri che funzioni.

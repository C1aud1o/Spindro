---
title: FTMS, Tacx FE-C, Wahoo: Bluetooth-Protokolle der Smarttrainer
description: Was FTMS, Tacx FE-C über Bluetooth, Wahoo legacy und der nur lesende Dienst Cycling Power sind, wie jedes Protokoll ERG und Steigung einstellt, in welcher Reihenfolge Spindro sie probiert und wie du herausfindest, welches dein Rollentrainer nutzt.
date: 2026-11-18
updated: 2026-12-03
order: 7
kind: guide
image: devices
---
Spindro steuert einen Smarttrainer per Bluetooth über eines von drei Protokollen: FTMS, Tacx FE-C oder Wahoo legacy. Eine vierte Gruppe von Geräten sendet nur Daten. Diese Anleitung erklärt, was jedes Protokoll ist, wie es ERG und Steigung einstellt, in welcher Reihenfolge Spindro wählt und woran du erkennst, welches dein Rollentrainer nutzt. Modelle stehen nur an einer Stelle: auf der [Kompatibilitätsseite](/de/compatibility/), die auch sagt, wie sicher wir bei jedem sind.

![Das Fenster „Geräte“ mit einem verbundenen Rollentrainer. Das Protokoll steht unter „Erweiterte Optionen“.](shot:devices)

## Die Protokolle im Überblick

|Protokoll|Bluetooth-Dienst|ERG|Steigung|
|---|---|---|---|
|FTMS|`0x1826`|Opcode `0x05`|Opcode `0x11`|
|Tacx FE-C|`6e40fec1-b5a3-f393-e0a9-e50e24dcca9e`|Seite `0x31`|Seite `0x33`|
|Wahoo legacy|`0x1818`, mit der Charakteristik `a026e005-0a7d-4ab3-97fa-f1500f9feb8b`|Opcode `0x42`|Opcodes `0x43`, `0x46`|
|Nur lesend|`0x1818` oder `0x1816`|Nein|Nein|

## FTMS

FTMS (Fitness Machine Service) ist der Bluetooth-Standard für Fitnessgeräte. Der Rollentrainer sendet Geschwindigkeit, Trittfrequenz und Leistung als Benachrichtigungen vom Typ Indoor Bike Data (`0x2AD2`) und nimmt Befehle am Control Point (`0x2AD9`) entgegen. Die App fordert mit Opcode `0x00` die Kontrolle an und schreibt dann einen Befehl nach dem anderen. Der Rollentrainer beantwortet jeden auf derselben Charakteristik: `0x80`, der Opcode, ein Ergebniscode (1 heißt Erfolg).

ERG ist Opcode `0x05` plus die Watt als 16-Bit-Ganzzahl. Steigung ist Opcode `0x11` mit Windgeschwindigkeit, Steigung in Schritten von 0,01 %, Rollwiderstand und Windkoeffizient. Die Feature-Charakteristik (`0x2ACC`) sagt, ob der Rollentrainer beides unterstützt.

Bekannte Eigenheiten: Manche Rollentrainer beantworten nicht jeden Befehl, deshalb wartet Spindro 1,5 Sekunden und macht weiter. Manche, etwa der [Van Rysel D100](/de/blog/van-rysel-d100-without-zwift/), senden in den FTMS-Daten keine Trittfrequenz, deshalb hört Spindro zusätzlich auf den Dienst Cycling Power.

## Tacx FE-C über Bluetooth

FE-C ist das ANT+-Profil für Fitnessgeräte. Tacx-Rollentrainer wie Flux, Neo und Vortex Smart übertragen seine Nachrichten in einem Bluetooth-Dienst nach Art einer seriellen Schnittstelle: Der Rollentrainer benachrichtigt auf `6e40fec2-…`, die App schreibt auf `6e40fec3-…`.

ERG ist Datenseite `0x31`, in Schritten von 0,25 W. Steigung ist Seite `0x33`, in Schritten von 0,01 % mit einem Offset von −200 %, nach Fahrergewicht (Seite `0x37`) und Wind (Seite `0x32`). Leistung und Trittfrequenz kommen in Seite `0x19` zurück, die Geschwindigkeit in Seite `0x10`. Anders als bei FTMS bekommt ein Befehl keine direkte Antwort: Sein Ergebnis muss als Seite `0x47` angefordert werden.

## Wahoo legacy

KICKR, KICKR SNAP und KICKR CORE mit Firmware aus der Zeit vor FTMS (ungefähr vor 2020) nehmen Befehle auf einer proprietären Charakteristik im Standarddienst Cycling Power entgegen. Leistung und Trittfrequenz kommen als gewöhnliches Cycling Power Measurement (`0x2A63`). Eine offizielle öffentliche Dokumentation gibt es nicht: Die Formate stammen aus Projekten Dritter.

Die App schaltet die Steuerung mit `0x20 0xEE 0xFC` frei. ERG ist `0x42` plus die Watt. Steigung ist `0x43` (Gewicht, Rollwiderstand, Windkoeffizient), dann `0x46` mit der Steigung. Der Rollentrainer antwortet mit `0x01` plus dem Opcode; manche Firmware lässt die Antwort aus.

## Nur lesend: Cycling Power und Speed & Cadence

Ein Gerät, das nur Cycling Power (`0x1818`) oder Cycling Speed and Cadence (`0x1816`) hat, sendet Watt oder Rad- und Kurbelumdrehungen, aus denen sich Geschwindigkeit und Trittfrequenz ergeben. Einen Steuerkanal gibt es nicht: Den Widerstand stellst du am Rollentrainer selbst ein.

## Die Reihenfolge, in der Spindro wählt, und warum

Nach dem Verbinden liest Spindro die Dienste des Rollentrainers und nimmt den ersten Treffer: FTMS, dann Tacx FE-C, dann Wahoo legacy, dann nur lesend. FTMS kommt auch bei Tacx-Rollentrainern zuerst, deren aktuelle Firmware beides anbietet. FTMS ist der Weg, den die App am häufigsten nutzt, und kein öffentlich dokumentierter, reproduzierbarer Fehler im FTMS von Tacx rechtfertigt eine Liste von Ausnahmen.

## So findest du heraus, welches Protokoll dein Rollentrainer nutzt

1. Schließ jede andere App, die mit dem Rollentrainer verbunden ist, öffne Spindro und tippe auf **Rollentrainer verbinden**.
2. Sieh dir die Statuszeile oben auf dem Startbildschirm an. Neben **Trainer** steht der Gerätename, dann das Protokoll: FTMS, FE-C oder Wahoo. Ein nur lesendes Gerät zeigt nur seinen Namen.
3. Tippe auf die Statuszeile, um **Geräte** zu öffnen, und öffne dann **Erweiterte Optionen**.
4. Lies den Eintrag des Rollentrainers: „Rollentrainer · FTMS“ und darunter „Protokoll: FTMS“. Die Werte sind FTMS, FE-C, Wahoo und CP/CSC, was nur lesend bedeutet.

## Mit einer Bluetooth-Scanner-App prüfen

Eine allgemeine Bluetooth-Scanner-App, die die Dienste eines Geräts anzeigt, gibt dieselbe Antwort ohne Spindro. Verbinde dich mit dem Rollentrainer und vergleiche seine Dienste mit der Tabelle oben. Die Wahoo-Charakteristik liegt im Dienst Cycling Power. Trenne den Scanner, bevor du Spindro öffnest: Ein Rollentrainer spricht immer nur mit einer App.

Kann Spindro ein Gerät nicht nutzen, nennt die Meldung die Bluetooth-Dienste, die das Gerät anbietet.

## iPhone und iPad

Das Protokoll ist die eine Hälfte der Verbindung, Web Bluetooth die andere. Jeder iOS-Browser nutzt die Engine von Apple, die es nicht hat, und eine Spindro-App für iOS gibt es nicht. Nimm ein Android-Handy oder einen Computer mit Chrome oder Edge.

## Fragen

### Welches Protokoll nutzt Spindro, wenn mein Rollentrainer FTMS und FE-C hat?

FTMS. In der Web-App lässt sich die Wahl zur Fehlersuche in der Browserkonsole erzwingen, mit `localStorage.setItem('trainerProtocol', 'fec')` (oder `'ftms'`, `'wahoo'`); entferne den Schlüssel, um zur Automatik zurückzukehren.

### Unterstützt mein Rollentrainer den ERG-Modus?

Zeigt Spindro FTMS, FE-C oder Wahoo, nimmt der Rollentrainer Befehle an, und Rollentrainer mit FTMS oder FE-C melden außerdem, ob ERG dazugehört. Ein Gerät, das als CP/CSC angezeigt wird, ist nur lesend: kein ERG.

### Welche Rollentrainer nutzen welches Protokoll?

Die [Kompatibilitätsseite](/de/compatibility/) führt jeden Rollentrainer mit seinem Protokoll auf und sagt, wie sicher wir sind, dass er funktioniert.

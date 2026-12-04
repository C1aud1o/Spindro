---
title: Van Rysel D100 von Decathlon ohne Zwift: kostenlose App
description: Eine kostenlose App für den Rollentrainer Van Rysel D100: per Bluetooth verbinden, im ERG-Modus oder mit virtueller Schaltung fahren, Trittfrequenz kalibrieren, und was wir am echten Gerät getestet haben. Ohne Zwift, ohne Abo.
date: 2026-11-18
order: 4
kind: guide
image: devices
---
Der Van Rysel D100 ist der Smarttrainer von Decathlon. Viele, die einen haben, suchen dafür eine App, die ohne Zwift und ohne Abo auskommt. Spindro ist eine kostenlose Open-Source-App für genau diesen Rollentrainer: Es ist der, den wir an echter Hardware getestet haben. Diese Seite sagt, was wir geprüft haben, wie du ihn verbindest und was der D100 als Einziges anders macht.

![Das Fenster „Geräte“ mit einem verbundenen Van Rysel D100.](shot:devices)

## Was wir getestet haben

Wir sind einen echten D100 mit Spindro gefahren und haben die Verbindung, die virtuelle Schaltung, den ERG-Modus und den Steigungsmodus geprüft. Alles hat funktioniert. Mehr behaupten wir nicht: ein Rollentrainer, das Setup einer Person. Verhält sich deiner anders, sag uns Bescheid.

Der D100 spricht FTMS, das Standard-Bluetooth-Protokoll für Fitnessgeräte. Du musst also nichts Besonderes installieren und kein Konto anlegen.

## In vier Schritten verbinden

1. Schließ jede andere App, die den Rollentrainer nutzt (die App von Decathlon, Zwift, einen anderen Browser-Tab). Ein Rollentrainer spricht immer nur mit einer App.
2. Weck den Rollentrainer mit ein paar Kurbelumdrehungen, bis seine Leuchte an ist.
3. Öffne [die Web-App](/app/) in Chrome oder Edge oder die Android-App und tippe auf **Rollentrainer verbinden**. Android fragt einmal nach der Berechtigung „Geräte in der Nähe“.
4. Wähle den Eintrag, dessen Name Van Rysel oder D100 enthält. Die Watt erscheinen sofort.

Bleibt die Liste leer, halte das Handy im Umkreis von zwei Metern und prüfe, dass nichts anderes mit dem Rollentrainer verbunden ist. Bekannte Geräte verbinden sich von selbst wieder, wo die Plattform das erlaubt.

## Der D100 sendet keine Trittfrequenz

Anders als viele Rollentrainer meldet der D100 keine Trittfrequenz. Spindro schätzt sie aus der Geschwindigkeit des Schwungrads, mit einem Faktor, der aus D100-Daten stammt. Dieser Faktor hängt von Kettenblatt und Ritzel ab, einmal kalibrieren lohnt sich also: In den **Einstellungen** hält die Kalibrierung einen leichten Widerstand, während du im Takt eines Pieptons trittst, und nimmt eine Messung. Hast du einen Trittfrequenzsensor oder einen Leistungsmesser, der die Trittfrequenz meldet, wird der echte Wert verwendet, und es braucht keine Schätzung.

## Warum die App das Leistungsziel wiederholt

Der D100 legt seinen Widerstand für die angeforderte Leistung offenbar bei der Geschwindigkeit des Augenblicks fest. Beschleunigst du, bleibt der Widerstand, wo er war, bis ein neuer Befehl kommt. Im ERG-Modus sendet die App das Ziel deshalb etwa alle zwei Sekunden erneut, auch wenn es sich nicht geändert hat. So bleiben die Watt nah am Ziel, wenn deine Trittfrequenz schwankt. Die technischen Details stehen in [unserem Artikel über ERG und virtuelle Schaltung](/de/blog/virtual-gears-and-erg/).

## Einen Modus wählen

- **ERG:** Der Rollentrainer hält die Watt, die du einstellst. Am besten für Trainings. [Mehr zu ERG im Browser](/de/blog/free-erg-workouts-in-the-browser/).
- **Virtuelle Schaltung:** 24 Gänge, die du selbst schaltest.
- **Steigung:** Der Rollentrainer simuliert eine Steigung, für Strecken.

## Ein Zwift Click an deinem D100

Der Zwift Click, den wir getestet haben, lag einem D100 bei. Seine Tasten + und − haben wir an echter Hardware benutzt: Im ERG-Modus ändern sie das Ziel um 5 W, mit virtueller Schaltung wechseln sie den Gang. Die übrigen Tasten haben wir nicht bestätigt. [Einen Click ohne Zwift nutzen](/de/blog/zwift-click-without-zwift/).

## Grenzen

Wir haben einen einzigen D100 getestet. Wir haben nicht jede Firmware-Version geprüft und können nicht versprechen, dass sich die App auf allen gleich verhält. Spindro steht in keiner Verbindung zu Decathlon oder Van Rysel und hat keine Online-Welt: Es gibt keinen Multiplayer. Andere Rollentrainer findest du auf der [Kompatibilitätsseite](/de/compatibility/), die Protokolle dahinter unter [FTMS, Tacx FE-C und Wahoo](/de/blog/which-smart-trainers-work-with-spindro/).

## Fragen

### Funktioniert der Van Rysel D100 ohne Zwift?

Ja. Er ist ein Standard-FTMS-Rollentrainer, und Spindro steuert ihn direkt per Bluetooth. Getestet haben wir Verbindung, virtuelle Schaltung, ERG und Steigung an einem echten D100.

### Warum ist meine Trittfrequenz falsch oder fehlt?

Der D100 sendet keine Trittfrequenz. Spindro schätzt sie aus der Schwungradgeschwindigkeit; kalibriere sie in den Einstellungen oder verbinde einen Trittfrequenzsensor.

### Kann ich ihn mit einem iPhone nutzen?

Nicht in Safari, das kein Web Bluetooth hat. Nimm ein Android-Handy oder einen Computer mit Chrome oder Edge.

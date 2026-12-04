---
title: Zwift Click (oder Play, Ride) ohne Zwift nutzen
description: So nutzt du Zwift Click, Play oder Ride ohne die Zwift-App als kostenlosen Schalter und Fernbedienung für deinen Smarttrainer: was funktioniert, was wir an einem echten Click getestet haben, wie du die Tasten prüfst, und die Grenzen.
date: 2026-11-18
order: 5
kind: guide
image: keycheck
---
Ein Zwift Click ist ein kleiner Bluetooth-Controller mit den Tasten + und −. Du kannst ihn ohne Zwift nutzen, als Schalter und Fernbedienung für Spindro, eine kostenlose Open-Source-App für Rollentrainer. Das geht ohne Zwift-Konto, ohne die Zwift-App und ohne Verbindung zu den Servern von Zwift. Theoretisch gilt dasselbe für Zwift Play und Zwift Ride. Diese Seite sagt, was wir wirklich getestet haben, und das ist weniger als der ganze Controller.

![Die Tastenprüfung: Sie zeigt, welche Taste die App von einem Zwift Click empfängt.](shot:keycheck)

## Was wir an echter Hardware getestet haben

Nur die **Tasten + und − eines Click v2** wurden an einem echten Gerät benutzt, einem Click, der einem Van Rysel D100 beilag. Sie funktionieren. Die Pfeiltasten und die Tasten A, B, Y und Z sind nach Open-Source-Tabellen belegt und nicht bestätigt. Zwift Play und Zwift Ride wurden nach Open-Source-Projekten umgesetzt und nur mit simulierten Geräten getestet.

Also: Auf + und − kannst du dich verlassen, alles andere gilt als „sollte funktionieren, bitte prüfen“.

## Was die Tasten tun

- Mit **virtueller Schaltung** schaltet + hoch und − runter.
- Im **ERG**-Modus ändern + und − das Leistungsziel um 5 W.
- Während eines **Trainings** erhöhen oder senken sie die Intensität um 5 %.
- **In Menüs** bewegen die Pfeile die Auswahl, A wählt aus und B geht zurück. So musst du das Handy am Lenker nicht anfassen. Diese Tasten gehören zu den unbestätigten.
- + und − zusammen gedrückt öffnen das Controller-Menü.

## Verbinden

Nimm denselben Button **Ein Gerät hinzufügen** wie für den Rollentrainer. Ein Button verbindet alle Modelle: Spindro sucht ein Bluetooth-Gerät mit dem Namen Zwift oder eines, das den Dienst der Zwift-Controller anbietet. Drück einmal eine Taste, damit die App erkennt, welches Modell es ist.

Ein Rollentrainer, der ebenfalls den Zwift-Dienst anbietet, etwa der D100, wird als Rollentrainer behandelt und nie als Controller. Der Click ist ein eigenes Gerät.

## Die Tastenprüfung

Weil die meisten Tasten unbestätigt sind, hat Spindro eine **Tastenprüfung**. Öffne **Geräte** und tippe auf **Controller prüfen**, oder ruf sie über das Controller-Menü auf. Drück eine beliebige Taste, und sie leuchtet auf dem Bildschirm auf: So siehst du, was die App empfängt. Du kannst einer Taste eine Rolle zuordnen (+, −, oben, unten, auswählen, zurück, keine), und die App erstellt einen kurzen Bericht, den du uns schicken kannst. So wird aus einer unbestätigten Taste eine bestätigte.

## Grenzen und was schiefgehen kann

- **Verschlüsselte Firmware.** Manche Firmware-Versionen von Play und Ride verschlüsseln die Tastenmeldungen. Den verschlüsselten Austausch haben wir nicht umgesetzt, dort tun die Tasten also möglicherweise nichts. Nimm in dem Fall die Buttons auf dem Bildschirm.
- **Linker und rechter Play.** Die beiden Play-Controller senden dieselben Felder. Die App kann sie deshalb nicht unterscheiden und gibt beiden dieselben Rollen.
- **Click v1.** Haben wir nicht getestet.
- **Android-App und zwei Controller gleichzeitig** wurden nicht an echter Hardware ausprobiert.
- **Die Namen gehören Zwift.** Zwift, Click, Play und Ride sind Marken ihrer Inhaber. Spindro steht in keiner Verbindung zu Zwift, nutzt keinen Zwift-Code und spricht nur per Bluetooth mit dem Controller.

Die Unterstützung für diese Controller beruht auf Open-Source-Arbeit am Bluetooth-Protokoll. Sie dient dazu, dass Hardware, die dir gehört, mit einer kostenlosen App funktioniert.

## Fragen

### Kann ich einen Zwift Click ohne Zwift nutzen?

Ja, in Spindro. Du brauchst weder ein Zwift-Konto noch die Zwift-App. Getestet haben wir die Tasten + und − eines Click v2 an einem echten Gerät.

### Funktionieren Zwift Play oder Zwift Ride?

Sie sind umgesetzt, aber nur mit simulierten Geräten getestet. Manche Firmware verschlüsselt die Tasten, und das unterstützt Spindro nicht.

### Welche Tasten sind bestätigt?

Nur + und − an einem Click v2. Mit der Tastenprüfung in der App siehst du, was die anderen Tasten senden.

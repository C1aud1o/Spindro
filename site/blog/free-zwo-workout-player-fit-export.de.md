---
title: Kostenloser .zwo-Workout-Player mit .fit-Export für Garmin
description: Öffne und fahr .zwo-Workout-Dateien kostenlos im Browser, ohne Zwift und ohne Abo. Exportiere ein Training als Garmin-.fit und eine beendete Fahrt als Aktivitäts-.fit.
date: 2026-12-03
order: 1
kind: guide
image: zwo
---
[Spindro](/de/) ist ein kostenloser Player für .zwo-Workouts. Er öffnet eine `.zwo`-Datei, das Trainingsformat, das Zwift liest, und fährt sie im ERG-Modus auf deinem Smarttrainer, ohne Zwift-Konto und ohne Abo. Außerdem wandelt er .zwo in .fit um: Jedes Training lässt sich als Garmin-Trainingsdatei ausgeben, eine beendete Fahrt als Aktivitäts-`.fit`. Diese Seite erklärt, wie das geht, was der Import behält und was er weglässt.

![Die Trainingsliste nach einem Import: Das .zwo-Training steht oben, mit seinen Export-Links.](shot:zwo)

## Eine .zwo-Datei in vier Schritten importieren

1. Öffne [die Web-App](/app/) in Chrome oder Edge oder die Android-App.
2. Tippe auf **Trainings**. Das Fenster **Trainings und Strecken** öffnet sich.
3. Tippe auf **.zwo importieren** und wähle die Datei. In der Android-App zeigt die Dateiauswahl alle Dateien, weil Android den Typ `.zwo` nicht kennt.
4. Die App antwortet mit **Importiert:** und dem Namen des Trainings, das jetzt ganz oben in der Liste steht. Tippe auf **Wählen**, dann tritt los oder tippe auf **Start**.

Zum Fahren brauchst du einen Rollentrainer, den die App steuern kann: siehe die [Kompatibilitätsseite](/de/compatibility/) und [kostenlose ERG-Trainings im Browser](/de/blog/free-erg-workouts-in-the-browser/). Die Datei wird auf deinem Gerät gelesen. Die App behält deine 30 neuesten eigenen Trainings, ob importiert oder im Editor gebaut.

## Was der Import liest

Eine `.zwo`-Datei gibt die Leistung als Anteil der FTP an, das Training skaliert also mit der FTP, die in Spindro eingestellt ist. Kennst du deine nicht, schätzt [der Rampentest](/de/blog/free-ftp-ramp-test-at-home/) sie. Der Import liest diese Elemente:

- `Warmup`, `Cooldown` und `Ramp`: eine Rampe von `PowerLow` bis `PowerHigh`.
- `SteadyState`: eine Leistung für den ganzen Abschnitt.
- `IntervalsT`: die Belastungs- und Erholungsblöcke, bis zu 100-mal wiederholt.
- `FreeRide`: wird zu einem Abschnitt bei 65 % der FTP, weil das Training im ERG-Modus läuft.
- `MaxEffort`: wird zu einem Abschnitt bei 150 % der FTP.

Alles andere ignoriert er: Trittfrequenzvorgaben, Textnachrichten und jeden Abschnitt ohne Dauer. Der Name kommt aus der Datei (höchstens 60 Zeichen) oder, wenn dort keiner steht, aus dem Dateinamen.

Die Ziele werden auf 5 W gerundet. Während der Fahrt ändern + und − die Intensität um 5 %, zwischen 50 % und 150 %. Ein importiertes Training verhält sich wie die eingebauten: Mit **Bearbeiten** änderst du es, mit **Löschen** entfernst du es, und **Im Spiel fahren** startet es in einem Spiel.

## .zwo in eine Garmin-Trainingsdatei (.fit) umwandeln

Unter jedem Training außer dem Rampentest stehen zwei Links, **Garmin (.FIT)** und **.zwo**.

**Garmin (.FIT)** schreibt eine Trainingsdatei im FIT-Format: ein Radtraining mit einem Schritt für jeden Abschnitt des Trainings, jeweils mit Dauer und Leistungsziel in Watt. Die Watt ergeben sich aus der FTP, die beim Export in Spindro eingestellt ist, mit 5 W Spielraum nach oben und unten. Eine Rampe wird zu einem Schritt, dessen Bereich von ihrer niedrigsten bis zu ihrer höchsten Leistung reicht. Weil die Datei Watt enthält, exportiere neu, wenn sich deine FTP ändert.

Auf einem Computer wird die Datei heruntergeladen. Wo der Browser Dateien teilen kann, öffnet sich das Teilen-Menü. Danach sagt die App: „Kopiere es auf deine Uhr nach GARMIN/NewFiles (USB) oder importiere es in intervals.icu“. Die Datei folgt dem öffentlichen FIT-Format, aber auf unserer Kompatibilitätsseite ist kein Garmin-Gerät als verifiziert geführt: Lehnt deins die Datei ab, sag uns Bescheid.

**.zwo** geht den umgekehrten Weg: Der Link exportiert jedes Training, auch ein von dir bearbeitetes, als `.zwo`-Datei. Rampen bleiben Rampen, alles andere wird zu gleichmäßigen Abschnitten.

## Eine beendete Fahrt als Aktivitäts-.fit exportieren

Tippe auf **Beenden**, wenn du fertig bist. In der Zusammenfassung stehen die Export-Buttons:

- **.FIT-Datei speichern** speichert die Fahrt als `spindro-`, Datum und Uhrzeit, `.fit`.
- **Speichern und Garmin Connect öffnen** speichert dieselbe Datei und öffnet die Importseite von Garmin Connect. Spindro lädt sie nicht hoch: Du wählst die Datei dort aus.
- **.FIT teilen** erscheint, wo sich Dateien teilen lassen, **.FIT öffnen mit…** nur in der Android-App, **Auf Strava hochladen** nur, wenn du Strava verbunden hast.

Die Datei hat einen Datensatz pro Sekunde: Leistung, Trittfrequenz, Herzfrequenz, Geschwindigkeit und Distanz. Mit einer GPX-Strecke enthält sie auch Position und Höhe.

## Grenzen

- Importiert wird nur `.zwo`. Andere Trainingsformate liest die App nicht.
- Nichts synchronisiert sich von selbst: Es gibt kein Konto, die Dateien bewegst du also selbst.
- Kein iPhone und kein iPad: Ihre Browser haben kein Web Bluetooth.

Auch Zwift und Rouvy importieren `.zwo`-Dateien. Was sie sonst mit Dateien machen und was sie kosten, steht im [Vergleich](/de/compare/).

## Fragen

### Kann ich eine .zwo-Datei ohne Zwift öffnen?

Ja. Spindro liest die Datei selbst und fährt sie im ERG-Modus auf deinem Rollentrainer. Weder ein Zwift-Konto noch die Zwift-App ist beteiligt.

### Wie wandle ich .zwo in .fit für eine Garmin um?

Importiere die .zwo-Datei und tippe dann unter dem Training auf Garmin (.FIT). Du bekommst ein FIT-Training mit Leistungszielen in Watt, berechnet aus deiner FTP.

### Behält der Import Trittfrequenzvorgaben und Textnachrichten?

Nein. Er behält Dauer und Leistung. Trittfrequenzvorgaben und Bildschirmmeldungen in der Datei werden ignoriert.

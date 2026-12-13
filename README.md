# Team 06 · WetterWerk Baustoff-Logistik GmbH

Workflow-Projekt im Modul „Modellierung von Anwendungssystemen“ (HTW Berlin, Wintersemester 2026/27).
Dieses Repository enthält die ausführbaren BPMN-Prozesse, Formulare, Skripte und RPA-Bots für Aufgabe 3 (Implementierung).

| Person | Rolle | Prozesse |
|---|---|---|
| Danial Heidari | Projektkoordination | Auftrag, Recruiting, JavaScript-Tasks |
| Kevin Kruschel | Qualitätssicherung | Wertschöpfung, RPA-Bots |
| Felix Härle | Dokumentation und Medien | Service und Reklamation |

## Voraussetzungen

Alle drei nutzen dieselben Versionen, sonst laufen Modelle bei einem und beim anderen nicht.

| Werkzeug | Version | Prüfen |
|---|---|---|
| Java (JDK) | 17 oder neuer | `java -version` |
| Camunda 7 Run | 7.23 | Cockpit unter `http://localhost:8080` |
| Camunda Modeler | 5.x | Hilfe → Über |
| UiPath Studio (nur Windows, Kevin) | Community | Test-Bot läuft |

## Camunda starten

1. In den entpackten Ordner `camunda-bpm-run-7.23.x` wechseln.
2. Starten:
   - Mac und Linux: `./start.sh`
   - Windows: `start.bat`
3. Im Browser `http://localhost:8080` öffnen und mit `demo` / `demo` anmelden.
4. Beenden: im Terminal `Strg + C`.

## Ein Modell deployen

1. Die `.bpmn`-Datei im Camunda Modeler öffnen.
2. Unten links auf das Raketen-Symbol klicken.
3. Endpoint: `http://localhost:8080/engine-rest`, Authentifizierung: keine.
4. „Deploy“ klicken. Der Prozess erscheint danach im Cockpit unter „Processes“.

## Installation testen (5 Minuten)

Das Testmodell `processes/00-test/test-rest-javascript.bpmn` prüft, ob Camunda läuft und ob ein JavaScript-Task eine REST-Schnittstelle aufrufen kann.

1. Das Testmodell deployen (siehe oben).
2. Tasklist öffnen → „Start process“ → „Test: REST-Aufruf aus JavaScript“ → „Start“.
3. Die Aufgabe „Ergebnis prüfen“ öffnen (gegebenenfalls „Claim“ klicken).
4. Erwartet: HTTP-Status `200`, eine Temperatur für Potsdam, Fehlermeldung `keiner`.

Steht dort `kein Ergebnis`, zeigt das Feld „Fehlermeldung“ den Grund, zum Beispiel keine Internetverbindung.

## Ordnerstruktur

```
processes/
  00-test/                Testmodell für die Installation
  auftrag/                Auftrag mit Subprozess Bonitätsprüfung (Danial)
  wertschoepfung/         Wertschöpfung mit Subprozess Lieferung planen (Kevin)
  service-reklamation/    Service und Reklamation (Felix)
  recruiting/             Recruiting (Danial)
forms/                    Formulare, ein Unterordner je Prozess
scripts/                  längere JavaScript-Skripte, Dateiname = Task-ID
rpa/                      UiPath-Projekte der drei Bots (Kevin)
docs/                     Entwicklerdokumentation, Screenshots, Testprotokolle
```

## Regeln für alle

- **Prozess-IDs:** `Prozess_Auftrag`, `Prozess_Wertschoepfung`, `Prozess_Reklamation`, `Prozess_Recruiting`. Keine Leerzeichen, keine Umlaute.
- **Task-Namen:** Objekt + Verb, genau ein Verb, zum Beispiel „Bonität prüfen“, „Lieferschein erstellen“.
- **Task-IDs:** `Task_` + Kurzname, zum Beispiel `Task_BonitaetPruefen`.
- **Variablen:** camelCase ohne Umlaute, zum Beispiel `kundenNummer`, `lieferDatum`.
- **History:** Jeder Prozess bekommt `historyTimeToLive` (zum Beispiel 30 Tage), sonst lehnt Camunda das Deployment ab.
- **REST-Aufrufe:** immer mit Zeitlimit (10 Sekunden) und `try/catch`, damit ein langsamer Dienst den Prozess nicht blockiert.

## Online-Dienste

| Dienst | Zweck | Prozess |
|---|---|---|
| GitHub (Rohdatei) | Preisliste als JSON | Auftrag |
| OSRM | Strecke und Fahrzeit | Auftrag, Wertschöpfung |
| Open-Meteo | Wettervorhersage und vergangene Wetterdaten | Wertschöpfung, Reklamation |
| Autobahn-API | Stau, Baustellen, Sperrungen | Wertschöpfung |

Alle vier Dienste sind kostenlos und brauchen keinen API-Schlüssel.

## Arbeitsweise mit Git

1. Vor dem Arbeiten: `git pull`
2. Nur in den eigenen Ordnern arbeiten. Wer ein fremdes Modell ändern muss, spricht sich vorher ab.
3. Nach dem Arbeiten: `git add .`, `git commit -m "Auftrag: Subprozess Bonität ergänzt"`, `git push`
4. Fertige Arbeit in Trello nach „Completed“ schieben. Kevin prüft in „Testing“.

## Häufige Probleme

| Problem | Lösung |
|---|---|
| Port 8080 belegt | Anderes Programm beenden oder in `configuration/default.yml` den Port ändern |
| Deployment abgelehnt: historyTimeToLive | Im Modeler beim Prozess „History cleanup → Time to live“ setzen |
| Aufgabe in der Tasklist nicht sichtbar | Filter „All Tasks“ wählen oder die Aufgabe per „Claim“ übernehmen |
| JavaScript-Task schlägt fehl | Variable `fehler` im Cockpit ansehen, Internetverbindung prüfen |

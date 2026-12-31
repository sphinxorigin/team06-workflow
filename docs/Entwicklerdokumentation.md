# Entwicklerdokumentation Team 06 · WetterWerk Baustoff-Logistik GmbH

Stand: 31.12.2026. Die Ablauftabellen sind aus den BPMN-Dateien erzeugt, die Angaben zu den Software-Robotern sind ergänzt.

## Ausführen

1. Camunda 7 Run 7.23 mit Java 17 bis 21 starten (ab Java 22 scheitern die JavaScript-Tasks), `http://localhost:8080`, Anmeldung `demo` / `demo`.
2. Alle Dateien aus der Tabelle unten in **einem** Deployment einspielen:

```bash
curl -F deployment-name=team06 \
  -F "a=@processes/order/credit-check.bpmn" -F "b=@processes/order/order.bpmn" \
  -F "c=@processes/value-creation/value-creation.bpmn" -F "d=@processes/recruiting/recruiting.bpmn" \
  -F "e=@processes/service-complaint/service-complaint.bpmn" \
  -F "service-start.html=@forms/service-complaint/service-start.html" \
  -F "service-pruefen.html=@forms/service-complaint/service-pruefen.html" \
  http://localhost:8080/engine-rest/deployment/create
```

3. E-Mail-Worker aus dem Kurs (`emailWorker.js`, Topic `sendEmail`) mit `node` starten. Ohne ihn warten die E-Mail-Schritte. Der HTW-Server nimmt nur HTW-Adressen als Empfänger an. Ohne Worker siehe `README.md` › „E-mail worker“.
4. Tasklist → „Start process“.

| Datei | Inhalt | Zuständig laut README |
|---|---|---|
| `processes/order/order.bpmn` | Auftrag und Bestellung | Danial |
| `processes/order/credit-check.bpmn` | Bonitätsprüfung | Danial |
| `processes/value-creation/value-creation.bpmn` | Wertschöpfung mit Lieferung planen | Kevin |
| `processes/service-complaint/service-complaint.bpmn` | Service und Reklamation | Felix |
| `processes/recruiting/recruiting.bpmn` | Recruiting | Danial |
| `forms/service-complaint/*.html` | eigene Formulare der Reklamation | Felix |

## Zusammenhang

```
Auftrag und Bestellung ──ruft auf──> Bonitätsprüfung
Service und Reklamation ──Ersatz──> Wertschöpfung ──ruft auf──> Lieferung planen
Recruiting (eigenständig)
```

## Auftrag und Bestellung

Aus einer Materialanfrage wird ein Angebot, nach Zusage und Bonitätsprüfung ein bestätigter Auftrag.

### Ablauf `Process_Order`

| Schritt | Art | Rolle | Weiter |
|---|---|---|---|
| Materialanfrage eingegangen | Start | Vertrieb | Preisliste von GitHub abrufen und Angebot kalkulieren |
| Preisliste von GitHub abrufen und Angebot kalkulieren | Skript | Workflow-System | Fahrtstrecke und Fahrtkosten über OSRM ermitteln |
| Fahrtstrecke und Fahrtkosten über OSRM ermitteln | Skript | Workflow-System | Angebot prüfen und freigeben |
| Angebot prüfen und freigeben | Mensch | Vertrieb | Angebot versenden? |
| Angebot versenden? | Entscheidung | Vertrieb | ja: Angebot per E-Mail an Kunden senden; nein: Zusammenführung |
| Angebot per E-Mail an Kunden senden | E-Mail (sendEmail) | Workflow-System | Antwort des Kunden erfassen |
| Zusammenführung | Entscheidung | Workflow-System | Absage per E-Mail an Kunden senden |
| Antwort des Kunden erfassen | Mensch | Vertrieb | Angebot angenommen? |
| Absage per E-Mail an Kunden senden | E-Mail (sendEmail) | Workflow-System | Auftrag abgelehnt |
| Angebot angenommen? | Entscheidung | Vertrieb | nein: Angebot abgelehnt; ja: Bonitätsprüfung durchführen |
| 7 Tage | Frist | Vertrieb | Angebot verfallen |
| Auftrag abgelehnt | Ende | Workflow-System |  |
| Angebot abgelehnt | Ende | Vertrieb |  |
| Bonitätsprüfung durchführen | Teilprozess | Workflow-System | Bonität freigegeben? |
| Angebot verfallen | Ende | Vertrieb |  |
| Bonität freigegeben? | Entscheidung | Workflow-System | nein: Zusammenführung; ja: Auftragsbestätigung per E-Mail senden |
| Auftragsbestätigung per E-Mail senden | E-Mail (sendEmail) | Workflow-System | Auftrag ins Auftragsjournal eintragen |
| Auftrag ins Auftragsjournal eintragen | Benutzeraufgabe, erledigt Bot 2 | Workflow-System | Lieferauftrag an Wertschöpfung übergeben |
| Lieferauftrag an Wertschöpfung übergeben | Skript | Workflow-System | Auftrag bestätigt |
| Auftrag bestätigt | Ende | Workflow-System |  |

**Startformular:** Kundennummer (6 Ziffern) (`customerNumber`), E-Mail des Kunden (`customerEmail`), Material (`material`), Menge (`quantity`), Lieferadresse (Straße, PLZ Ort) (`deliveryAddress`), Wunschtermin (`desiredDate`), Ware ist witterungsempfindlich (`weatherSensitive`).

**Datenübergabe an `Process_CreditCheck`:** hin `customerNumber`, `orderValue`; zurück `creditApproved`, `creditCheckResult`, `creditLimit`, `totalExposure`.

## Bonitätsprüfung

Prüft, ob Auftragswert und offene Rechnungen innerhalb des Kreditlimits liegen.

### Ablauf `Process_CreditCheck`

| Schritt | Art | Rolle | Weiter |
|---|---|---|---|
| Bonitätsprüfung angefordert | Start | Workflow-System | Kreditlimit aus Finanztabelle lesen |
| Kreditlimit aus Finanztabelle lesen | Benutzeraufgabe, erledigt Bot 3 | Workflow-System | Offene Rechnungen ermitteln |
| Offene Rechnungen ermitteln | Skript | Workflow-System | Auftragswert zu offenen Rechnungen addieren |
| Auftragswert zu offenen Rechnungen addieren | Skript | Workflow-System | Summe mit Kreditlimit vergleichen |
| Summe mit Kreditlimit vergleichen | Skript | Workflow-System | Kreditlimit überschritten? |
| Kreditlimit überschritten? | Entscheidung | Workflow-System | nein: Zusammenführung; ja: Fall prüfen und Sonderfreigabe entscheiden |
| Zusammenführung | Entscheidung | Workflow-System | Ergebnis speichern und zurückgeben |
| Fall prüfen und Sonderfreigabe entscheiden | Mensch | Buchhaltung | Zusammenführung |
| Ergebnis speichern und zurückgeben | Skript | Workflow-System | Bonitätsprüfung abgeschlossen |
| Bonitätsprüfung abgeschlossen | Ende | Workflow-System |  |

## Wertschöpfung mit Lieferung planen

Bestand prüfen, Liefertag nach Wetter und Verkehr planen, kommissionieren, ausliefern.

### Ablauf `Process_ValueCreation`

| Schritt | Art | Rolle | Weiter |
|---|---|---|---|
| Lieferauftrag gestartet | Start | Disposition | Artikelbestand im Lager prüfen |
| Artikelbestand im Lager prüfen | Mensch | Lager | Alle Artikel vorrätig? |
| Alle Artikel vorrätig? | Entscheidung | Lager | ja: Zusammenführung; nein: Fehlende Ware nachbestellen |
| Zusammenführung | Entscheidung | Lager | Lieferung planen |
| Fehlende Ware nachbestellen | Mensch | Lager | Zusammenführung |
| Lieferung planen | Teilprozess | Workflow-System | Ware kommissionieren |
| Zusammenführung | Entscheidung | Lager | Wareneingang prüfen |
| Ware kommissionieren | Mensch | Lager | Ware ausliefern und Empfang quittieren lassen |
| Wareneingang prüfen | Mensch | Lager | Ware eingegangen? |
| Ware ausliefern und Empfang quittieren lassen | Mensch | Fahrer | Auslieferung im System bestätigen |
| Ware eingegangen? | Entscheidung | Lager | ja: Zusammenführung; nein: Zusammenführung |
| Auslieferung im System bestätigen | Mensch | Fahrer | Lieferung abgeschlossen |
| Lieferung abgeschlossen | Ende | Workflow-System |  |

**Startformular:** Auftragsnummer (`orderNumber`), E-Mail des Kunden (`customerEmail`), Material (`material`), Menge (`quantity`), Lieferadresse (`deliveryAddress`), Wunschtermin (`desiredDate`), Ware ist witterungsempfindlich (`weatherSensitive`).

**Datenübergabe an `Process_PlanDelivery`:** hin `orderNumber`, `customerEmail`, `material`, `quantity`, `deliveryAddress`, `desiredDate`, `weatherSensitive`, `materialText`, `desiredDateText`, `simulateBadWeather`, `simulateJam`; zurück `deliveryWindow`, `deliveryDateFinal`.

### Ablauf `Process_PlanDelivery`

| Schritt | Art | Rolle | Weiter |
|---|---|---|---|
| Lieferplanung angefordert | Start | Workflow-System | Zusammenführung |
| Zusammenführung | Entscheidung | Workflow-System | Wettervorhersage via Open-Meteo abrufen |
| Wettervorhersage via Open-Meteo abrufen | Skript | Workflow-System | Warengrenzwerte prüfen |
| Warengrenzwerte prüfen | Skript | Workflow-System | Wetter am geplanten Liefertag geeignet? |
| Wetter am geplanten Liefertag geeignet? | Entscheidung | Workflow-System | nein: Nächsten passenden Liefertag vorschlagen; ja: Staumeldungen über Autobahn-API des Bundes abrufen |
| Nächsten passenden Liefertag vorschlagen | Skript | Workflow-System | Zusammenführung |
| Staumeldungen über Autobahn-API des Bundes abrufen | Skript | Workflow-System | Endgültiges Lieferfenster festlegen |
| Endgültiges Lieferfenster festlegen | Mensch | Disposition | Kunden per E-Mail über Liefertermin informieren |
| Kunden per E-Mail über Liefertermin informieren | E-Mail (sendEmail) | Workflow-System | Lieferfenster bestätigt |
| Lieferfenster bestätigt | Ende | Workflow-System |  |

## Service und Reklamation

Reklamation erfassen, prüfen, ablehnen, gutschreiben oder Ersatz liefern.

### Ablauf `Process_Complaint`

| Schritt | Art | Rolle | Weiter |
|---|---|---|---|
| Reklamation ist eingegangen | Start | Kundenservice | Lieferschein bereitstellen |
| Lieferschein bereitstellen | Mensch | Lager | Wetterdaten zum Liefertag abrufen |
| Wetterdaten zum Liefertag abrufen | Skript | Workflow-System | Reklamation prüfen |
| Reklamation prüfen | Mensch | Kundenservice | Reklamation berechtigt? |
| Reklamation berechtigt? | Entscheidung | Kundenservice | ja: Ersatz oder Gutschrift?; nein: Ablehnung an Kunden senden |
| Ersatz oder Gutschrift? | Entscheidung | Kundenservice | Ersatzlieferung: Lieferauftrag für Ersatz erzeugen; Gutschrift: Gutschrift erstellen |
| Ablehnung an Kunden senden | E-Mail (sendEmail) | Workflow-System | Reklamation ist abgelehnt |
| Lieferauftrag für Ersatz erzeugen | Skript | Workflow-System | Lieferauftrag gestartet? |
| Gutschrift erstellen | Mensch | Buchhaltung | Zusammenführung |
| Reklamation ist abgelehnt | Ende | Workflow-System |  |
| Lieferauftrag gestartet? | Entscheidung | Workflow-System | ja: Zusammenführung; nein: Lieferauftrag von Hand anlegen |
| Zusammenführung | Entscheidung | Workflow-System | Abschluss-E-Mail senden |
| Lieferauftrag von Hand anlegen | Mensch | Kundenservice | Zusammenführung |
| Abschluss-E-Mail senden | E-Mail (sendEmail) | Workflow-System | Reklamation ist abgeschlossen |
| Reklamation ist abgeschlossen | Ende | Workflow-System |  |

## Recruiting

Eine Bewerbung je Prozessinstanz: Anzeige, Sichtung, Gespräch, Vertrag.

### Ablauf `Process_Recruiting`

| Schritt | Art | Rolle | Weiter |
|---|---|---|---|
| Stellenbedarf gemeldet | Start | Lager- / Fuhrparkleitung | Stellenanzeige erstellen und veröffentlichen |
| Stellenanzeige erstellen und veröffentlichen | Mensch | Personalabteilung | Bewerbungen sichten und Pflichtvoraussetzungen prüfen |
| Bewerbungen sichten und Pflichtvoraussetzungen prüfen | Mensch | Personalabteilung | Erfüllt Bewerber die Voraussetzungen? |
| Erfüllt Bewerber die Voraussetzungen? | Entscheidung | Personalabteilung | nein: Absage per E-Mail senden; ja: Bewerbungsgespräch planen und durchführen |
| Absage per E-Mail senden | E-Mail (sendEmail) | Workflow-System | Bewerbung nach Sichtung abgelehnt |
| Bewerbungsgespräch planen und durchführen | Mensch | Personalabteilung | Zusage nach Gespräch? |
| Bewerbung nach Sichtung abgelehnt | Ende | Workflow-System |  |
| Zusage nach Gespräch? | Entscheidung | Personalabteilung | nein: Absage per E-Mail senden; ja: Arbeitsvertrag erstellen und ersten Arbeitstag planen |
| Absage per E-Mail senden | E-Mail (sendEmail) | Workflow-System | Bewerbung nach Gespräch abgelehnt |
| Arbeitsvertrag erstellen und ersten Arbeitstag planen | Mensch | Personalabteilung | Antwort des Bewerbers zum Vertrag erfassen |
| Bewerbung nach Gespräch abgelehnt | Ende | Workflow-System |  |
| Antwort des Bewerbers zum Vertrag erfassen | Mensch | Personalabteilung | Vertrag vom Bewerber angenommen? |
| Vertrag vom Bewerber angenommen? | Entscheidung | Personalabteilung | ja: Person erfolgreich eingestellt; nein: Einstellung nicht zustande gekommen |
| 14 Tage | Frist | Personalabteilung | Vertrag nicht beantwortet |
| Person erfolgreich eingestellt | Ende | Personalabteilung |  |
| Einstellung nicht zustande gekommen | Ende | Personalabteilung |  |
| Vertrag nicht beantwortet | Ende | Personalabteilung |  |

**Startformular:** Position (`position`), Anzahl der Stellen (`headcount`), Frühester Eintrittstermin (`startDate`), Erforderlicher Führerschein (`requiredLicense`), Staplerschein erforderlich (`forkliftLicense`), Begründung des Bedarfs (`reason`).

## Software-Roboter (UiPath)

Drei Bots bedienen die Camunda Tasklist über die Oberfläche in Google Chrome. Einrichtung und Start stehen in `rpa/README.md`.

| Bot | Zweck | Prozessschritt | Datei |
|---|---|---|---|
| `Bot1_StartProcessInstances` | startet 10 Instanzen aus einer Tabelle | Start von `Process_Order` | `rpa/data/Materialanfragen.xlsx` (liest) |
| `Bot2_OrderJournal` | trägt bestätigte Aufträge ein | Auftrag ins Auftragsjournal eintragen | `rpa/data/Auftragsjournal.xlsx` (schreibt) |
| `Bot3_CreditLimit` | trägt das Kreditlimit ein | Kreditlimit aus Finanztabelle lesen | `rpa/data/Finanztabelle.xlsx` (liest) |

Bot 2 und Bot 3 arbeiten alle offenen Aufgaben ihrer Art ab, höchstens 50 je Lauf. Bot 1 prüft nach jedem Start, ob sich das Formular geschlossen hat, und stoppt sonst mit einer Fehlermeldung. Bot 2 speichert jede Zeile vor dem Abschließen der Aufgabe und überspringt Auftragsnummern, die schon im Journal stehen.

Die Bilder zeigen den Ablauf der Bots in UiPath Studio, jeweils von oben nach unten.

### Bot 1: Instanzen starten

<img src="screenshots/Bot1_StartInstanzen_1.png" width="420" alt="Bot 1: Instanzen starten, Teil 1 von 2">

<img src="screenshots/Bot1_StartInstanzen_2.png" width="420" alt="Bot 1: Instanzen starten, Teil 2 von 2">

### Bot 2: Auftragsjournal

<img src="screenshots/Bot2_Auftragsjournal_1.png" width="420" alt="Bot 2: Auftragsjournal, Teil 1 von 4">

<img src="screenshots/Bot2_Auftragsjournal_2.png" width="420" alt="Bot 2: Auftragsjournal, Teil 2 von 4">

<img src="screenshots/Bot2_Auftragsjournal_3.png" width="420" alt="Bot 2: Auftragsjournal, Teil 3 von 4">

<img src="screenshots/Bot2_Auftragsjournal_4.png" width="420" alt="Bot 2: Auftragsjournal, Teil 4 von 4">

### Bot 3: Kreditlimit

<img src="screenshots/Bot3_Kreditlimit_1.png" width="420" alt="Bot 3: Kreditlimit, Teil 1 von 2">

<img src="screenshots/Bot3_Kreditlimit_2.png" width="420" alt="Bot 3: Kreditlimit, Teil 2 von 2">

## Externe Dienste

| Dienst | Wofür | Bei Ausfall |
|---|---|---|
| GitHub `wetterwerk-pricelist` | Preisliste | Auftrag: Störung in Cockpit, nach Behebung Job wiederholen. Wertschöpfung: gleiche Regeln sind im Skript hinterlegt |
| Nominatim | Adresse zu Koordinaten | Prozess läuft weiter, Hinweis im Formular |
| OSRM | Strecke | Prozess läuft weiter, Hinweis im Formular |
| Open-Meteo | Vorhersage und Wetterarchiv | Prozess läuft weiter, Hinweis im Formular |
| Autobahn-API | Meldungen auf der Route | Prozess läuft weiter, Hinweis im Formular |

Die Lieferadresse wird an Nominatim, OSRM und Open-Meteo übertragen.

## Prüfungen beim Start und Abschluss

| Wo | Regel |
|---|---|
| Auftrag, Wertschöpfung | Lieferadresse mit Postleitzahl, Termin nicht in der Vergangenheit |
| Angebot prüfen | Unbekannte Adresse nur mit Lieferkosten von Hand |
| Liefertag | Sonntage und bundesweite Feiertage werden übersprungen; die Disposition kann einen anderen Tag eintragen |
| Reklamation | höchstens die bestellte Menge; Ersatz und Gutschriften werden je Auftrag aufsummiert; abweichende E-Mail wird angezeigt |
| Recruiting | Eintrittstermin nicht in der Vergangenheit, Kraftfahrer mit Führerschein, Gespräch nicht in der Zukunft |

## Änderungen gegenüber der Konzeption (Aufgabe 2)

Verglichen mit den BPMN-Modellen und der Formularspezifikation der Abgabe vom 06.12.2026. Die vier Prozesse, ihre Lanes, die beiden Teilprozesse und die Felder der Startformulare sind gleich geblieben, soweit unten nichts anderes steht.

### Für alle Prozesse

| Konzeption | Umsetzung | Grund |
|---|---|---|
| Prozess-IDs `AuftragBestellung`, `Wertschoepfung`, `Reklamation`, `Recruiting` | `Process_Order`, `Process_ValueCreation`, `Process_Complaint`, `Process_Recruiting` | Konvention im gemeinsamen Repository |
| Entscheidungen als Kontrollkästchen | Pflichtauswahl „ja / nein“ | Ein vergessener Haken löste sonst eine Absage aus |
| E-Mails und REST-Aufrufe als Platzhalter | E-Mails als External Task `sendEmail`, REST-Aufrufe in JavaScript | Umsetzung in Aufgabe 3 |
| Benutzeraufgaben mit den Eingaben des Vorgängers | zusätzliche Anzeigefelder (Adresse, Termin, Ware, Hinweise) | Alle Angaben zur Bearbeitung sichtbar |

### Auftrag und Bestellung

| Änderung | Grund |
|---|---|
| Neue Entscheidung „Angebot versenden?“ mit Absage | Anfragen außerhalb des Liefergebiets müssen ablehnbar sein |
| Eigenes Ende „Angebot verfallen“ nach 7 Tagen | Ablauf der Frist ist keine Ablehnung durch den Kunden |
| Neuer Schritt „Lieferauftrag an Wertschöpfung übergeben“ | Auftragsnummer wird vergeben, die Wertschöpfung startet |
| Kreditlimit und Auftragsjournal sind als Benutzeraufgaben modelliert | Die Software-Roboter erledigen sie in der Tasklist; fällt ein Roboter aus, geht es von Hand weiter |
| Kreditlimit nimmt Beträge wie `10000` oder `4000,50` an | Verständliche Meldung bei falscher Eingabe |

### Wertschöpfung und Lieferung planen

| Änderung | Grund |
|---|---|
| Nachbestellung und Wareneingang sind zwei Aufgaben | Ohne Wareneingang wurde erneut bestellt |
| Wettergrenzen aus der Preisliste: Zement und Putz/Mörtel weder Regen noch Frost, Gipskarton und Dämmstoffe kein Regen. Konzeption: Zement und Gipskarton kein Regen, Putz/Mörtel kein Frost | Eine Quelle für Preise und Grenzwerte |
| Haken „witterungsempfindlich“ gilt für jedes Material zusätzlich | Kunde oder Vertrieb kann strenger vorgeben |
| Sonn- und Feiertage werden übersprungen, die Disposition kann einen anderen Tag eintragen | Kein Liefertag, an dem nicht geliefert wird |

### Service und Reklamation

| Änderung | Grund |
|---|---|
| Startformular mit Anrede und Name des Kunden | Persönliche Anrede in den E-Mails |
| Drei Datei-Uploads für Fotos statt eines Feldes, eigene HTML-Formulare | Form Fields können keine Dateien |
| Nominatim vor Open-Meteo | Postleitzahl wird in Koordinaten umgewandelt |
| Neue Aufgabe „Lieferauftrag von Hand anlegen“ mit Entscheidung davor | Ersatz auch ohne Auftrag im System |
| Mengen- und Gutschriftgrenzen je Auftrag | Keine doppelte Erstattung |

### Recruiting

| Änderung | Grund |
|---|---|
| Antwort zum Vertrag verfällt nach 14 Tagen, eigenes Ende | Der Prozess wartet nicht endlos |
| Prüfung von Eintrittstermin, Führerschein und Gesprächsdatum | Unmögliche Angaben werden abgelehnt |

## Getestet

Die Prozesse wurden über REST gegen Camunda 7.23 geprüft, ohne Störungen. Geänderte Formulare und Diagramme im Browser angesehen. E-Mails liefen auf ein Test-Topic und wurden nicht versendet.

Software-Roboter am 23.12.2026: vollständiger Durchlauf mit 10 Aufträgen bestanden (10 gestartet, 10 Kreditlimits, 10 Journalzeilen). Zusätzlich geprüft: Auftrag über dem Limit mit und ohne Sonderfreigabe, fehlende Begründung, Angebot ohne Anmerkung, ungültige Menge, unbekannter Kunde. Freigaben, Kundenantworten und E-Mail-Schritte liefen im Durchlauf über ein Skript. Danach wurden die Bots angepasst und einzeln erneut getestet: Bot 1 und Bot 3 mit je einem Auftrag, Bot 2 mit drei Aufträgen, darunter ein von Camunda abgelehnter. Diese Tests liefen unter macOS. Kevin Kruschel hat die Bots am 23.12.2026 unter Windows 11 ausgeführt; nach seiner Rückmeldung haben sie sich wie erwartet verhalten.

## Bekannte Grenzen

- Bot 2 und Bot 3 melden „Fertig“ auch dann, wenn sie wegen eines Fehlers aufgehört haben. Die Anzahl im Log mit den offenen Aufgaben in der Tasklist vergleichen.
- Steht ein Kunde nicht in der Finanztabelle, trägt Bot 3 das Limit 0 ein. Der Auftrag geht zur Sonderfreigabe, ohne Hinweis auf den fehlenden Kunden.
- Offene Rechnungen sind Beispieldaten, die Preise sind Modellwerte.
- Eine Recruiting-Instanz bearbeitet genau eine Bewerbung. Bei einer Absage wird für die Stelle neu gestartet; die Anzahl der Stellen steht nur zur Information in der Anzeige.
- Der E-Mail-Worker des Kurses meldet Versandfehler nicht an Camunda. Eine nicht zustellbare E-Mail wird wiederholt, ohne Störung im Cockpit.
- Mengen- und Gutschriftgrenzen greifen nicht, wenn der Auftrag nicht im System ist.
- Das Kreditlimit berücksichtigt gleichzeitig laufende Aufträge nicht; unbekannte Kunden gelten als schuldenfrei.
- Verkehrsmeldungen zeigen die Lage am Tag der Planung, nicht am Liefertag.
- Fehlermeldungen aus den Prüfungen erscheinen in Tasklist mit technischem Vorspann; der deutsche Grund steht am Ende.
- Nach Ablauf der Angebots- oder Vertragsfrist geht keine E-Mail hinaus.
- Die lokale Umgebung ist nicht abgesichert (`demo`/`demo`, REST ohne Anmeldung). Nicht öffentlich erreichbar machen.
- Die öffentlichen Dienste haben Nutzungsgrenzen und keine Verfügbarkeitszusage.
- Der Partnertest (3C) steht noch aus.

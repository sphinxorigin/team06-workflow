# Entwicklerdokumentation Team 06 · WetterWerk Baustoff-Logistik GmbH

Stand: 19.12.2026. Die Tabellen sind aus den BPMN-Dateien erzeugt.

## Ausführen

1. Camunda 7 Run 7.23 mit Java 17 starten, `http://localhost:8080`, Anmeldung `demo` / `demo`.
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

3. E-Mail-Worker aus dem Kurs (`emailWorker.js`, Topic `sendEmail`) mit `node` starten. Ohne ihn warten die E-Mail-Schritte. Der HTW-Server nimmt nur HTW-Adressen als Empfänger an.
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
| 7 Tage | Frist | Vertrieb | 7 Tage: Angebot abgelehnt |
| Preisliste von GitHub abrufen und Angebot kalkulieren | Skript | Workflow-System | Fahrtstrecke und Fahrtkosten über OSRM ermitteln |
| Angebot abgelehnt | Ende | Vertrieb |  |
| Fahrtstrecke und Fahrtkosten über OSRM ermitteln | Skript | Workflow-System | Angebot prüfen und freigeben |
| Angebot prüfen und freigeben | Mensch | Vertrieb | Angebot versenden? |
| Angebot versenden? | Entscheidung | Vertrieb | ja: Angebot per E-Mail an Kunden senden; nein: Absage per E-Mail an Kunden senden |
| Angebot per E-Mail an Kunden senden | E-Mail (sendEmail) | Workflow-System | Antwort des Kunden erfassen |
| Absage per E-Mail an Kunden senden | E-Mail (sendEmail) | Workflow-System | Auftrag abgelehnt |
| Antwort des Kunden erfassen | Mensch | Vertrieb | Angebot angenommen? |
| Auftrag abgelehnt | Ende | Workflow-System |  |
| Angebot angenommen? | Entscheidung | Vertrieb | nein: Angebot abgelehnt; ja: Bonitätsprüfung durchführen |
| Bonitätsprüfung durchführen | Teilprozess | Workflow-System | Bonität freigegeben? |
| Bonität freigegeben? | Entscheidung | Workflow-System | nein: Absage per E-Mail an Kunden senden; ja: Auftragsbestätigung per E-Mail senden |
| Auftragsbestätigung per E-Mail senden | E-Mail (sendEmail) | Workflow-System | Auftrag ins Auftragsjournal eintragen |
| Auftrag ins Auftragsjournal eintragen | Mensch | Workflow-System | Lieferauftrag an Wertschöpfung übergeben |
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
| Kreditlimit aus Finanztabelle lesen | Mensch | Workflow-System | Offene Rechnungen ermitteln |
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
| Alle Artikel vorrätig? | Entscheidung | Lager | ja: Zusammenführung; nein: Fehlende Ware beim Großhandel nachbestellen und Wareneingang abwarten |
| Zusammenführung | Entscheidung | Lager | Lieferung planen |
| Fehlende Ware beim Großhandel nachbestellen und Wareneingang abwarten | Mensch | Lager | Ware eingegangen? |
| Lieferung planen | Teilprozess | Workflow-System | Ware kommissionieren |
| Ware eingegangen? | Entscheidung | Lager | ja: Zusammenführung; nein: Fehlende Ware beim Großhandel nachbestellen und Wareneingang abwarten |
| Ware kommissionieren | Mensch | Lager | Ware ausliefern und Empfang quittieren lassen |
| Ware ausliefern und Empfang quittieren lassen | Mensch | Fahrer | Auslieferung im System bestätigen |
| Auslieferung im System bestätigen | Mensch | Fahrer | Lieferung abgeschlossen |
| Lieferung abgeschlossen | Ende | Workflow-System |  |

**Startformular:** Auftragsnummer (`orderNumber`), E-Mail des Kunden (`customerEmail`), Material (`material`), Menge (`quantity`), Lieferadresse (`deliveryAddress`), Wunschtermin (`desiredDate`), Ware ist witterungsempfindlich (`weatherSensitive`).

**Datenübergabe an `Process_PlanDelivery`:** hin `orderNumber`, `customerEmail`, `material`, `quantity`, `deliveryAddress`, `desiredDate`, `simulateBadWeather`, `simulateJam`; zurück `deliveryWindow`, `deliveryDateFinal`.

### Ablauf `Process_PlanDelivery`

| Schritt | Art | Rolle | Weiter |
|---|---|---|---|
| Lieferplanung angefordert | Start | Workflow-System | Zusammenführung |
| Zusammenführung | Entscheidung | Workflow-System | Wettervorhersage via Open-Meteo abrufen |
| Wettervorhersage via Open-Meteo abrufen | Skript | Workflow-System | Warengrenzwerte prüfen |
| Warengrenzwerte prüfen | Skript | Workflow-System | Wetter am Wunschtermin geeignet? |
| Wetter am Wunschtermin geeignet? | Entscheidung | Workflow-System | nein: Nächsten passenden Liefertag vorschlagen; ja: Staumeldungen über Autobahn-API des Bundes abrufen |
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
| Lieferauftrag von Hand anlegen | Mensch | Workflow-System | Zusammenführung |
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
| Absage per E-Mail senden | E-Mail (sendEmail) | Workflow-System | Bewerbung abgelehnt |
| Bewerbungsgespräch planen und durchführen | Mensch | Personalabteilung | Zusage nach Gespräch? |
| Bewerbung abgelehnt | Ende | Workflow-System |  |
| Zusage nach Gespräch? | Entscheidung | Personalabteilung | nein: Absage per E-Mail senden; ja: Arbeitsvertrag erstellen und ersten Arbeitstag planen |
| Absage per E-Mail senden | E-Mail (sendEmail) | Workflow-System | Bewerber abgelehnt |
| Arbeitsvertrag erstellen und ersten Arbeitstag planen | Mensch | Personalabteilung | Antwort des Bewerbers zum Vertrag erfassen |
| Bewerber abgelehnt | Ende | Workflow-System |  |
| Antwort des Bewerbers zum Vertrag erfassen | Mensch | Personalabteilung | Vertrag vom Bewerber angenommen? |
| Vertrag vom Bewerber angenommen? | Entscheidung | Personalabteilung | ja: Person erfolgreich eingestellt; nein: Einstellung nicht zustande gekommen |
| Person erfolgreich eingestellt | Ende | Personalabteilung |  |
| Einstellung nicht zustande gekommen | Ende | Personalabteilung |  |

**Startformular:** Position (`position`), Anzahl der Stellen (`headcount`), Frühester Eintrittstermin (`startDate`), Erforderlicher Führerschein (`requiredLicense`), Staplerschein erforderlich (`forkliftLicense`), Begründung des Bedarfs (`reason`).

## Externe Dienste

| Dienst | Wofür | Bei Ausfall |
|---|---|---|
| GitHub `wetterwerk-pricelist` | Preisliste | Auftrag: Störung in Cockpit, nach Behebung Job wiederholen. Wertschöpfung: gleiche Regeln sind im Skript hinterlegt |
| Nominatim | Adresse zu Koordinaten | Prozess läuft weiter, Hinweis im Formular |
| OSRM | Strecke | Prozess läuft weiter, Hinweis im Formular |
| Open-Meteo | Vorhersage und Wetterarchiv | Prozess läuft weiter, Hinweis im Formular |
| Autobahn-API | Meldungen auf der Route | Prozess läuft weiter, Hinweis im Formular |

Die Lieferadresse wird an Nominatim, OSRM und Open-Meteo übertragen.

## Prüfung aus vier Blickwinkeln (19.12.2026)

| Blickwinkel | Befund | Behoben durch |
|---|---|---|
| Kunde | Auftrags-E-Mails wurden nur simuliert | E-Mail-Tasks mit Topic `sendEmail` |
| Kunde | Absage nannte interne Kreditdaten | neuer Absagetext |
| Kunde | Späterer Liefertermin ohne Erklärung | E-Mail nennt Wunschtermin und Grund |
| Kunde | Ersatz zugesagt, aber ohne gefundenen Auftrag liefert niemand | Aufgabe „Lieferauftrag von Hand anlegen“ |
| Prozessanalyst | Bestätigter Auftrag startete keine Wertschöpfung | Schritt „Lieferauftrag an Wertschöpfung übergeben“ |
| Prozessanalyst | Kommissionierung auch ohne Wareneingang | Entscheidung „Ware eingegangen?“ |
| Prozessanalyst | Vier Aufgaben ohne Beschreibung | Beschreibungen ergänzt |
| Entwickler | Ungültige E-Mail, vergangene Termine wurden angenommen | Prüfung beim Start oder Abschluss |
| Entwickler | Auftragsnummern konnten doppelt vorkommen | Prüfung gegen die Historie |
| Geschäftsführung | Angebot außerhalb des Liefergebiets nicht ablehnbar | Entscheidung „Angebot versenden?“ |
| Geschäftsführung | Gutschrift nach oben unbegrenzt | höchstens der Auftragswert, wenn der Auftrag bekannt ist |

## Getestet

28 Prüfungen über REST gegen Camunda 7.23 plus der Zweig „Ware vorrätig“, alle bestanden, keine Störungen: alle Gateway-Zweige des Hauptablaufs, 7-Tage-Frist, abgelehnte Eingaben, Übergaben zwischen den Prozessen. E-Mails liefen auf ein Test-Topic und wurden nicht versendet.

## Bekannte Grenzen

- Die drei UiPath-Bots fehlen noch (Prüfpunkte 3.09 und 3.40 bis 3.44). Kreditlimit und Journal sind bis dahin Aufgaben von Hand.
- Offene Rechnungen sind Beispieldaten, die Preise sind Modellwerte.
- Eine Recruiting-Instanz bearbeitet genau eine Bewerbung. Bei einer Absage wird für die Stelle neu gestartet; die Anzahl der Stellen steht nur zur Information in der Anzeige.
- Der E-Mail-Worker des Kurses meldet Versandfehler nicht an Camunda. Eine nicht zustellbare E-Mail wird wiederholt, ohne Störung im Cockpit.
- Die Gutschriftgrenze greift nicht, wenn der Auftrag nicht im System ist.
- Die lokale Umgebung ist nicht abgesichert (`demo`/`demo`, REST ohne Anmeldung). Nicht öffentlich erreichbar machen.
- Die öffentlichen Dienste haben Nutzungsgrenzen und keine Verfügbarkeitszusage.
- Der Partnertest (3C) steht noch aus.

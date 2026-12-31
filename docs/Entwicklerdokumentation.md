# Entwicklerdokumentation Team 06 · WetterWerk Baustoff-Logistik GmbH

Stand: 31.12.2026. Ablauftabellen, Skripte und E-Mail-Skripte stammen aus den BPMN-Dateien.

## Für wen diese Dokumentation ist

Für alle, die die Prozesse installieren, warten oder erweitern. Vorausgesetzt werden Grundkenntnisse in BPMN, Camunda 7 und JavaScript.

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

![Prozessdiagramm Auftrag und Bestellung](diagramme/auftrag-und-bestellung.svg)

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

![Prozessdiagramm Bonitätsprüfung](diagramme/bonitaetspruefung.svg)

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

![Prozessdiagramm Wertschöpfung mit Lieferung planen](diagramme/wertschoepfung.svg)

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

![Prozessdiagramm Service und Reklamation](diagramme/service-und-reklamation.svg)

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

![Prozessdiagramm Recruiting](diagramme/recruiting.svg)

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
| `Bot2_OrderJournal` | trägt bestätigte Aufträge ein | Auftrag ins Auftragsjournal eintragen | `rpa/data/Auftragsjournal.xlsx` (liest und schreibt) |
| `Bot3_CreditLimit` | trägt das Kreditlimit ein | Kreditlimit aus Finanztabelle lesen | `rpa/data/Finanztabelle.xlsx` (liest) |

Bot 2 und Bot 3 arbeiten alle offenen Aufgaben ihrer Art ab, höchstens 50 je Lauf. Bot 1 prüft nach jedem Start, ob sich das Formular geschlossen hat, und stoppt sonst mit einer Fehlermeldung. Bot 2 speichert jede Zeile vor dem Abschließen der Aufgabe und überspringt Auftragsnummern, die schon im Journal stehen.

### Elemente der Automatisierung

Alle Bots sind UiPath-Sequenzen und bedienen die Tasklist in Google Chrome. Argumente: `in_DataFolder` (Ordner mit den Excel-Dateien, muss auf jedem Rechner angepasst werden), `in_Username` und `in_Password` (Testbenutzer).

| Element | Wofür es in den Bots genutzt wird |
|---|---|
| Read Range | liest die Tabelle aus der Excel-Datei |
| Use Browser Chrome | öffnet die Tasklist; alle Klicks passieren darin |
| Try Catch „Login“ | meldet an, falls die Anmeldeseite offen ist; sonst geht es weiter |
| Type Into, Click, Select Item, Check | füllt Felder aus und klickt Schaltflächen |
| Delay | feste Pause von 1 bis 3 Sekunden, damit die Seite laden kann |
| For Each Row | Bot 1: ein Durchlauf je Zeile der Anfragen |
| Do While | Bot 2 und 3: solange es offene Aufgaben gibt, höchstens 50 |
| Try Catch in der Schleife | Bot 2 und 3: Suche nach der nächsten Aufgabe und Übernehmen (Claim) |
| Get Text | Bot 2 und 3: liest die Werte aus der geöffneten Aufgabe |
| If | Bot 1: Haken bei Witterungsempfindlichkeit; Bot 2: keine doppelte Auftragsnummer |
| Add Data Row, Append Range | Bot 2: schreibt die Zeile ins Journal |
| Assign | setzt Variablen: Bot 3 schlägt damit das Kreditlimit nach, die Bots zählen damit die erledigten Fälle |
| Manual Trigger | startet den Bot von Hand |
| Log Message | schreibt den Stand in das Protokoll |

Bot 2 liest je Aufgabe sechs Felder: Auftragsnummer, Kundennummer, Material, Lieferadresse, Wunschtermin und Auftragswert. Bot 3 liest die Kundennummer und sucht dazu das Kreditlimit in der Finanztabelle.

### Abläufe in UiPath Studio

Die Bilder zeigen den Ablauf der Bots in UiPath Studio, jeweils von oben nach unten.

#### Bot 1: Instanzen starten

<img src="screenshots/Bot1_StartInstanzen_1.png" width="420" alt="Bot 1: Instanzen starten, Teil 1 von 2">

<img src="screenshots/Bot1_StartInstanzen_2.png" width="420" alt="Bot 1: Instanzen starten, Teil 2 von 2">

#### Bot 2: Auftragsjournal

<img src="screenshots/Bot2_Auftragsjournal_1.png" width="420" alt="Bot 2: Auftragsjournal, Teil 1 von 4">

<img src="screenshots/Bot2_Auftragsjournal_2.png" width="420" alt="Bot 2: Auftragsjournal, Teil 2 von 4">

<img src="screenshots/Bot2_Auftragsjournal_3.png" width="420" alt="Bot 2: Auftragsjournal, Teil 3 von 4">

<img src="screenshots/Bot2_Auftragsjournal_4.png" width="420" alt="Bot 2: Auftragsjournal, Teil 4 von 4">

#### Bot 3: Kreditlimit

<img src="screenshots/Bot3_Kreditlimit_1.png" width="420" alt="Bot 3: Kreditlimit, Teil 1 von 2">

<img src="screenshots/Bot3_Kreditlimit_2.png" width="420" alt="Bot 3: Kreditlimit, Teil 2 von 2">

## Entscheidungen (Gateways)

Einige Variablen der Bedingungen entstehen erst beim Abschließen einer Aufgabe: Ein Listener-Skript im Modell wandelt die Auswahl „ja/nein“ in einen Wahrheitswert um.

| Variable | Gesetzt beim Abschließen von |
|---|---|
| `offerApproved` | Angebot prüfen und freigeben |
| `offerAccepted` | Antwort des Kunden erfassen |
| `qualified` | Bewerbungen sichten und Pflichtvoraussetzungen prüfen |
| `offerContract` | Bewerbungsgespräch planen und durchführen |
| `contractAccepted` | Antwort des Bewerbers zum Vertrag erfassen |
| `complaintJustified` | Reklamation prüfen |

### Auftrag und Bestellung

| Gateway | Beschriftung des Wegs | Bedingung | Weiter mit |
|---|---|---|---|
| Angebot angenommen? | nein | `${!offerAccepted}` | Angebot abgelehnt |
| Angebot angenommen? | ja | `${offerAccepted}` | Bonitätsprüfung durchführen |
| Bonität freigegeben? | nein | `${!creditApproved}` | Zusammenführung vor „Absage per E-Mail an Kunden senden“ |
| Bonität freigegeben? | ja | `${creditApproved}` | Auftragsbestätigung per E-Mail senden |
| Angebot versenden? | ja | `${execution.getVariable('offerApproved') != false}` | Angebot per E-Mail an Kunden senden |
| Angebot versenden? | nein | `${execution.getVariable('offerApproved') == false}` | Zusammenführung vor „Absage per E-Mail an Kunden senden“ |
| Zusammenführung (ohne Beschriftung) | – | keine | Absage per E-Mail an Kunden senden |

### Bonitätsprüfung

| Gateway | Beschriftung des Wegs | Bedingung | Weiter mit |
|---|---|---|---|
| Kreditlimit überschritten? | nein | `${!limitExceeded}` | Zusammenführung vor „Ergebnis speichern und zurückgeben“ |
| Kreditlimit überschritten? | ja | `${limitExceeded}` | Fall prüfen und Sonderfreigabe entscheiden |
| Zusammenführung (ohne Beschriftung) | – | keine | Ergebnis speichern und zurückgeben |

### Wertschöpfung mit Lieferung planen

| Gateway | Beschriftung des Wegs | Bedingung | Weiter mit |
|---|---|---|---|
| Alle Artikel vorrätig? | ja | `#{allInStock}` | Zusammenführung vor „Lieferung planen“ |
| Alle Artikel vorrätig? | nein | `#{!allInStock}` | Fehlende Ware nachbestellen |
| Zusammenführung (ohne Beschriftung) | – | keine | Lieferung planen |
| Ware eingegangen? | ja | `#{goodsReceived}` | Zusammenführung vor „Lieferung planen“ |
| Ware eingegangen? | nein | `#{!goodsReceived}` | Zusammenführung vor „Wareneingang prüfen“ |
| Zusammenführung (ohne Beschriftung) | – | keine | Wareneingang prüfen |
| Zusammenführung (ohne Beschriftung) | – | keine | Wettervorhersage via Open-Meteo abrufen |
| Wetter am geplanten Liefertag geeignet? | nein | `#{!weatherSuitable}` | Nächsten passenden Liefertag vorschlagen |
| Wetter am geplanten Liefertag geeignet? | ja | `#{weatherSuitable}` | Staumeldungen über Autobahn-API des Bundes abrufen |

### Service und Reklamation

| Gateway | Beschriftung des Wegs | Bedingung | Weiter mit |
|---|---|---|---|
| Reklamation berechtigt? | ja | `#{complaintJustified}` | Ersatz oder Gutschrift? |
| Reklamation berechtigt? | nein | `#{!complaintJustified}` | Ablehnung an Kunden senden |
| Ersatz oder Gutschrift? | Ersatzlieferung | `#{resolution == 'Ersatzlieferung'}` | Lieferauftrag für Ersatz erzeugen |
| Ersatz oder Gutschrift? | Gutschrift | `#{resolution != 'Ersatzlieferung'}` | Gutschrift erstellen |
| Zusammenführung (ohne Beschriftung) | – | keine | Abschluss-E-Mail senden |
| Lieferauftrag gestartet? | ja | `${replacementStarted}` | Zusammenführung vor „Abschluss-E-Mail senden“ |
| Lieferauftrag gestartet? | nein | `${!replacementStarted}` | Lieferauftrag von Hand anlegen |

### Recruiting

| Gateway | Beschriftung des Wegs | Bedingung | Weiter mit |
|---|---|---|---|
| Erfüllt Bewerber die Voraussetzungen? | nein | `#{!qualified}` | Absage per E-Mail senden |
| Erfüllt Bewerber die Voraussetzungen? | ja | `#{qualified}` | Bewerbungsgespräch planen und durchführen |
| Zusage nach Gespräch? | nein | `#{!offerContract}` | Absage per E-Mail senden |
| Zusage nach Gespräch? | ja | `#{offerContract}` | Arbeitsvertrag erstellen und ersten Arbeitstag planen |
| Vertrag vom Bewerber angenommen? | ja | `#{contractAccepted}` | Person erfolgreich eingestellt |
| Vertrag vom Bewerber angenommen? | nein | `#{!contractAccepted}` | Einstellung nicht zustande gekommen |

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
| Wettergrenzen aus der Preisliste: Zement und Putz/Mörtel vertragen weder Regen noch Frost, Gipskarton und Dämmstoffe keinen Regen. Konzeption: Zement und Gipskarton kein Regen, Putz/Mörtel kein Frost | Eine Quelle für Preise und Grenzwerte |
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

Die Prozesse wurden über REST gegen Camunda 7.23 geprüft, ohne Störungen. Geänderte Formulare und Diagramme wurden im Browser angesehen. E-Mails liefen auf ein Test-Topic und wurden nicht versendet.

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

## Skripte

Jedes Skript ist in JavaScript geschrieben und steht im Modell. Der Code ist unverändert übernommen.

### Auftrag und Bestellung · Preisliste von GitHub abrufen und Angebot kalkulieren

Task-ID `Task_CalculateOffer`. Holt die Preisliste von GitHub und berechnet Staffelpreis, Mengenrabatt und Warenwert. Fehlt das Material in der Liste, bricht der Schritt mit einem Fehler ab.

```javascript

// Task_CalculateOffer: fetch price list from GitHub, apply tiered price and volume discount.
// Input: material (enum key), quantity (long). Output: goods values for the offer.
var PRICE_LIST_URL = 'https://raw.githubusercontent.com/sphinxorigin/wetterwerk-pricelist/refs/heads/main/price-list.json';

function httpGet(url) {
  var HttpClient = Java.type('java.net.http.HttpClient');
  var HttpRequest = Java.type('java.net.http.HttpRequest');
  var HttpResponse = Java.type('java.net.http.HttpResponse');
  var URI = Java.type('java.net.URI');
  var Duration = Java.type('java.time.Duration');
  var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(10))
    .header('User-Agent', 'WetterWerk-Team06-HTW/1.0').GET().build();
  var response = client.send(request, HttpResponse.BodyHandlers.ofString());
  if (response.statusCode() !== 200) {
    throw new Error('HTTP ' + response.statusCode() + ' for ' + url);
  }
  return JSON.parse(response.body());
}
function round2(x) { return Math.round(x * 100) / 100; }
function euro(x) { return round2(x).toFixed(2).replace('.', ',') + ' EUR'; }

var priceList = httpGet(PRICE_LIST_URL);
var materialKey = String(execution.getVariable('material'));
var quantity = Number(execution.getVariable('quantity'));

var item = null;
for (var i = 0; i < priceList.materials.length; i++) {
  if (priceList.materials[i].key === materialKey) { item = priceList.materials[i]; }
}
if (item === null) { throw new Error('Material not in price list: ' + materialKey); }

// Tiered price: highest tier whose minQuantity is reached
var unitPrice = item.priceTiers[0].unitPrice;
for (var t = 0; t < item.priceTiers.length; t++) {
  if (quantity >= item.priceTiers[t].minQuantity) { unitPrice = item.priceTiers[t].unitPrice; }
}
var goodsGross = round2(unitPrice * quantity);

// Volume discount on the goods value
var discountPercent = 0;
for (var d = 0; d < priceList.volumeDiscounts.length; d++) {
  if (goodsGross >= priceList.volumeDiscounts[d].minGoodsNet) { discountPercent = priceList.volumeDiscounts[d].percent; }
}
var discountAmount = round2(goodsGross * discountPercent / 100);
var goodsNet = round2(goodsGross - discountAmount);

execution.setVariable('materialName', item.name + ' (' + item.product + ')');
execution.setVariable('unit', item.unit);
execution.setVariable('unitPrice', unitPrice);
execution.setVariable('discountPercent', discountPercent);
execution.setVariable('goodsNet', goodsNet);
execution.setVariable('vatRate', priceList.vatRate);
execution.setVariable('deliveryRules', JSON.stringify(priceList.delivery));
execution.setVariable('warehouse', JSON.stringify(priceList.warehouse));
execution.setVariable('weatherSensitiveByList', item.frostSensitive || item.rainSensitive);
// Display texts for the forms (generated forms show strings)
execution.setVariable('materialShort', quantity + ' × ' + item.name + ' (' + item.unit + ')');
execution.setVariable('materialText', quantity + ' × ' + item.name + ' (' + item.product + ', Einheit: ' + item.unit + ')');
execution.setVariable('goodsText', quantity + ' x ' + euro(unitPrice) + ' = ' + euro(goodsGross)
  + (discountPercent > 0 ? ', minus ' + discountPercent + ' % Mengenrabatt (' + euro(discountAmount) + ') = ' + euro(goodsNet) : ''));
```

### Auftrag und Bestellung · Fahrtstrecke und Fahrtkosten über OSRM ermitteln

Task-ID `Task_CalculateDelivery`. Sucht die Koordinaten der Lieferadresse (Nominatim), holt die Fahrtstrecke (OSRM) und berechnet Lieferkosten, Netto, Mehrwertsteuer und Brutto. Wird die Adresse nicht gefunden, steht ein Hinweis im Angebot.

```javascript

// Task_CalculateDelivery: geocode the delivery address, get the road distance from OSRM,
// calculate delivery cost and the offer totals.
function httpGet(url) {
  var HttpClient = Java.type('java.net.http.HttpClient');
  var HttpRequest = Java.type('java.net.http.HttpRequest');
  var HttpResponse = Java.type('java.net.http.HttpResponse');
  var URI = Java.type('java.net.URI');
  var Duration = Java.type('java.time.Duration');
  var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(10))
    .header('User-Agent', 'WetterWerk-Team06-HTW/1.0 (student project)').GET().build();
  var response = client.send(request, HttpResponse.BodyHandlers.ofString());
  if (response.statusCode() !== 200) {
    throw new Error('HTTP ' + response.statusCode() + ' for ' + url);
  }
  return JSON.parse(response.body());
}
function round2(x) { return Math.round(x * 100) / 100; }
function km(x) { return String(x).replace('.', ',') + ' km'; }
function euro(x) { return round2(x).toFixed(2).replace('.', ',') + ' EUR'; }

var rules = JSON.parse(String(execution.getVariable('deliveryRules')));
var warehouse = JSON.parse(String(execution.getVariable('warehouse')));
var address = String(execution.getVariable('deliveryAddress'));
var goodsNet = Number(execution.getVariable('goodsNet'));
var vatRate = Number(execution.getVariable('vatRate'));

var distanceKm = null;
var routeNote = '';
try {
  // 1. Address -> coordinates (OpenStreetMap Nominatim)
  var geo = httpGet('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q='
    + encodeURIComponent(address));
  if (geo.length === 0) { throw new Error('Adresse nicht gefunden'); }
  var lat = Number(geo[0].lat), lon = Number(geo[0].lon);
  // 2. Road distance warehouse -> address (OSRM, coordinates as lon,lat)
  var route = httpGet('https://router.project-osrm.org/route/v1/driving/'
    + warehouse.longitude + ',' + warehouse.latitude + ';' + lon + ',' + lat + '?overview=false');
  if (route.code !== 'Ok') { throw new Error('OSRM: ' + route.code); }
  distanceKm = Math.round(route.routes[0].distance / 100) / 10;
} catch (e) {
  routeNote = 'Entfernung nicht ermittelt (' + (e.message || e) + '). Bitte im Angebot pruefen.';
}

var deliveryCost = 0;
var deliveryText;
if (distanceKm === null) {
  deliveryCost = rules.baseFee;
  deliveryText = euro(deliveryCost) + ' Grundpauschale. ' + routeNote;
} else if (goodsNet >= rules.freeDeliveryFromNet) {
  deliveryText = km(distanceKm) + ', Lieferung frei (Warenwert ab ' + euro(rules.freeDeliveryFromNet) + ')';
} else {
  deliveryCost = round2(rules.baseFee + rules.pricePerKm * distanceKm);
  deliveryText = km(distanceKm) + ': ' + euro(rules.baseFee) + ' + ' + km(distanceKm) + ' x ' + euro(rules.pricePerKm) + ' = ' + euro(deliveryCost);
}
var outOfArea = distanceKm !== null && distanceKm > rules.maxKm;
if (outOfArea) { deliveryText += '. ACHTUNG: ausserhalb des Liefergebiets (' + km(rules.maxKm) + ').'; }

var netTotal = round2(goodsNet + deliveryCost);
var vat = round2(netTotal * vatRate);
var grossTotal = round2(netTotal + vat);

execution.setVariable('offerWarning', distanceKm === null ? 'ACHTUNG: Adresse nicht gefunden. Lieferkosten von Hand eintragen.'
  : (outOfArea ? 'ACHTUNG: außerhalb des Liefergebiets (' + km(distanceKm) + ').' : 'Keine Hinweise.'));
execution.setVariable('desiredDateText', String(new (Java.type('java.text.SimpleDateFormat'))('dd.MM.yyyy').format(execution.getVariable('desiredDate'))));
execution.setVariable('distanceKm', distanceKm === null ? -1 : distanceKm);
execution.setVariable('outOfArea', outOfArea);
execution.setVariable('deliveryCost', deliveryCost);
execution.setVariable('netTotal', netTotal);
execution.setVariable('grossTotal', grossTotal);
execution.setVariable('orderValue', grossTotal);
execution.setVariable('deliveryText', deliveryText);
execution.setVariable('totalText', 'Netto ' + euro(netTotal) + ' + 19 % MwSt. ' + euro(vat) + ' = Brutto ' + euro(grossTotal));
```

### Auftrag und Bestellung · Lieferauftrag an Wertschöpfung übergeben

Task-ID `Task_StartValueCreation`. Startet den Prozess Wertschöpfung mit den Daten des bestätigten Auftrags. Liegt der Wunschtermin in der Vergangenheit, gilt das heutige Datum.

```javascript
// Start the value creation process with the data of the confirmed order.
var JDate = Java.type("java.util.Date");
var vars = new (Java.type("java.util.HashMap"))();
["orderNumber", "customerEmail", "material", "quantity", "deliveryAddress", "weatherSensitive"].forEach(function (n) { vars.put(n, execution.getVariable(n)); });
var wanted = execution.getVariable("desiredDate");
vars.put("desiredDate", wanted.getTime() < new JDate().getTime() ? new JDate() : wanted);
execution.getProcessEngineServices().getRuntimeService().startProcessInstanceByKey("Process_ValueCreation", String(execution.getVariable("orderNumber")), vars);
```

### Bonitätsprüfung · Offene Rechnungen ermitteln

Task-ID `Task_GetOpenInvoices`. Liest die offenen Rechnungen zur Kundennummer. Die Werte sind Beispieldaten, solange keine Buchhaltung angebunden ist.

```javascript

// Task_GetOpenInvoices: open invoices of the customer.
// Demo data until the accounting system is connected (customer number -> open amount in EUR).
var OPEN_INVOICES = { '100234': 4200.00, '100235': 0, '100236': 18500.00, '100237': 950.50 };
var customer = String(execution.getVariable('customerNumber'));
var open = OPEN_INVOICES.hasOwnProperty(customer) ? OPEN_INVOICES[customer] : 0;
execution.setVariable('openInvoices', open);
```

### Bonitätsprüfung · Auftragswert zu offenen Rechnungen addieren

Task-ID `Task_AddOrderValue`. Addiert den Auftragswert zu den offenen Rechnungen.

```javascript

// Task_AddOrderValue: open invoices + new order value = total exposure
var exposure = Math.round((Number(execution.getVariable('openInvoices')) + Number(execution.getVariable('orderValue'))) * 100) / 100;
execution.setVariable('totalExposure', exposure);
```

### Bonitätsprüfung · Summe mit Kreditlimit vergleichen

Task-ID `Task_CompareLimit`. Vergleicht die Summe mit dem Kreditlimit und bereitet die Anzeigetexte vor.

```javascript

// Task_CompareLimit: is the credit limit exceeded?
function euro(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ',') + ' EUR'; }
var exposure = Number(execution.getVariable('totalExposure'));
var limit = Number(execution.getVariable('creditLimit'));
execution.setVariable('limitExceeded', exposure > limit);
execution.setVariable('openText', euro(Number(execution.getVariable('openInvoices'))));
execution.setVariable('exposureText', euro(exposure));
execution.setVariable('limitText', euro(limit));
execution.setVariable('overText', exposure > limit ? 'Limit um ' + euro(exposure - limit) + ' überschritten' : 'Limit eingehalten');
execution.setVariable('creditSummary', 'Offene Rechnungen ' + euro(Number(execution.getVariable('openInvoices')))
  + ' + Auftrag ' + euro(Number(execution.getVariable('orderValue'))) + ' = ' + euro(exposure)
  + ' bei Kreditlimit ' + euro(limit) + (exposure > limit ? ' (UEBERSCHRITTEN)' : ' (eingehalten)'));
```

### Bonitätsprüfung · Ergebnis speichern und zurückgeben

Task-ID `Task_SaveResult`. Speichert, ob der Auftrag freigegeben ist, mit Begründung und Zeitpunkt.

```javascript

// Task_SaveResult: store the result and hand it back to the order process
var exceeded = execution.getVariable('limitExceeded') === true;
var special = execution.getVariable('specialApproval') === true;
var approved = !exceeded || special;
var reason = !exceeded ? 'Kreditlimit eingehalten' : (special ? 'Sonderfreigabe durch Buchhaltung' : 'Kreditlimit ueberschritten, keine Sonderfreigabe');
execution.setVariable('creditApproved', approved);
execution.setVariable('creditCheckResult', (approved ? 'Freigegeben: ' : 'Abgelehnt: ') + reason);
execution.setVariable('creditCheckedAt', new (Java.type('java.util.Date'))());
```

### Wertschöpfung mit Lieferung planen · Wettervorhersage via Open-Meteo abrufen

Task-ID `Task_FetchForecast`. Verschiebt Sonn- und Feiertage auf den nächsten Werktag und holt die Vorhersage für die Lieferadresse (Open-Meteo). Regen ab 1 mm und Temperaturen bis 0 °C werden gemerkt. Fehler halten den Prozess nicht an.

```javascript
function getJson(address) {
  var URL = Java.type("java.net.URL");
  var Scanner = Java.type("java.util.Scanner");
  var con = new URL(address).openConnection();
  con.setConnectTimeout(10000);
  con.setReadTimeout(10000);
  con.setRequestProperty("User-Agent", "WetterWerk-Team06-HTW/1.0 (student project)");
  if (con.getResponseCode() != 200) { throw new Error("Status " + con.getResponseCode()); }
  var scanner = new Scanner(con.getInputStream(), "UTF-8").useDelimiter("\\A");
  var text = scanner.hasNext() ? scanner.next() : "";
  scanner.close();
  return JSON.parse(String(text));
}
// Weather forecast (Open-Meteo) for the delivery address on the planned day. Errors never stop the process.
var Format = Java.type("java.text.SimpleDateFormat");
var JDate = Java.type("java.util.Date");
var iso = new Format("yyyy-MM-dd");
var planned = execution.hasVariable("plannedDate") ? execution.getVariable("plannedDate") : execution.getVariable("desiredDate");
var today = new JDate();
if (String(iso.format(planned)) < String(iso.format(today))) { planned = today; }
var LocalDate = Java.type("java.time.LocalDate");
function isOff(d) {
  if (d.getDayOfWeek().getValue() == 7) { return true; }
  var y = d.getYear(), a = y % 19, b = Math.floor(y / 100), c = y % 100;
  var h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  var easter = LocalDate.of(y, Math.floor(n / 31), (n % 31) + 1);
  var md = d.getMonthValue() * 100 + d.getDayOfMonth();
  if ([101, 501, 1003, 1225, 1226].indexOf(md) >= 0) { return true; }
  return [-2, 1, 39, 50].some(function (k) { return easter.plusDays(k).equals(d); });
}
var local = LocalDate.parse(String(iso.format(planned)));
while (isOff(local)) { local = local.plusDays(1); }
planned = iso.parse(local.toString());
execution.setVariable("plannedDate", planned);
var day = String(iso.format(planned));
var dayText = String(new Format("dd.MM.yyyy").format(planned));
var rain = false, frost = false, available = false, summary;
try {
  if (!execution.hasVariable("latitude")) {
    var geo = getJson("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q="
      + encodeURIComponent(String(execution.getVariable("deliveryAddress"))));
    if (geo.length == 0) { throw new Error("Adresse nicht gefunden"); }
    execution.setVariable("latitude", String(geo[0].lat));
    execution.setVariable("longitude", String(geo[0].lon));
  }
  if (planned.getTime() - today.getTime() > 15 * 24 * 60 * 60 * 1000) { throw new Error("Vorhersage reicht nur 16 Tage weit"); }
  var data = getJson("https://api.open-meteo.com/v1/forecast?latitude=" + execution.getVariable("latitude")
    + "&longitude=" + execution.getVariable("longitude") + "&start_date=" + day + "&end_date=" + day
    + "&daily=precipitation_sum,temperature_2m_min,temperature_2m_max&timezone=Europe%2FBerlin");
  var mm = data.daily.precipitation_sum[0], tmin = data.daily.temperature_2m_min[0], tmax = data.daily.temperature_2m_max[0];
  if (mm === null || tmin === null) { throw new Error("noch keine Vorhersage"); }
  rain = mm >= 1.0;
  frost = tmin <= 0;
  available = true;
  summary = dayText + ": Niederschlag " + String(mm).replace(".", ",") + " mm, Temperatur " + String(tmin).replace(".", ",")
    + " bis " + String(tmax).replace(".", ",") + " °C. Quelle: Open-Meteo.";
} catch (e) {
  summary = dayText + ": Keine Wettervorhersage verfügbar (" + (e.message || e) + "). Bitte manuell prüfen.";
}
// Test help: simulateBadWeather = true forces rain and frost once.
if (execution.hasVariable("simulateBadWeather") && execution.getVariable("simulateBadWeather") == true) {
  rain = true; frost = true; summary = dayText + ": Regen und Frost (Simulation).";
}
execution.setVariable("rainExpected", rain);
execution.setVariable("frostExpected", frost);
execution.setVariable("forecastAvailable", available);
execution.setVariable("weatherSummary", summary);
```

### Wertschöpfung mit Lieferung planen · Warengrenzwerte prüfen

Task-ID `Task_CheckLimits`. Prüft, ob das Material bei diesem Wetter geliefert werden kann. Nach zehn Verschiebungen geht der Prozess mit einem Warnhinweis weiter.

```javascript
function getJson(address) {
  var URL = Java.type("java.net.URL");
  var Scanner = Java.type("java.util.Scanner");
  var con = new URL(address).openConnection();
  con.setConnectTimeout(10000);
  con.setReadTimeout(10000);
  con.setRequestProperty("User-Agent", "WetterWerk-Team06-HTW/1.0 (student project)");
  if (con.getResponseCode() != 200) { throw new Error("Status " + con.getResponseCode()); }
  var scanner = new Scanner(con.getInputStream(), "UTF-8").useDelimiter("\\A");
  var text = scanner.hasNext() ? scanner.next() : "";
  scanner.close();
  return JSON.parse(String(text));
}
// Which weather harms this material? Source: price list on GitHub, fallback with the same values.
var rules = { cement: [true, true], plaster_mortar: [true, true], plasterboard: [true, false], insulation: [true, false], bricks: [false, false], timber: [false, false] };
var key = String(execution.getVariable("material"));
var rainSensitive = rules[key] ? rules[key][0] : false;
var frostSensitive = rules[key] ? rules[key][1] : false;
try {
  var list = getJson("https://raw.githubusercontent.com/sphinxorigin/wetterwerk-pricelist/refs/heads/main/price-list.json");
  for (var i = 0; i < list.materials.length; i++) {
    if (list.materials[i].key === key) { rainSensitive = list.materials[i].rainSensitive; frostSensitive = list.materials[i].frostSensitive; }
  }
} catch (e) { }
if (execution.getVariable("weatherSensitive") == true) { rainSensitive = true; frostSensitive = true; }
var suitable = !(rainSensitive && execution.getVariable("rainExpected")) && !(frostSensitive && execution.getVariable("frostExpected"));
var attempts = execution.hasVariable("dateAttempts") ? Number(execution.getVariable("dateAttempts")) : 0;
if (!suitable && attempts >= 10) {
  suitable = true;
  execution.setVariable("weatherSummary", execution.getVariable("weatherSummary") + " ACHTUNG: In 10 Tagen kein geeigneter Liefertag, bitte mit dem Kunden klären.");
}
execution.setVariable("weatherSuitable", suitable);
```

### Wertschöpfung mit Lieferung planen · Nächsten passenden Liefertag vorschlagen

Task-ID `Task_ProposeDate`. Setzt den Liefertag einen Tag weiter. Danach wird das Wetter erneut geprüft.

```javascript
var cal = Java.type("java.util.Calendar").getInstance();
cal.setTime(execution.getVariable("plannedDate"));
cal.add(5, 1);
var d = cal.getTime();
execution.setVariable("weatherShifted", true);
execution.setVariable("plannedDate", d);
execution.setVariable("dateAttempts", (execution.hasVariable("dateAttempts") ? Number(execution.getVariable("dateAttempts")) : 0) + 1);
execution.setVariable("simulateBadWeather", false);
```

### Wertschöpfung mit Lieferung planen · Staumeldungen über Autobahn-API des Bundes abrufen

Task-ID `Task_FetchTraffic`. Sucht auf den Autobahnen der Route nach Warnungen, Sperrungen und Baustellen (Autobahn-API). Das Ergebnis ist ein Hinweis für die Disposition.

```javascript
function getJson(address) {
  var URL = Java.type("java.net.URL");
  var Scanner = Java.type("java.util.Scanner");
  var con = new URL(address).openConnection();
  con.setConnectTimeout(10000);
  con.setReadTimeout(10000);
  con.setRequestProperty("User-Agent", "WetterWerk-Team06-HTW/1.0 (student project)");
  if (con.getResponseCode() != 200) { throw new Error("Status " + con.getResponseCode()); }
  var scanner = new Scanner(con.getInputStream(), "UTF-8").useDelimiter("\\A");
  var text = scanner.hasNext() ? scanner.next() : "";
  scanner.close();
  return JSON.parse(String(text));
}
// Road works, closures and warnings (Autobahn API) on the motorways of the OSRM route from the warehouse.
var note;
try {
  if (!execution.hasVariable("latitude")) { throw new Error("Adresse nicht gefunden"); }
  var route = getJson("https://router.project-osrm.org/route/v1/driving/13.2567,52.2997;" + execution.getVariable("longitude") + ","
    + execution.getVariable("latitude") + "?steps=true&overview=full&geometries=geojson").routes[0];
  var roads = [], skipped = 0;
  route.legs[0].steps.forEach(function (s) {
    String(s.ref || "").split(";").forEach(function (r) {
      var m = r.trim().match(/^A (\d+)$/);
      if (m && roads.indexOf("A" + m[1]) < 0) { if (roads.length < 6) { roads.push("A" + m[1]); } else { skipped++; } }
    });
  });
  var points = route.geometry.coordinates;
  var near = function (c) {
    for (var i = 0; i < points.length; i++) {
      var dx = (Number(c.long) - points[i][0]) * 68, dy = (Number(c.lat) - points[i][1]) * 111;
      if (dx * dx + dy * dy < 4) { return true; }
    }
    return false;
  };
  var hits = [];
  roads.forEach(function (road) {
    [["warning", "Stau/Warnung"], ["closure", "Sperrung"], ["roadworks", "Baustelle"]].forEach(function (kind) {
      var items = [];
      try { items = getJson("https://verkehr.autobahn.de/o/autobahn/" + road + "/services/" + kind[0])[kind[0]] || []; } catch (x) { skipped++; }
      items.forEach(function (it) { if (it.coordinate && near(it.coordinate)) { hits.push(kind[1] + " " + it.title); } });
    });
  });
  if (roads.length == 0) { note = "Route ohne Autobahnabschnitt."; }
  else if (hits.length == 0) { note = "Keine Meldungen auf der Route (" + roads.join(", ") + "). Quelle: Autobahn-API."; }
  else { note = hits.length + " Meldung(en) auf der Route (" + roads.join(", ") + "): " + hits.slice(0, 5).join(" | ") + ". Quelle: Autobahn-API."; }
} catch (e) {
  note = "Verkehrslage nicht abrufbar (" + (e.message || e) + "). Bitte manuell prüfen.";
}
if (execution.hasVariable("simulateJam") && execution.getVariable("simulateJam") == true) { note = "Stau auf der Route, spätere Abfahrt einplanen (Simulation)."; }
if (typeof skipped !== "undefined" && skipped > 0) { note = "Unvollständig (" + skipped + " Abfragen ohne Ergebnis). " + note; }
execution.setVariable("trafficNote", String("Stand heute: " + note).substring(0, 1000));
var text = String(new (Java.type("java.text.SimpleDateFormat"))("dd.MM.yyyy").format(execution.getVariable("plannedDate")));
execution.setVariable("plannedDateText", text);
execution.setVariable("deliveryDateFinal", text);
var hint = "Keine Hinweise.";
var summary = String(execution.getVariable("weatherSummary"));
if (summary.indexOf("ACHTUNG") >= 0) { hint = "ACHTUNG: Kein geeigneter Tag gefunden. Mit dem Kunden klären."; }
else if (execution.getVariable("forecastAvailable") != true) { hint = "ACHTUNG: Keine Wettervorhersage. Wetter selbst prüfen."; }
execution.setVariable("deliveryHint", hint);
```

### Service und Reklamation · Wetterdaten zum Liefertag abrufen

Task-ID `Task_FetchWeather`. Holt das Wetter am Liefertag zur Postleitzahl, damit ein Witterungsschaden beurteilt werden kann. Fehler stehen als Text im Feld und halten den Prozess nicht an.

```javascript
// Wetter am Liefertag abrufen: 1. Postleitzahl -> Koordinaten (Nominatim/OpenStreetMap), 2. Tageswerte (Open-Meteo).
// Ein Fehler darf den Prozess nie anhalten: Dann steht der Grund im Feld "Wetter zum Liefertag".
function getJson(address) {
  var URL = Java.type("java.net.URL");
  var Scanner = Java.type("java.util.Scanner");
  var con = new URL(address).openConnection();
  con.setConnectTimeout(8000);
  con.setReadTimeout(8000);
  con.setRequestProperty("User-Agent", "WetterWerk-Studienprojekt");
  if (con.getResponseCode() != 200) { throw new Error("Dienst antwortet mit Status " + con.getResponseCode()); }
  var scanner = new Scanner(con.getInputStream(), "UTF-8").useDelimiter("\\A");
  var text = scanner.hasNext() ? scanner.next() : "";
  scanner.close();
  return JSON.parse(String(text));
}
function zahl(n) { return String(n).replace(".", ","); }

var summary;
var available = false;
try {
  var plz = String(execution.getVariable("deliveryPostalCode")).trim();
  if (!/^[0-9]{5}$/.test(plz)) { throw new Error("Postleitzahl ist ungültig"); }
  var Format = Java.type("java.text.SimpleDateFormat");
  var liefertag = execution.getVariable("deliveryDate");
  var day = String(new Format("yyyy-MM-dd").format(liefertag));
  var dayText = String(new Format("dd.MM.yyyy").format(liefertag));
  var today = String(new Format("yyyy-MM-dd").format(new (Java.type("java.util.Date"))()));
  if (day > today) { throw new Error("Lieferdatum " + dayText + " liegt in der Zukunft"); }

  var places = getJson("https://nominatim.openstreetmap.org/search?postalcode=" + plz + "&country=de&format=json&limit=1");
  if (places.length == 0) { throw new Error("Postleitzahl " + plz + " wurde nicht gefunden"); }
  var parts = String(places[0].display_name).split(", ");
  var ort = parts.length > 2 ? parts.slice(1, -1).join(", ") : parts[0];

  var weather = getJson("https://archive-api.open-meteo.com/v1/archive?latitude=" + places[0].lat + "&longitude=" + places[0].lon
    + "&start_date=" + day + "&end_date=" + day
    + "&daily=precipitation_sum,temperature_2m_min,temperature_2m_max,wind_speed_10m_max&timezone=Europe%2FBerlin");
  var d = weather.daily;
  var rain = d.precipitation_sum[0], tmin = d.temperature_2m_min[0], tmax = d.temperature_2m_max[0], wind = d.wind_speed_10m_max[0];
  if (rain === null || tmin === null || tmax === null || wind === null) { throw new Error("für den " + dayText + " liegen noch keine Werte vor"); }

  summary = ort + " (" + plz + "), " + dayText + ": Niederschlag " + zahl(rain) + " mm, Temperatur " + zahl(tmin) + " bis " + zahl(tmax)
    + " °C, Wind bis " + zahl(wind) + " km/h. Quelle: Open-Meteo.";
  available = true;
} catch (e) {
  summary = "Wetterdaten nicht verfügbar: " + (e.message ? e.message : e) + ". Bitte manuell prüfen.";
}
execution.setVariable("weatherSummary", summary);
execution.setVariable("weatherAvailable", available);
// Gutschriftbetrag vorbelegen, damit die Abschluss-E-Mail auch bei Ersatzlieferung einen Wert hat.
execution.setVariable("creditAmount", 0);
```

### Service und Reklamation · Lieferauftrag für Ersatz erzeugen

Task-ID `Task_CreateReplacementOrder`. Vergibt eine Nummer für die Ersatzlieferung, sucht den ursprünglichen Auftrag und startet damit die Wertschöpfung. Gibt es den Auftrag nicht, folgt die Aufgabe „Lieferauftrag von Hand anlegen“.

```javascript
// Replacement delivery: take material and address from the original order and start the value creation process.
var orderNumber = String(execution.getVariable("orderNumber"));
var replacement = orderNumber + "-E";
for (var n = 2; execution.getProcessEngineServices().getHistoryService().createHistoricVariableInstanceQuery().variableValueEquals("replacementOrderNumber", replacement).count() > 0; n++) { replacement = orderNumber + "-E" + n; }
execution.setVariable("replacementOrderNumber", replacement);
var note;
var history = execution.getProcessEngineServices().getHistoryService();
var hits = history.createHistoricVariableInstanceQuery().variableValueEquals("orderNumber", orderNumber).list();
var source = null;
for (var i = 0; i < hits.size(); i++) {
  var p = history.createHistoricProcessInstanceQuery().processInstanceId(hits.get(i).getProcessInstanceId()).singleResult();
  if (p != null && p.getProcessDefinitionKey() == "Process_Order") { source = p.getId(); }
}
if (source == null) {
  note = "Kein Auftrag zu " + orderNumber + " gefunden. Lieferauftrag bitte von Hand starten.";
} else {
  var values = {};
  var list = history.createHistoricVariableInstanceQuery().processInstanceId(source).list();
  for (var j = 0; j < list.size(); j++) { values[list.get(j).getName()] = list.get(j).getValue(); }
  var vars = new (Java.type("java.util.HashMap"))();
  vars.put("orderNumber", replacement);
  vars.put("customerEmail", execution.getVariable("customerEmail"));
  vars.put("material", values.material);
  vars.put("quantity", execution.getVariable("quantity"));
  vars.put("deliveryAddress", values.deliveryAddress);
  vars.put("desiredDate", new (Java.type("java.util.Date"))(new (Java.type("java.util.Date"))().getTime() + 7 * 24 * 60 * 60 * 1000));
  vars.put("weatherSensitive", values.weatherSensitive == true);
  try {
    execution.getProcessEngineServices().getRuntimeService().startProcessInstanceByKey("Process_ValueCreation", replacement, vars);
    note = "Lieferauftrag " + replacement + " in der Wertschöpfung gestartet.";
  } catch (e) {
    note = "Wertschöpfung konnte nicht gestartet werden. Lieferauftrag " + replacement + " bitte von Hand starten.";
  }
}
execution.setVariable("replacementNote", note);
execution.setVariable("replacementStarted", note.indexOf("gestartet.") > 0);
```

## E-Mails

Jede E-Mail ist ein External Task mit dem Topic `sendEmail`. Ein Skript beim Start des Schritts setzt `to`, `subject` und `mailText`; das E-Mail-Programm verschickt sie. Geschweifte Klammern stehen für Variablen.

### Auftrag und Bestellung · Angebot per E-Mail an Kunden senden

Task-ID `Task_SendOffer`. Schickt das Angebot an den Kunden. Hat der Vertrieb die Lieferkosten von Hand eingetragen, werden die Summen vorher neu berechnet.

```text
An: {customerEmail}
Betreff: Ihr Angebot der WetterWerk Baustoff-Logistik GmbH

Guten Tag,

vielen Dank für Ihre Anfrage. Unser Angebot für {materialText} mit Lieferung an {deliveryAddress} (Wunschtermin {desiredDateText}):
{totalText}. Darin enthalten: {Lieferkosten {deliveryCost} EUR netto | Lieferung frei}.

Das Angebot gilt sieben Tage. Bitte teilen Sie unserem Vertrieb mit, ob Sie es annehmen.

Hinweis: {offerNote}   (nur wenn ausgefüllt)

Freundliche Grüße
Ihr Vertrieb
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
function euro(v) { return Number(v).toFixed(2).replace(".", ",") + " EUR"; }
var manual = execution.getVariable("manualDeliveryCost");
if (manual != null) {
  var cost = Number(manual), net = Number(execution.getVariable("goodsNet")) + cost, vat = Math.round(net * Number(execution.getVariable("vatRate")) * 100) / 100;
  var gross = Math.round((net + vat) * 100) / 100;
  execution.setVariable("deliveryCost", cost);
  execution.setVariable("netTotal", net);
  execution.setVariable("grossTotal", gross);
  execution.setVariable("orderValue", gross);
  execution.setVariable("deliveryText", "Lieferkosten " + euro(cost));
  execution.setVariable("totalText", "Netto " + euro(net) + " + 19 % MwSt. " + euro(vat) + " = Brutto " + euro(gross));
}
var mailText = "Guten Tag,\n\n" + "vielen Dank für Ihre Anfrage. Unser Angebot für " + execution.getVariable("materialText") + " mit Lieferung an " + execution.getVariable("deliveryAddress") + " (Wunschtermin " + execution.getVariable("desiredDateText") + "):\n" + execution.getVariable("totalText") + ". Darin enthalten: " + (Number(execution.getVariable("deliveryCost")) > 0 ? "Lieferkosten " + Number(execution.getVariable("deliveryCost")).toFixed(2).replace(".", ",") + " EUR netto" : "Lieferung frei") + ".\n\nDas Angebot gilt sieben Tage. Bitte teilen Sie unserem Vertrieb mit, ob Sie es annehmen." + (execution.getVariable("offerNote") ? "\n\nHinweis: " + execution.getVariable("offerNote") : "") + "\n\nFreundliche Grüße\nIhr Vertrieb\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", "Ihr Angebot der WetterWerk Baustoff-Logistik GmbH");
execution.setVariable("mailText", mailText);
```

### Auftrag und Bestellung · Absage per E-Mail an Kunden senden

Task-ID `Task_SendRejection`. Absage, wenn die Anfrage nicht angenommen werden kann.

```text
An: {customerEmail}
Betreff: Ihre Anfrage bei der WetterWerk Baustoff-Logistik GmbH

Guten Tag,

vielen Dank für Ihre Anfrage über {materialText}. Leider können wir Ihre Anfrage nicht annehmen. Bei Fragen ist unser Vertrieb für Sie da.

Freundliche Grüße
Ihr Vertrieb
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
var mailText = "Guten Tag,\n\n" + "vielen Dank für Ihre Anfrage über " + execution.getVariable("materialText") + ". " + "Leider können wir Ihre Anfrage nicht annehmen." + " Bei Fragen ist unser Vertrieb für Sie da." + "\n\nFreundliche Grüße\nIhr Vertrieb\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", "Ihre Anfrage bei der WetterWerk Baustoff-Logistik GmbH");
execution.setVariable("mailText", mailText);
```

### Auftrag und Bestellung · Auftragsbestätigung per E-Mail senden

Task-ID `Task_SendConfirmation`. Vergibt die Auftragsnummer und bestätigt den Auftrag.

```text
An: {customerEmail}
Betreff: Auftragsbestätigung {orderNumber}

Guten Tag,

wir bestätigen Ihren Auftrag {orderNumber}: {materialText}, Lieferung an {deliveryAddress}, Wunschtermin {desiredDate}.
{totalText}.

Den endgültigen Liefertermin teilen wir Ihnen gesondert mit. Bitte nennen Sie bei Rückfragen und Reklamationen die Auftragsnummer {orderNumber}.

Freundliche Grüße
Ihr Vertrieb
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
var history = execution.getProcessEngineServices().getHistoryService();
var orderNumber;
do { orderNumber = "A-" + String(100000 + Math.floor(Math.random() * 900000)); }
while (history.createHistoricVariableInstanceQuery().variableValueEquals("orderNumber", orderNumber).count() > 0);
execution.setVariable("orderNumber", orderNumber);
var wanted = String(new (Java.type("java.text.SimpleDateFormat"))("dd.MM.yyyy").format(execution.getVariable("desiredDate")));
var mailText = "Guten Tag,\n\n" + "wir bestätigen Ihren Auftrag " + orderNumber + ": " + execution.getVariable("materialText") + ", Lieferung an " + execution.getVariable("deliveryAddress") + ", Wunschtermin " + wanted + ".\n" + execution.getVariable("totalText") + ".\n\nDen endgültigen Liefertermin teilen wir Ihnen gesondert mit. Bitte nennen Sie bei Rückfragen und Reklamationen die Auftragsnummer " + orderNumber + "." + "\n\nFreundliche Grüße\nIhr Vertrieb\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", "Auftragsbestätigung " + orderNumber);
execution.setVariable("mailText", mailText);
```

### Wertschöpfung mit Lieferung planen · Kunden per E-Mail über Liefertermin informieren

Task-ID `Task_InformCustomer`. Teilt dem Kunden den Liefertermin mit. Weicht er vom Wunschtermin ab, wird das erwähnt. Das Wetter wird nur genannt, wenn es der Grund war und die Disposition den Tag nicht selbst gesetzt hat.

```text
An: {customerEmail}
Betreff: Ihr Liefertermin zum Auftrag {orderNumber}

Guten Tag,

Ihre Lieferung zum Auftrag {orderNumber} ist für den {deliveryDateFinal} ({deliveryWindow}) an folgende Adresse geplant: {deliveryAddress}. {Ihr Wunschtermin war der {desiredDate}. Wetterbedingt weicht der Liefertag davon ab. | Ihr Wunschtermin war der {desiredDate}. Der Liefertag weicht davon ab. | entfällt bei gleichem Termin} Passt der Termin nicht, melden Sie sich bitte bei unserem Vertrieb.

Freundliche Grüße
Ihre Disposition
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
var wanted = String(new (Java.type("java.text.SimpleDateFormat"))("dd.MM.yyyy").format(execution.getVariable("desiredDate")));
var planned = String(execution.getVariable("deliveryDateFinal"));
var weather = execution.getVariable("weatherShifted") == true && execution.getVariable("manualDate") != true;
var changed = planned === wanted ? "" : " Ihr Wunschtermin war der " + wanted + ". " + (weather ? "Wetterbedingt weicht der Liefertag davon ab." : "Der Liefertag weicht davon ab.");
var mailText = "Guten Tag,\n\n" + "Ihre Lieferung zum Auftrag " + execution.getVariable("orderNumber") + " ist für den " + planned + " (" + execution.getVariable("deliveryWindow") + ") an folgende Adresse geplant: " + execution.getVariable("deliveryAddress") + "." + changed + " Passt der Termin nicht, melden Sie sich bitte bei unserem Vertrieb." + "\n\nFreundliche Grüße\nIhre Disposition\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", "Ihr Liefertermin zum Auftrag " + execution.getVariable("orderNumber"));
execution.setVariable("mailText", mailText);
```

### Service und Reklamation · Ablehnung an Kunden senden

Task-ID `Task_SendRejection`. Teilt dem Kunden die Ablehnung der Reklamation mit Begründung mit. Die Anrede „Frau“ oder „Herr“ entfällt bei „Ohne Anrede“.

```text
An: {customerEmail}
Betreff: Ihre Reklamation zum Auftrag {orderNumber}

Guten Tag {customerSalutation} {customerName},

vielen Dank für Ihre Meldung. Wir haben Ihre Reklamation zu {quantity} × {articleDescription} (Lieferung am {deliveryDate}) geprüft.

Leider können wir sie nicht anerkennen.
Begründung: {decisionNote}

Wenn Sie Fragen haben oder weitere Nachweise schicken möchten, melden Sie sich bitte bei unserem Kundenservice.

Freundliche Grüße
Ihr Kundenservice
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
var salutation = execution.getVariable("customerSalutation");
var name = execution.getVariable("customerName");
var greeting = "Guten Tag";
if (name != null) { greeting += (salutation == "Frau" || salutation == "Herr" ? " " + salutation : "") + " " + name; }
var Format = Java.type("java.text.SimpleDateFormat");
var delivery = String(new Format("dd.MM.yyyy").format(execution.getVariable("deliveryDate")));
var subject = "Ihre Reklamation zum Auftrag " + execution.getVariable("orderNumber");
var result = "Leider können wir sie nicht anerkennen.";
var nextStep = "Wenn Sie Fragen haben oder weitere Nachweise schicken möchten, melden Sie sich bitte bei unserem Kundenservice.";
var mailText = greeting + ",\n\nvielen Dank für Ihre Meldung. Wir haben Ihre Reklamation zu " + execution.getVariable("quantity") + " × " + execution.getVariable("articleDescription") + " (Lieferung am " + delivery + ") geprüft.\n\n"
  + result + "\nBegründung: " + execution.getVariable("decisionNote")
  + "\n\n" + nextStep + "\n\nFreundliche Grüße\nIhr Kundenservice\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", subject);
execution.setVariable("mailText", mailText);
```

### Service und Reklamation · Abschluss-E-Mail senden

Task-ID `Task_SendClosingMail`. Schließt eine anerkannte Reklamation ab. Der mittlere Satz hängt von der Lösung ab. Die Anrede „Frau“ oder „Herr“ entfällt bei „Ohne Anrede“.

```text
An: {customerEmail}
Betreff: Ihre Reklamation zum Auftrag {orderNumber}

Guten Tag {customerSalutation} {customerName},

vielen Dank für Ihre Meldung. Wir haben Ihre Reklamation zu {quantity} × {articleDescription} (Lieferung am {deliveryDate}) geprüft.

Bei Ersatzlieferung: Wir erkennen Ihre Reklamation an und liefern Ersatz. Ihre neue Lieferauftragsnummer lautet {replacementOrderNumber}.
Bei Gutschrift: Wir erkennen Ihre Reklamation an und schreiben Ihnen {creditAmount} Euro gut.
Begründung: {decisionNote}

Bei Ersatzlieferung: Den Liefertermin teilen wir Ihnen gesondert mit. Bei Fragen ist unser Kundenservice für Sie da.
Bei Gutschrift: Damit ist Ihr Fall abgeschlossen. Bei Fragen ist unser Kundenservice für Sie da.

Freundliche Grüße
Ihr Kundenservice
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
var salutation = execution.getVariable("customerSalutation");
var name = execution.getVariable("customerName");
var greeting = "Guten Tag";
if (name != null) { greeting += (salutation == "Frau" || salutation == "Herr" ? " " + salutation : "") + " " + name; }
var Format = Java.type("java.text.SimpleDateFormat");
var delivery = String(new Format("dd.MM.yyyy").format(execution.getVariable("deliveryDate")));
var subject = "Ihre Reklamation zum Auftrag " + execution.getVariable("orderNumber");
var result;
var nextStep;
if (execution.getVariable("resolution") == "Ersatzlieferung") {
  result = "Wir erkennen Ihre Reklamation an und liefern Ersatz. Ihre neue Lieferauftragsnummer lautet " + execution.getVariable("replacementOrderNumber") + ".";
  nextStep = "Den Liefertermin teilen wir Ihnen gesondert mit. Bei Fragen ist unser Kundenservice für Sie da.";
} else {
  result = "Wir erkennen Ihre Reklamation an und schreiben Ihnen " + Number(execution.getVariable("creditAmount")).toFixed(2).replace(".", ",") + " Euro gut.";
  nextStep = "Damit ist Ihr Fall abgeschlossen. Bei Fragen ist unser Kundenservice für Sie da.";
}
var mailText = greeting + ",\n\nvielen Dank für Ihre Meldung. Wir haben Ihre Reklamation zu " + execution.getVariable("quantity") + " × " + execution.getVariable("articleDescription") + " (Lieferung am " + delivery + ") geprüft.\n\n"
  + result + "\nBegründung: " + execution.getVariable("decisionNote")
  + "\n\n" + nextStep + "\n\nFreundliche Grüße\nIhr Kundenservice\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", subject);
execution.setVariable("mailText", mailText);
```

### Recruiting · Absage per E-Mail senden (nach Sichtung)

Task-ID `Task_SendRejection`. Absage, wenn die Voraussetzungen nicht erfüllt sind.

```text
An: {applicantEmail}
Betreff: Ihre Bewerbung bei der WetterWerk Baustoff-Logistik GmbH

Guten Tag {applicantName},

vielen Dank für Ihre Bewerbung als {position}. Leider erfüllen Sie die Voraussetzungen für diese Stelle nicht. Wir wünschen Ihnen für Ihren weiteren Weg alles Gute.

Freundliche Grüße
Ihre Personalabteilung
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
var mailText = "Guten Tag " + execution.getVariable("applicantName") + ",\n\nvielen Dank für Ihre Bewerbung als " + execution.getVariable("position") + ". Leider erfüllen Sie die Voraussetzungen für diese Stelle nicht. Wir wünschen Ihnen für Ihren weiteren Weg alles Gute.\n\nFreundliche Grüße\nIhre Personalabteilung\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("applicantEmail"));
execution.setVariable("subject", "Ihre Bewerbung bei der WetterWerk Baustoff-Logistik GmbH");
execution.setVariable("mailText", mailText);
```

### Recruiting · Absage per E-Mail senden (nach Gespräch)

Task-ID `Task_SendRejectionAfterInterview`. Absage nach dem Bewerbungsgespräch.

```text
An: {applicantEmail}
Betreff: Ihre Bewerbung bei der WetterWerk Baustoff-Logistik GmbH

Guten Tag {applicantName},

vielen Dank für das Gespräch zur Stelle als {position}. Leider haben wir uns für eine andere Person entschieden. Wir wünschen Ihnen für Ihren weiteren Weg alles Gute.

Freundliche Grüße
Ihre Personalabteilung
WetterWerk Baustoff-Logistik GmbH
```

Skript:

```javascript
var mailText = "Guten Tag " + execution.getVariable("applicantName") + ",\n\nvielen Dank für das Gespräch zur Stelle als " + execution.getVariable("position") + ". Leider haben wir uns für eine andere Person entschieden. Wir wünschen Ihnen für Ihren weiteren Weg alles Gute.\n\nFreundliche Grüße\nIhre Personalabteilung\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("applicantEmail"));
execution.setVariable("subject", "Ihre Bewerbung bei der WetterWerk Baustoff-Logistik GmbH");
execution.setVariable("mailText", mailText);
```

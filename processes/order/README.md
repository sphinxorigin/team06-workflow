# order

Process "Auftrag und Bestellung" with the sub-process "Bonitätsprüfung". Owner: Danial

| File | Process ID | Content |
|---|---|---|
| `credit-check.bpmn` | `Process_CreditCheck` | Sub-process Bonitätsprüfung, 6 steps, lanes Workflow-System and Buchhaltung |
| `order.bpmn` | `Process_Order` | Main process, start form "Materialanfrage", calls the sub-process |

The JavaScript of every script task is also in `scripts/order/`, file name = task ID.

## Deploy

Deploy **`credit-check.bpmn` first**, then `order.bpmn`. The call activity finds the sub-process by its ID `Process_CreditCheck`.

## Test run (about 5 minutes)

1. Tasklist → Start process → "Auftrag und Bestellung".
2. Fill in the start form, for example: customer `100234`, e-mail: your own HTW address, material Gipskarton, quantity `60`, address `Zeppelinstraße 10, 14471 Potsdam`, a future date (`DD/MM/YYYY`).
3. Wait a few seconds (the first script runs asynchronously), then open **"Angebot prüfen und freigeben"**. You should see the tiered price, the distance from OSRM and the gross total.
4. Choose "ja, senden" and complete it. The offer is sent by e-mail (external task `sendEmail`, a mail worker must run).
5. **"Antwort des Kunden erfassen"**: choose "ja" for "Kunde hat das Angebot angenommen". The mail step must be done first (see the main README, "E-mail worker").
6. **"Kreditlimit aus Finanztabelle lesen"** (later done by software robot 3): enter for example `10000`.
7. Customer `100234` has 4,200 EUR open invoices, so the limit holds. The process sends the order confirmation with an order number `A-123456` and waits at **"Auftrag ins Auftragsjournal eintragen"** (later done by software robot 2).

To test the special approval, use customer `100236` (18,500 EUR open invoices) and a credit limit of `19000`. The task "Fall prüfen und Sonderfreigabe entscheiden" then appears.

## Data passed to and from the sub-process

| Direction | Variables |
|---|---|
| in | `customerNumber`, `orderValue` (gross total) |
| out | `creditApproved`, `creditCheckResult`, `creditLimit`, `totalExposure` |

## Online services

| Task | Service |
|---|---|
| Preisliste von GitHub abrufen und Angebot kalkulieren | GitHub raw file `sphinxorigin/wetterwerk-pricelist` |
| Fahrtstrecke und Fahrtkosten über OSRM ermitteln | Nominatim (address to coordinates), OSRM (road distance) |

If the address is not found or OSRM does not answer, the process does not stop: the offer shows only the base fee and a note for the sales team.

## Still open

- E-mails are external tasks with the topic `sendEmail`; without a mail worker the process waits.
- After the journal entry the order process starts `Process_ValueCreation`, so deploy that too.
- Open invoices come from demo data in the script until the accounting data is connected.
- The two user tasks for software robots 2 and 3 can be completed by hand until the UiPath bots are ready.
- The answer deadline is 7 days (`P7D`); after that the offer expires. For a quick test, change the timer to `PT2M` (2 minutes) in the Modeler.

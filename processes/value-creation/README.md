# value-creation

Process "Wertschöpfung" with the sub-process "Lieferung planen" (both in `value-creation.bpmn`).

## Deploy

Deploy `value-creation.bpmn`.

## Test run

1. Tasklist → Start process → "Wertschöpfung". Example: order `A-111111`, material Gipskarton, quantity 60, address `Zeppelinstraße 10, 14471 Potsdam`, desired date in 3 days.
2. Complete "Artikelbestand im Lager prüfen", then "Endgültiges Lieferfenster festlegen", picking, delivery and confirmation.

Test help: while "Artikelbestand im Lager prüfen" is open, add the Boolean variable `simulateBadWeather` or `simulateJam` = `true` to the instance in Cockpit.

## Behaviour

- Weather: Open-Meteo forecast for the planned day. Rain from 1.0 mm, frost at 0 °C or below. Which material is sensitive comes from the price list. After 10 unsuitable days the process continues with a warning. Sundays and nationwide holidays are skipped. The dispatcher can enter another day. The start form tick "witterungsempfindlich" applies the limits to any material.
- Traffic: warnings, closures and road works within 2 km of the OSRM route from the warehouse, at most six motorways, status of the planning day.
- If a service fails, the process continues and shows the reason.

## E-mails

The mail tasks are external tasks with the topic `sendEmail`. A mail worker must run, otherwise the process waits at that step. Use the e-mail worker from the course material (`emailWorker.js`); its file is not part of this repository because it contains a password. The HTW mail server accepts only HTW addresses as recipients.

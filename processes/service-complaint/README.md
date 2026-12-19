# service-complaint

Process "Service und Reklamation". Owner: Felix

## Deploy

Deploy `service-complaint.bpmn` **together with** `forms/service-complaint/service-start.html` and `service-pruefen.html` (Modeler: "Include additional files"). Deploy the order and value creation processes as well.

## Behaviour

- The start form takes up to three photos. If the order number belongs to an order process, the e-mail address is filled in.
- Weather on the delivery day: Nominatim (postal code) and Open-Meteo archive.
- Replacement delivery: starts "Wertschöpfung" with material and address of the original order. If there is no such order, the variable `replacementNote` says so.

## E-mails

The mail tasks are external tasks with the topic `sendEmail`. A mail worker must run, otherwise the process waits at that step. Use the e-mail worker from the course material (`emailWorker.js`); its file is not part of this repository because it contains a password. The HTW mail server accepts only HTW addresses as recipients.

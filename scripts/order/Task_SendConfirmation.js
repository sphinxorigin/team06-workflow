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

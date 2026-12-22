var wanted = String(new (Java.type("java.text.SimpleDateFormat"))("dd.MM.yyyy").format(execution.getVariable("desiredDate")));
var planned = String(execution.getVariable("deliveryDateFinal"));
var weather = execution.getVariable("weatherShifted") == true && execution.getVariable("manualDate") != true;
var changed = planned === wanted ? "" : " Ihr Wunschtermin war der " + wanted + ". " + (weather ? "Wetterbedingt weicht der Liefertag davon ab." : "Der Liefertag weicht davon ab.");
var mailText = "Guten Tag,\n\n" + "Ihre Lieferung zum Auftrag " + execution.getVariable("orderNumber") + " ist für den " + planned + " (" + execution.getVariable("deliveryWindow") + ") an folgende Adresse geplant: " + execution.getVariable("deliveryAddress") + "." + changed + " Passt der Termin nicht, melden Sie sich bitte bei unserem Vertrieb." + "\n\nFreundliche Grüße\nIhre Disposition\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", "Ihr Liefertermin zum Auftrag " + execution.getVariable("orderNumber"));
execution.setVariable("mailText", mailText);

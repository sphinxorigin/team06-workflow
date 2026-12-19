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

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

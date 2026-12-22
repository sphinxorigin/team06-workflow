var mailText = "Guten Tag,\n\n" + "vielen Dank für Ihre Anfrage über " + execution.getVariable("materialText") + ". " + "Leider können wir Ihre Anfrage nicht annehmen." + " Bei Fragen ist unser Vertrieb für Sie da." + "\n\nFreundliche Grüße\nIhr Vertrieb\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("customerEmail"));
execution.setVariable("subject", "Ihre Anfrage bei der WetterWerk Baustoff-Logistik GmbH");
execution.setVariable("mailText", mailText);

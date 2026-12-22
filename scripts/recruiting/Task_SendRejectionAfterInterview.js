var mailText = "Guten Tag " + execution.getVariable("applicantName") + ",\n\nvielen Dank für das Gespräch zur Stelle als " + execution.getVariable("position") + ". Leider haben wir uns für eine andere Person entschieden. Wir wünschen Ihnen für Ihren weiteren Weg alles Gute.\n\nFreundliche Grüße\nIhre Personalabteilung\nWetterWerk Baustoff-Logistik GmbH";
execution.setVariable("to", execution.getVariable("applicantEmail"));
execution.setVariable("subject", "Ihre Bewerbung bei der WetterWerk Baustoff-Logistik GmbH");
execution.setVariable("mailText", mailText);

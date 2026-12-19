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

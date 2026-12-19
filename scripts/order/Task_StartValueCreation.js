// Start the value creation process with the data of the confirmed order.
var JDate = Java.type("java.util.Date");
var vars = new (Java.type("java.util.HashMap"))();
["orderNumber", "customerEmail", "material", "quantity", "deliveryAddress", "weatherSensitive"].forEach(function (n) { vars.put(n, execution.getVariable(n)); });
var wanted = execution.getVariable("desiredDate");
vars.put("desiredDate", wanted.getTime() < new JDate().getTime() ? new JDate() : wanted);
execution.getProcessEngineServices().getRuntimeService().startProcessInstanceByKey("Process_ValueCreation", String(execution.getVariable("orderNumber")), vars);

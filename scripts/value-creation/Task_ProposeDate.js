var cal = Java.type("java.util.Calendar").getInstance();
cal.setTime(execution.getVariable("plannedDate"));
cal.add(5, 1);
var d = cal.getTime();
execution.setVariable("weatherShifted", true);
execution.setVariable("plannedDate", d);
execution.setVariable("dateAttempts", (execution.hasVariable("dateAttempts") ? Number(execution.getVariable("dateAttempts")) : 0) + 1);
execution.setVariable("simulateBadWeather", false);

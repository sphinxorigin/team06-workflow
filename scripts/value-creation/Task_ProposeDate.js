var d = new (Java.type("java.util.Date"))(execution.getVariable("plannedDate").getTime() + 24 * 60 * 60 * 1000);
execution.setVariable("plannedDate", d);
execution.setVariable("dateAttempts", (execution.hasVariable("dateAttempts") ? Number(execution.getVariable("dateAttempts")) : 0) + 1);
execution.setVariable("simulateBadWeather", false);

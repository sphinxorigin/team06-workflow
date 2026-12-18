// Task_SendRejection: rejection e-mail (simulated)
var text = 'Sehr geehrte Damen und Herren,\n\nleider koennen wir Ihren Auftrag nicht annehmen. Grund: '
  + execution.getVariable('creditCheckResult') + '.\n\nWetterWerk Baustoff-Logistik GmbH';
execution.setVariable('mailRejection', text);
Java.type('java.lang.System').out.println('[MAIL an ' + execution.getVariable('customerEmail') + '] ' + text);

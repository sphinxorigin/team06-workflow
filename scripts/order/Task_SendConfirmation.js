// Task_SendConfirmation: create the order number and send the order confirmation (simulated)
var orderNumber = 'A-' + String(100000 + Math.floor(Math.random() * 900000));
execution.setVariable('orderNumber', orderNumber);
var text = 'Sehr geehrte Damen und Herren,\n\nwir bestaetigen Ihren Auftrag ' + orderNumber + ': '
  + execution.getVariable('materialText') + ', Lieferung an ' + execution.getVariable('deliveryAddress')
  + '. ' + execution.getVariable('totalText') + '.\n\nWetterWerk Baustoff-Logistik GmbH';
execution.setVariable('mailConfirmation', text);
Java.type('java.lang.System').out.println('[MAIL an ' + execution.getVariable('customerEmail') + '] ' + text);

// Task_SendOffer: offer e-mail to the customer. Sending is simulated until the mail service is connected.
var text = 'Sehr geehrte Damen und Herren,\n\nvielen Dank fuer Ihre Anfrage. Unser Angebot: '
  + execution.getVariable('materialText') + '. ' + execution.getVariable('totalText')
  + '. Lieferung: ' + execution.getVariable('deliveryText') + '. Das Angebot gilt sieben Tage.\n\nWetterWerk Baustoff-Logistik GmbH';
execution.setVariable('mailOffer', text);
Java.type('java.lang.System').out.println('[MAIL an ' + execution.getVariable('customerEmail') + '] ' + text);

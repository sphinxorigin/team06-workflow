// Task_CompareLimit: is the credit limit exceeded?
function euro(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ',') + ' EUR'; }
var exposure = Number(execution.getVariable('totalExposure'));
var limit = Number(execution.getVariable('creditLimit'));
execution.setVariable('limitExceeded', exposure > limit);
execution.setVariable('openText', euro(Number(execution.getVariable('openInvoices'))));
execution.setVariable('exposureText', euro(exposure));
execution.setVariable('limitText', euro(limit));
execution.setVariable('overText', exposure > limit ? 'Limit um ' + euro(exposure - limit) + ' überschritten' : 'Limit eingehalten');
execution.setVariable('creditSummary', 'Offene Rechnungen ' + euro(Number(execution.getVariable('openInvoices')))
  + ' + Auftrag ' + euro(Number(execution.getVariable('orderValue'))) + ' = ' + euro(exposure)
  + ' bei Kreditlimit ' + euro(limit) + (exposure > limit ? ' (UEBERSCHRITTEN)' : ' (eingehalten)'));

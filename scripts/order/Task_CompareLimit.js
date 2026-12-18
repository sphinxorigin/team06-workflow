// Task_CompareLimit: is the credit limit exceeded?
function euro(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ',') + ' EUR'; }
var exposure = Number(execution.getVariable('totalExposure'));
var limit = Number(execution.getVariable('creditLimit'));
execution.setVariable('limitExceeded', exposure > limit);
execution.setVariable('creditSummary', 'Offene Rechnungen ' + euro(Number(execution.getVariable('openInvoices')))
  + ' + Auftrag ' + euro(Number(execution.getVariable('orderValue'))) + ' = ' + euro(exposure)
  + ' bei Kreditlimit ' + euro(limit) + (exposure > limit ? ' (UEBERSCHRITTEN)' : ' (eingehalten)'));

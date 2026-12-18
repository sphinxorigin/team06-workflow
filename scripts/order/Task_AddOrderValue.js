// Task_AddOrderValue: open invoices + new order value = total exposure
var exposure = Math.round((Number(execution.getVariable('openInvoices')) + Number(execution.getVariable('orderValue'))) * 100) / 100;
execution.setVariable('totalExposure', exposure);

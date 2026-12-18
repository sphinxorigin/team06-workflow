// Task_GetOpenInvoices: open invoices of the customer.
// Demo data until the accounting system is connected (customer number -> open amount in EUR).
var OPEN_INVOICES = { '100234': 4200.00, '100235': 0, '100236': 18500.00, '100237': 950.50 };
var customer = String(execution.getVariable('customerNumber'));
var open = OPEN_INVOICES.hasOwnProperty(customer) ? OPEN_INVOICES[customer] : 0;
execution.setVariable('openInvoices', open);

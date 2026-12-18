// Task_SaveResult: store the result and hand it back to the order process
var exceeded = execution.getVariable('limitExceeded') === true;
var special = execution.getVariable('specialApproval') === true;
var approved = !exceeded || special;
var reason = !exceeded ? 'Kreditlimit eingehalten' : (special ? 'Sonderfreigabe durch Buchhaltung' : 'Kreditlimit ueberschritten, keine Sonderfreigabe');
execution.setVariable('creditApproved', approved);
execution.setVariable('creditCheckResult', (approved ? 'Freigegeben: ' : 'Abgelehnt: ') + reason);
execution.setVariable('creditCheckedAt', new (Java.type('java.util.Date'))());

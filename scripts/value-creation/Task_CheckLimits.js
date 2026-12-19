function getJson(address) {
  var URL = Java.type("java.net.URL");
  var Scanner = Java.type("java.util.Scanner");
  var con = new URL(address).openConnection();
  con.setConnectTimeout(10000);
  con.setReadTimeout(10000);
  con.setRequestProperty("User-Agent", "WetterWerk-Team06-HTW/1.0 (student project)");
  if (con.getResponseCode() != 200) { throw new Error("Status " + con.getResponseCode()); }
  var scanner = new Scanner(con.getInputStream(), "UTF-8").useDelimiter("\\A");
  var text = scanner.hasNext() ? scanner.next() : "";
  scanner.close();
  return JSON.parse(String(text));
}
// Which weather harms this material? Source: price list on GitHub, fallback with the same values.
var rules = { cement: [true, true], plaster_mortar: [true, true], plasterboard: [true, false], insulation: [true, false], bricks: [false, false], timber: [false, false] };
var key = String(execution.getVariable("material"));
var rainSensitive = rules[key] ? rules[key][0] : false;
var frostSensitive = rules[key] ? rules[key][1] : false;
try {
  var list = getJson("https://raw.githubusercontent.com/sphinxorigin/wetterwerk-pricelist/refs/heads/main/price-list.json");
  for (var i = 0; i < list.materials.length; i++) {
    if (list.materials[i].key === key) { rainSensitive = list.materials[i].rainSensitive; frostSensitive = list.materials[i].frostSensitive; }
  }
} catch (e) { }
if (execution.getVariable("weatherSensitive") == true) { rainSensitive = true; frostSensitive = true; }
var suitable = !(rainSensitive && execution.getVariable("rainExpected")) && !(frostSensitive && execution.getVariable("frostExpected"));
var attempts = execution.hasVariable("dateAttempts") ? Number(execution.getVariable("dateAttempts")) : 0;
if (!suitable && attempts >= 10) {
  suitable = true;
  execution.setVariable("weatherSummary", execution.getVariable("weatherSummary") + " ACHTUNG: In 10 Tagen kein geeigneter Liefertag, bitte mit dem Kunden klären.");
}
execution.setVariable("weatherSuitable", suitable);

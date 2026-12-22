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
// Road works, closures and warnings (Autobahn API) on the motorways of the OSRM route from the warehouse.
var note;
try {
  if (!execution.hasVariable("latitude")) { throw new Error("Adresse nicht gefunden"); }
  var route = getJson("https://router.project-osrm.org/route/v1/driving/13.2567,52.2997;" + execution.getVariable("longitude") + ","
    + execution.getVariable("latitude") + "?steps=true&overview=full&geometries=geojson").routes[0];
  var roads = [], skipped = 0;
  route.legs[0].steps.forEach(function (s) {
    String(s.ref || "").split(";").forEach(function (r) {
      var m = r.trim().match(/^A (\d+)$/);
      if (m && roads.indexOf("A" + m[1]) < 0) { if (roads.length < 6) { roads.push("A" + m[1]); } else { skipped++; } }
    });
  });
  var points = route.geometry.coordinates;
  var near = function (c) {
    for (var i = 0; i < points.length; i++) {
      var dx = (Number(c.long) - points[i][0]) * 68, dy = (Number(c.lat) - points[i][1]) * 111;
      if (dx * dx + dy * dy < 4) { return true; }
    }
    return false;
  };
  var hits = [];
  roads.forEach(function (road) {
    [["warning", "Stau/Warnung"], ["closure", "Sperrung"], ["roadworks", "Baustelle"]].forEach(function (kind) {
      var items = [];
      try { items = getJson("https://verkehr.autobahn.de/o/autobahn/" + road + "/services/" + kind[0])[kind[0]] || []; } catch (x) { skipped++; }
      items.forEach(function (it) { if (it.coordinate && near(it.coordinate)) { hits.push(kind[1] + " " + it.title); } });
    });
  });
  if (roads.length == 0) { note = "Route ohne Autobahnabschnitt."; }
  else if (hits.length == 0) { note = "Keine Meldungen auf der Route (" + roads.join(", ") + "). Quelle: Autobahn-API."; }
  else { note = hits.length + " Meldung(en) auf der Route (" + roads.join(", ") + "): " + hits.slice(0, 5).join(" | ") + ". Quelle: Autobahn-API."; }
} catch (e) {
  note = "Verkehrslage nicht abrufbar (" + (e.message || e) + "). Bitte manuell prüfen.";
}
if (execution.hasVariable("simulateJam") && execution.getVariable("simulateJam") == true) { note = "Stau auf der Route, spätere Abfahrt einplanen (Simulation)."; }
if (typeof skipped !== "undefined" && skipped > 0) { note = "Unvollständig (" + skipped + " Abfragen ohne Ergebnis). " + note; }
execution.setVariable("trafficNote", String("Stand heute: " + note).substring(0, 1000));
var text = String(new (Java.type("java.text.SimpleDateFormat"))("dd.MM.yyyy").format(execution.getVariable("plannedDate")));
execution.setVariable("plannedDateText", text);
execution.setVariable("deliveryDateFinal", text);
var hint = "Keine Hinweise.";
var summary = String(execution.getVariable("weatherSummary"));
if (summary.indexOf("ACHTUNG") >= 0) { hint = "ACHTUNG: Kein geeigneter Tag gefunden. Mit dem Kunden klären."; }
else if (execution.getVariable("forecastAvailable") != true) { hint = "ACHTUNG: Keine Wettervorhersage. Wetter selbst prüfen."; }
execution.setVariable("deliveryHint", hint);

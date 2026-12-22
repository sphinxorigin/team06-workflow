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
// Weather forecast (Open-Meteo) for the delivery address on the planned day. Errors never stop the process.
var Format = Java.type("java.text.SimpleDateFormat");
var JDate = Java.type("java.util.Date");
var iso = new Format("yyyy-MM-dd");
var planned = execution.hasVariable("plannedDate") ? execution.getVariable("plannedDate") : execution.getVariable("desiredDate");
var today = new JDate();
if (String(iso.format(planned)) < String(iso.format(today))) { planned = today; }
var LocalDate = Java.type("java.time.LocalDate");
function isOff(d) {
  if (d.getDayOfWeek().getValue() == 7) { return true; }
  var y = d.getYear(), a = y % 19, b = Math.floor(y / 100), c = y % 100;
  var h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  var easter = LocalDate.of(y, Math.floor(n / 31), (n % 31) + 1);
  var md = d.getMonthValue() * 100 + d.getDayOfMonth();
  if ([101, 501, 1003, 1225, 1226].indexOf(md) >= 0) { return true; }
  return [-2, 1, 39, 50].some(function (k) { return easter.plusDays(k).equals(d); });
}
var local = LocalDate.parse(String(iso.format(planned)));
while (isOff(local)) { local = local.plusDays(1); }
planned = iso.parse(local.toString());
execution.setVariable("plannedDate", planned);
var day = String(iso.format(planned));
var dayText = String(new Format("dd.MM.yyyy").format(planned));
var rain = false, frost = false, available = false, summary;
try {
  if (!execution.hasVariable("latitude")) {
    var geo = getJson("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q="
      + encodeURIComponent(String(execution.getVariable("deliveryAddress"))));
    if (geo.length == 0) { throw new Error("Adresse nicht gefunden"); }
    execution.setVariable("latitude", String(geo[0].lat));
    execution.setVariable("longitude", String(geo[0].lon));
  }
  if (planned.getTime() - today.getTime() > 15 * 24 * 60 * 60 * 1000) { throw new Error("Vorhersage reicht nur 16 Tage weit"); }
  var data = getJson("https://api.open-meteo.com/v1/forecast?latitude=" + execution.getVariable("latitude")
    + "&longitude=" + execution.getVariable("longitude") + "&start_date=" + day + "&end_date=" + day
    + "&daily=precipitation_sum,temperature_2m_min,temperature_2m_max&timezone=Europe%2FBerlin");
  var mm = data.daily.precipitation_sum[0], tmin = data.daily.temperature_2m_min[0], tmax = data.daily.temperature_2m_max[0];
  if (mm === null || tmin === null) { throw new Error("noch keine Vorhersage"); }
  rain = mm >= 1.0;
  frost = tmin <= 0;
  available = true;
  summary = dayText + ": Niederschlag " + String(mm).replace(".", ",") + " mm, Temperatur " + String(tmin).replace(".", ",")
    + " bis " + String(tmax).replace(".", ",") + " °C. Quelle: Open-Meteo.";
} catch (e) {
  summary = dayText + ": Keine Wettervorhersage verfügbar (" + (e.message || e) + "). Bitte manuell prüfen.";
}
// Test help: simulateBadWeather = true forces rain and frost once.
if (execution.hasVariable("simulateBadWeather") && execution.getVariable("simulateBadWeather") == true) {
  rain = true; frost = true; summary = dayText + ": Regen und Frost (Simulation).";
}
execution.setVariable("rainExpected", rain);
execution.setVariable("frostExpected", frost);
execution.setVariable("forecastAvailable", available);
execution.setVariable("weatherSummary", summary);

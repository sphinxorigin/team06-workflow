// Wetter am Liefertag abrufen: 1. Postleitzahl -> Koordinaten (Nominatim/OpenStreetMap), 2. Tageswerte (Open-Meteo).
// Ein Fehler darf den Prozess nie anhalten: Dann steht der Grund im Feld "Wetter zum Liefertag".
function getJson(address) {
  var URL = Java.type("java.net.URL");
  var Scanner = Java.type("java.util.Scanner");
  var con = new URL(address).openConnection();
  con.setConnectTimeout(8000);
  con.setReadTimeout(8000);
  con.setRequestProperty("User-Agent", "WetterWerk-Studienprojekt");
  if (con.getResponseCode() != 200) { throw new Error("Dienst antwortet mit Status " + con.getResponseCode()); }
  var scanner = new Scanner(con.getInputStream(), "UTF-8").useDelimiter("\\A");
  var text = scanner.hasNext() ? scanner.next() : "";
  scanner.close();
  return JSON.parse(String(text));
}
function zahl(n) { return String(n).replace(".", ","); }

var summary;
var available = false;
try {
  var plz = String(execution.getVariable("deliveryPostalCode")).trim();
  if (!/^[0-9]{5}$/.test(plz)) { throw new Error("Postleitzahl ist ungültig"); }
  var Format = Java.type("java.text.SimpleDateFormat");
  var liefertag = execution.getVariable("deliveryDate");
  var day = String(new Format("yyyy-MM-dd").format(liefertag));
  var dayText = String(new Format("dd.MM.yyyy").format(liefertag));
  var today = String(new Format("yyyy-MM-dd").format(new (Java.type("java.util.Date"))()));
  if (day > today) { throw new Error("Lieferdatum " + dayText + " liegt in der Zukunft"); }

  var places = getJson("https://nominatim.openstreetmap.org/search?postalcode=" + plz + "&country=de&format=json&limit=1");
  if (places.length == 0) { throw new Error("Postleitzahl " + plz + " wurde nicht gefunden"); }
  var parts = String(places[0].display_name).split(", ");
  var ort = parts.length > 2 ? parts.slice(1, -1).join(", ") : parts[0];

  var weather = getJson("https://archive-api.open-meteo.com/v1/archive?latitude=" + places[0].lat + "&longitude=" + places[0].lon
    + "&start_date=" + day + "&end_date=" + day
    + "&daily=precipitation_sum,temperature_2m_min,temperature_2m_max,wind_speed_10m_max&timezone=Europe%2FBerlin");
  var d = weather.daily;
  var rain = d.precipitation_sum[0], tmin = d.temperature_2m_min[0], tmax = d.temperature_2m_max[0], wind = d.wind_speed_10m_max[0];
  if (rain === null || tmin === null || tmax === null || wind === null) { throw new Error("für den " + dayText + " liegen noch keine Werte vor"); }

  summary = ort + " (" + plz + "), " + dayText + ": Niederschlag " + zahl(rain) + " mm, Temperatur " + zahl(tmin) + " bis " + zahl(tmax)
    + " °C, Wind bis " + zahl(wind) + " km/h. Quelle: Open-Meteo.";
  available = true;
} catch (e) {
  summary = "Wetterdaten nicht verfügbar: " + (e.message ? e.message : e) + ". Bitte manuell prüfen.";
}
execution.setVariable("weatherSummary", summary);
execution.setVariable("weatherAvailable", available);
// Gutschriftbetrag vorbelegen, damit die Abschluss-E-Mail auch bei Ersatzlieferung einen Wert hat.
execution.setVariable("creditAmount", 0);

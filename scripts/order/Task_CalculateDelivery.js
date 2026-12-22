// Task_CalculateDelivery: geocode the delivery address, get the road distance from OSRM,
// calculate delivery cost and the offer totals.
function httpGet(url) {
  var HttpClient = Java.type('java.net.http.HttpClient');
  var HttpRequest = Java.type('java.net.http.HttpRequest');
  var HttpResponse = Java.type('java.net.http.HttpResponse');
  var URI = Java.type('java.net.URI');
  var Duration = Java.type('java.time.Duration');
  var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(10))
    .header('User-Agent', 'WetterWerk-Team06-HTW/1.0 (student project)').GET().build();
  var response = client.send(request, HttpResponse.BodyHandlers.ofString());
  if (response.statusCode() !== 200) {
    throw new Error('HTTP ' + response.statusCode() + ' for ' + url);
  }
  return JSON.parse(response.body());
}
function round2(x) { return Math.round(x * 100) / 100; }
function km(x) { return String(x).replace('.', ',') + ' km'; }
function euro(x) { return round2(x).toFixed(2).replace('.', ',') + ' EUR'; }

var rules = JSON.parse(String(execution.getVariable('deliveryRules')));
var warehouse = JSON.parse(String(execution.getVariable('warehouse')));
var address = String(execution.getVariable('deliveryAddress'));
var goodsNet = Number(execution.getVariable('goodsNet'));
var vatRate = Number(execution.getVariable('vatRate'));

var distanceKm = null;
var routeNote = '';
try {
  // 1. Address -> coordinates (OpenStreetMap Nominatim)
  var geo = httpGet('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q='
    + encodeURIComponent(address));
  if (geo.length === 0) { throw new Error('Adresse nicht gefunden'); }
  var lat = Number(geo[0].lat), lon = Number(geo[0].lon);
  // 2. Road distance warehouse -> address (OSRM, coordinates as lon,lat)
  var route = httpGet('https://router.project-osrm.org/route/v1/driving/'
    + warehouse.longitude + ',' + warehouse.latitude + ';' + lon + ',' + lat + '?overview=false');
  if (route.code !== 'Ok') { throw new Error('OSRM: ' + route.code); }
  distanceKm = Math.round(route.routes[0].distance / 100) / 10;
} catch (e) {
  routeNote = 'Entfernung nicht ermittelt (' + (e.message || e) + '). Bitte im Angebot pruefen.';
}

var deliveryCost = 0;
var deliveryText;
if (distanceKm === null) {
  deliveryCost = rules.baseFee;
  deliveryText = euro(deliveryCost) + ' Grundpauschale. ' + routeNote;
} else if (goodsNet >= rules.freeDeliveryFromNet) {
  deliveryText = km(distanceKm) + ', Lieferung frei (Warenwert ab ' + euro(rules.freeDeliveryFromNet) + ')';
} else {
  deliveryCost = round2(rules.baseFee + rules.pricePerKm * distanceKm);
  deliveryText = km(distanceKm) + ': ' + euro(rules.baseFee) + ' + ' + km(distanceKm) + ' x ' + euro(rules.pricePerKm) + ' = ' + euro(deliveryCost);
}
var outOfArea = distanceKm !== null && distanceKm > rules.maxKm;
if (outOfArea) { deliveryText += '. ACHTUNG: ausserhalb des Liefergebiets (' + km(rules.maxKm) + ').'; }

var netTotal = round2(goodsNet + deliveryCost);
var vat = round2(netTotal * vatRate);
var grossTotal = round2(netTotal + vat);

execution.setVariable('offerWarning', distanceKm === null ? 'ACHTUNG: Adresse nicht gefunden. Lieferkosten von Hand eintragen.'
  : (outOfArea ? 'ACHTUNG: außerhalb des Liefergebiets (' + km(distanceKm) + ').' : 'Keine Hinweise.'));
execution.setVariable('desiredDateText', String(new (Java.type('java.text.SimpleDateFormat'))('dd.MM.yyyy').format(execution.getVariable('desiredDate'))));
execution.setVariable('distanceKm', distanceKm === null ? -1 : distanceKm);
execution.setVariable('outOfArea', outOfArea);
execution.setVariable('deliveryCost', deliveryCost);
execution.setVariable('netTotal', netTotal);
execution.setVariable('grossTotal', grossTotal);
execution.setVariable('orderValue', grossTotal);
execution.setVariable('deliveryText', deliveryText);
execution.setVariable('totalText', 'Netto ' + euro(netTotal) + ' + 19 % MwSt. ' + euro(vat) + ' = Brutto ' + euro(grossTotal));

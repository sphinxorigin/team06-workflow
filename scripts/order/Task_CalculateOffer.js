// Task_CalculateOffer: fetch price list from GitHub, apply tiered price and volume discount.
// Input: material (enum key), quantity (long). Output: goods values for the offer.
var PRICE_LIST_URL = 'https://raw.githubusercontent.com/sphinxorigin/wetterwerk-pricelist/refs/heads/main/price-list.json';

function httpGet(url) {
  var HttpClient = Java.type('java.net.http.HttpClient');
  var HttpRequest = Java.type('java.net.http.HttpRequest');
  var HttpResponse = Java.type('java.net.http.HttpResponse');
  var URI = Java.type('java.net.URI');
  var Duration = Java.type('java.time.Duration');
  var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(10))
    .header('User-Agent', 'WetterWerk-Team06-HTW/1.0').GET().build();
  var response = client.send(request, HttpResponse.BodyHandlers.ofString());
  if (response.statusCode() !== 200) {
    throw new Error('HTTP ' + response.statusCode() + ' for ' + url);
  }
  return JSON.parse(response.body());
}
function round2(x) { return Math.round(x * 100) / 100; }
function euro(x) { return round2(x).toFixed(2).replace('.', ',') + ' EUR'; }

var priceList = httpGet(PRICE_LIST_URL);
var materialKey = String(execution.getVariable('material'));
var quantity = Number(execution.getVariable('quantity'));

var item = null;
for (var i = 0; i < priceList.materials.length; i++) {
  if (priceList.materials[i].key === materialKey) { item = priceList.materials[i]; }
}
if (item === null) { throw new Error('Material not in price list: ' + materialKey); }

// Tiered price: highest tier whose minQuantity is reached
var unitPrice = item.priceTiers[0].unitPrice;
for (var t = 0; t < item.priceTiers.length; t++) {
  if (quantity >= item.priceTiers[t].minQuantity) { unitPrice = item.priceTiers[t].unitPrice; }
}
var goodsGross = round2(unitPrice * quantity);

// Volume discount on the goods value
var discountPercent = 0;
for (var d = 0; d < priceList.volumeDiscounts.length; d++) {
  if (goodsGross >= priceList.volumeDiscounts[d].minGoodsNet) { discountPercent = priceList.volumeDiscounts[d].percent; }
}
var discountAmount = round2(goodsGross * discountPercent / 100);
var goodsNet = round2(goodsGross - discountAmount);

execution.setVariable('materialName', item.name + ' (' + item.product + ')');
execution.setVariable('unit', item.unit);
execution.setVariable('unitPrice', unitPrice);
execution.setVariable('discountPercent', discountPercent);
execution.setVariable('goodsNet', goodsNet);
execution.setVariable('vatRate', priceList.vatRate);
execution.setVariable('deliveryRules', JSON.stringify(priceList.delivery));
execution.setVariable('warehouse', JSON.stringify(priceList.warehouse));
execution.setVariable('weatherSensitiveByList', item.frostSensitive || item.rainSensitive);
// Display texts for the forms (generated forms show strings)
execution.setVariable('materialShort', quantity + ' × ' + item.name + ' (' + item.unit + ')');
execution.setVariable('materialText', quantity + ' × ' + item.name + ' (' + item.product + ', Einheit: ' + item.unit + ')');
execution.setVariable('goodsText', quantity + ' x ' + euro(unitPrice) + ' = ' + euro(goodsGross)
  + (discountPercent > 0 ? ', minus ' + discountPercent + ' % Mengenrabatt (' + euro(discountAmount) + ') = ' + euro(goodsNet) : ''));

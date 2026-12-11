const fs = require("fs");
const path = require("path");

const PLIK = path.join(__dirname, "data", "products.json");
let cache = null;

function wczytaj() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(PLIK, "utf8"));
  } catch (e) {
    cache = { produkty: [], kategorie: [], meta: {} };
  }
  if (!cache.meta) cache.meta = {};
  return cache;
}

function zapisz(dane) {
  cache = dane;
  try {
    fs.mkdirSync(path.dirname(PLIK), { recursive: true });
    fs.writeFileSync(PLIK, JSON.stringify(dane, null, 2));
  } catch (e) {}
}

module.exports = {
  pobierzProdukty: function () { return wczytaj().produkty; },
  pobierzProdukt: function (sku) {
    return wczytaj().produkty.find(function (p) { return p.sku === String(sku); }) || null;
  },
  pobierzKategorie: function () { return wczytaj().kategorie; },
  pobierzMeta: function () { return wczytaj().meta || {}; },
  zapiszProdukty: function (produkty) { zapisz(Object.assign(wczytaj(), { produkty: produkty })); },
  zapiszKategorie: function (kategorie) { zapisz(Object.assign(wczytaj(), { kategorie: kategorie })); },
  zapiszMeta: function (meta) { zapisz(Object.assign(wczytaj(), { meta: meta })); }
};
const fs = require("fs");
const path = require("path");

const PLIK = path.join(__dirname, "data", "products.json");

function wczytaj() {
  try {
    return JSON.parse(fs.readFileSync(PLIK, "utf8"));
  } catch (e) {
    return { produkty: [], kategorie: [] };
  }
}

function zapisz(dane) {
  fs.mkdirSync(path.dirname(PLIK), { recursive: true });
  fs.writeFileSync(PLIK, JSON.stringify(dane, null, 2));
}

module.exports = {
  pobierzProdukty: function () { return wczytaj().produkty; },
  pobierzProdukt: function (sku) {
    return wczytaj().produkty.find(function (p) { return p.sku === String(sku); }) || null;
  },
  pobierzKategorie: function () { return wczytaj().kategorie; },
  zapiszProdukty: function (produkty) { zapisz(Object.assign(wczytaj(), { produkty: produkty })); },
  zapiszKategorie: function (kategorie) { zapisz(Object.assign(wczytaj(), { kategorie: kategorie })); }
};
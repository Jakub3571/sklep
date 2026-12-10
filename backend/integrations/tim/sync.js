const { graphqlRequest } = require("./client");
const { getTimToken } = require("./auth");
const db = require("../../db");

const Q_CATEGORIES = `
  query {
    categories { id name }
  }
`;

const Q_PRODUCTS_FEED = `
  query ProductsFeed($offset: Int!, $limit: Int!) {
    productsFeed(offset: $offset, limit: $limit) {
      total
      items { sku name description categoryId category { id name } images priceNet }
    }
  }
`;

const Q_INVENTORY = `
  query {
    inventory { sku quantity available }
  }
`;

const Q_PRICE_LIST = `
  query {
    priceList { sku priceNet }
  }
`;

function normalizujProduktTim(p, kategorieMapa, cenyMapa, stanyMapa) {
  const katId = p.categoryId !== undefined && p.categoryId !== null ? p.categoryId
    : (p.category && p.category.id !== undefined ? p.category.id : null);
  let kategoria = (p.category && p.category.name) || (katId !== null ? kategorieMapa[String(katId)] : "") || "";
  if (!kategoria) kategoria = "Inne";
  const stan = Number(stanyMapa[String(p.sku)] && stanyMapa[String(p.sku)].quantity !== undefined
    ? stanyMapa[String(p.sku)].quantity
    : (p.stock !== undefined ? p.stock : 0));
  const cenaHurtowa = Number(cenyMapa[String(p.sku)] !== undefined ? cenyMapa[String(p.sku)] : (p.priceNet || 0));
  const marza = Number(process.env.MARZA_DOMYSLNA || 0.3);
  const cena = Math.round(cenaHurtowa * (1 + marza) * 100) / 100;
  const zdjecie = Array.isArray(p.images) && p.images.length ? p.images[0] : (p.photo || "");
  return {
    sku: String(p.sku || p.id || ""),
    nazwa: p.name || p.title || "",
    kategoria: kategoria,
    cena: cena,
    stan: stan,
    dostepny: stan > 0,
    zdjecie: zdjecie,
    obrazek: "📦",
    kolor: 210,
    opis: p.description || "",
    specyfikacja: p.attributes || {},
    pliki: [],
    _cenaHurtowa: cenaHurtowa
  };
}

async function syncCatalog() {
  const token = await getTimToken();

  const cats = await graphqlRequest(Q_CATEGORIES, {}, token);
  const kategorieMapa = {};
  (cats.categories || []).forEach(function (c) { kategorieMapa[String(c.id)] = c.name; });

  const limit = 100;
  let offset = 0;
  const wszystkie = [];
  while (true) {
    const d = await graphqlRequest(Q_PRODUCTS_FEED, { offset: offset, limit: limit }, token);
    const feed = d.productsFeed || { items: [], total: 0 };
    const items = feed.items || [];
    if (!items.length) break;
    wszystkie.push.apply(wszystkie, items);
    if (items.length < limit || wszystkie.length >= (feed.total || 0)) break;
    offset += limit;
  }

  const inv = await graphqlRequest(Q_INVENTORY, {}, token);
  const stanyMapa = {};
  (inv.inventory || []).forEach(function (i) { stanyMapa[String(i.sku)] = i; });

  const pr = await graphqlRequest(Q_PRICE_LIST, {}, token);
  const cenyMapa = {};
  (pr.priceList || []).forEach(function (p) { cenyMapa[String(p.sku)] = p.priceNet; });

  const produkty = wszystkie.map(function (p) {
    return normalizujProduktTim(p, kategorieMapa, cenyMapa, stanyMapa);
  });

  db.zapiszProdukty(produkty);
  db.zapiszKategorie(Object.keys(kategorieMapa).map(function (id) { return { id: id, nazwa: kategorieMapa[id] }; }));

  return { zsynchronizowano: produkty.length, czas: new Date().toISOString() };
}

module.exports = { syncCatalog: syncCatalog, normalizujProduktTim: normalizujProduktTim };
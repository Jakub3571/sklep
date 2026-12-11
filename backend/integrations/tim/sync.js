const { graphqlRequest } = require("./client");
const { getTimToken } = require("./auth");
const { parseCsv, toNumberPl, znajdzKolumne } = require("./csv");
const store = require("../../store");

const Q_PRODUCTS_FEED = `query { productsFeed { products_feed_file_url } }`;
const Q_INVENTORY = `query { inventory { stock_file_url } }`;
const Q_PRICE_LIST = `query { priceList { link } }`;
const Q_CATEGORIES = `query { category { _id name subcategories { subcategories { _id name } } } }`;

async function pobierzPlikCsv(url, token, opis) {
  if (!url) throw new Error("TIM nie zwrócił linku do pliku: " + opis);
  const res = await fetch(url, { headers: { "X-Api-Token": token } });
  if (!res.ok) throw new Error("Pobieranie pliku " + opis + " — HTTP " + res.status);
  return parseCsv(await res.text());
}

function normalizujProduktTim(p, cenyMapa, stanyMapa) {
  const sku = znajdzKolumne(p, ["sku", "indeks"]) || (p.__row && p.__row[0]) || "";
  if (!sku) return null;
  const stan = stanyMapa[sku] !== undefined ? stanyMapa[sku].quantity : toNumberPl(znajdzKolumne(p, ["qty", "quantity", "stock", "stan"]));
  const shipping = znajdzKolumne(p, ["shipping"]) || "";
  const cenaHurtowa = cenyMapa[sku] !== undefined ? cenyMapa[sku] : toNumberPl(znajdzKolumne(p, ["price", "cena"]));
  const marza = Number(process.env.MARZA_DOMYSLNA || 0.3);
  const cena = Math.round(cenaHurtowa * (1 + marza) * 100) / 100;
  const specyfikacja = {};
  const ean = znajdzKolumne(p, ["ean"]);
  const producent = znajdzKolumne(p, ["producer", "manufacturer", "producent"]);
  const ref = znajdzKolumne(p, ["reference_number", "ref_num", "referencyjny"]);
  const packageSize = znajdzKolumne(p, ["package_size", "gabaryt"]);
  const waga = znajdzKolumne(p, ["logistic_weight", "waga"]);
  const wys = znajdzKolumne(p, ["logistic_height"]);
  const szer = znajdzKolumne(p, ["logistic_width"]);
  const dl = znajdzKolumne(p, ["logistic_length"]);
  if (ean) specyfikacja["EAN"] = ean;
  if (producent) specyfikacja["Producent"] = producent;
  if (ref) specyfikacja["Nr referencyjny"] = ref;
  if (packageSize) specyfikacja["Gabaryt"] = packageSize;
  if (waga) specyfikacja["Waga"] = toNumberPl(waga) + " kg";
  if (wys || szer || dl) specyfikacja["Wymiary (wys×szer×dł)"] = [wys, szer, dl].filter(Boolean).join(" × ") + " cm";
  if (shipping) specyfikacja["Czas realizacji"] = shipping;
  if (znajdzKolumne(p, ["is_vendor"]) === "1") specyfikacja["Magazyn"] = "zewnętrzny dostawcy";
  return {
    sku: String(sku),
    nazwa: znajdzKolumne(p, ["name", "nazwa"]) || sku,
    kategoria: znajdzKolumne(p, ["category", "kategoria"]) || "Inne",
    cena: cena,
    stan: stan,
    dostepny: stan > 0 && shipping.toLowerCase() !== "niedostępny",
    zdjecie: znajdzKolumne(p, ["default_image", "image", "zdjecie"]) || "",
    obrazek: "📦",
    kolor: 210,
    opis: "",
    specyfikacja: specyfikacja,
    pliki: [],
    _cenaHurtowa: cenaHurtowa
  };
}

async function syncCatalog() {
  const token = await getTimToken();

  const feed = await graphqlRequest(Q_PRODUCTS_FEED, {}, token);
  const produktyCsv = await pobierzPlikCsv(feed.productsFeed && feed.productsFeed.products_feed_file_url, token, "productsFeed");

  let stanyMapa = {};
  try {
    const inv = await graphqlRequest(Q_INVENTORY, {}, token);
    const invCsv = await pobierzPlikCsv(inv.inventory && inv.inventory.stock_file_url, token, "inventory");
    invCsv.forEach(function (r) {
      const sku = znajdzKolumne(r, ["sku", "indeks"]) || (r.__row && r.__row[0]) || "";
      if (!sku) return;
      stanyMapa[sku] = { quantity: toNumberPl(znajdzKolumne(r, ["qty", "quantity", "stock", "stan", "ilosc"])) };
    });
  } catch (e) {
    console.warn("inventory niedostępne, stany z productsFeed:", e.message);
  }

  let cenyMapa = {};
  try {
    const pr = await graphqlRequest(Q_PRICE_LIST, {}, token);
    const prCsv = await pobierzPlikCsv(pr.priceList && pr.priceList.link, token, "priceList");
    prCsv.forEach(function (r) {
      const sku = r["Column2"] || znajdzKolumne(r, ["sku", "indeks"]) || (r.__row && r.__row[1]) || "";
      const cena = r["Column6"] !== undefined ? r["Column6"] : (r.__row && r.__row[5]) || znajdzKolumne(r, ["cena", "price"]);
      if (sku) cenyMapa[sku] = toNumberPl(cena);
    });
  } catch (e) {
    console.warn("priceList niedostępne, ceny z productsFeed:", e.message);
  }

  let kategorie = [];
  try {
    const cat = await graphqlRequest(Q_CATEGORIES, {}, token);
    (cat.category || []).forEach(function flatten(c) {
      if (!c) return;
      kategorie.push({ id: String(c._id), nazwa: c.name });
      let subs = c.subcategories;
      if (subs && !Array.isArray(subs)) subs = subs.subcategories || [];
      (subs || []).forEach(flatten);
    });
  } catch (e) {
    console.warn("kategorie niedostępne:", e.message);
  }

  const produkty = produktyCsv
    .map(function (p) { return normalizujProduktTim(p, cenyMapa, stanyMapa); })
    .filter(function (p) { return p !== null; });

const czas = new Date().toISOString();
await store.save({ produkty: produkty, kategorie: kategorie, meta: { czas: czas } });

  return { zsynchronizowano: produkty.length, stany: Object.keys(stanyMapa).length, ceny: Object.keys(cenyMapa).length, kategorie: kategorie.length, czas: czas };
}

module.exports = { syncCatalog: syncCatalog, normalizujProduktTim: normalizujProduktTim };
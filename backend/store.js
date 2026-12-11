const db = require("./db");

let blobsStore = null;

async function getBlobsStore() {
  if (!process.env.NETLIFY) return null;
  if (!blobsStore) {
    const { getStore } = require("@netlify/blobs");
    blobsStore = getStore("katalog");
  }
  return blobsStore;
}

async function load() {
  const store = await getBlobsStore();
  if (store) {
    const dane = await store.get("dane", { type: "json" });
    if (dane) return dane;
    return { produkty: [], kategorie: [], meta: {} };
  }
  return {
    produkty: db.pobierzProdukty(),
    kategorie: db.pobierzKategorie(),
    meta: db.pobierzMeta()
  };
}

async function save(dane) {
  const store = await getBlobsStore();
  if (store) {
    await store.setJSON("dane", dane);
    return;
  }
  if (dane.produkty) db.zapiszProdukty(dane.produkty);
  if (dane.kategorie) db.zapiszKategorie(dane.kategorie);
  if (dane.meta) db.zapiszMeta(dane.meta);
}

module.exports = { load: load, save: save };
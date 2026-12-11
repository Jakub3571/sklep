const path = require("path");
const fs = require("fs");

function loadEnv() {
  try {
    fs.readFileSync(path.join(__dirname, ".env"), "utf8").split("\n").forEach(function (line) {
      const t = line.trim();
      const i = t.indexOf("=");
      if (i > 0 && !t.startsWith("#")) process.env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
    });
  } catch (e) {}
}
loadEnv();

const express = require("express");
const store = require("./store");
const { syncCatalog } = require("./integrations/tim/sync");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(function (req, res, next) {
  res.setHeader("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Api-Token");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

function bezDanychHurtowych(p) {
  const kopia = Object.assign({}, p);
  Object.keys(kopia).forEach(function (k) { if (k.charAt(0) === "_") delete kopia[k]; });
  return kopia;
}

let syncing = null;
async function zapewnijDane() {
  const dane = await store.load();
  const meta = dane.meta || {};
  const stale = !meta.czas || (Date.now() - new Date(meta.czas).getTime()) > 30 * 60 * 1000;
  if ((dane.produkty || []).length > 0 && !stale) return;
  if (!syncing) {
    syncing = syncCatalog().finally(function () { syncing = null; });
  }
  await syncing.catch(function (e) { console.error("sync:", e.message); });
}

app.get("/", function (req, res) {
  res.json({ ok: true, endpointy: ["/api/products", "/api/products/:sku", "/api/categories", "POST /api/sync"] });
});

app.get("/api/products", async function (req, res) {
  const dane = await store.load();
  res.json((dane.produkty || []).map(bezDanychHurtowych));
});

app.get("/api/products/:sku", async function (req, res) {
  const dane = await store.load();
  const p = (dane.produkty || []).find(function (x) { return x.sku === String(req.params.sku); });
  if (!p) return res.status(404).json({ error: "Nie znaleziono produktu" });
  res.json(bezDanychHurtowych(p));
});

app.get("/api/categories", async function (req, res) {
  const dane = await store.load();
  res.json(dane.kategorie || []);
});

app.post("/api/sync", async function (req, res) {
  try {
    res.json(await syncCatalog());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

if (require.main === module) {
  app.listen(PORT, function () {
    console.log("Backend sklepu działa: http://localhost:" + PORT);
    syncCatalog()
      .then(function (r) { console.log("Synchronizacja startowa OK:", r.zsynchronizowano, "produktów"); })
      .catch(function (e) { console.warn("Synchronizacja startowa nieudana (sprawdź backend/.env i dane TIM):", e.message); });
    setInterval(function () {
      syncCatalog()
        .then(function (r) { console.log("Sync cykliczny:", r.zsynchronizowano, "produktów"); })
        .catch(function (e) { console.error("Sync cykliczny błąd:", e.message); });
    }, 30 * 60 * 1000);
  });
}

module.exports = { app: app, bezDanychHurtowych: bezDanychHurtowych, zapewnijDane: zapewnijDane };
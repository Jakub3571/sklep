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
const db = require("./db");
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
  const meta = db.pobierzMeta();
  const stale = !meta.czas || (Date.now() - new Date(meta.czas).getTime()) > 30 * 60 * 1000;
  if (db.pobierzProdukty().length > 0 && !stale) return;
  if (!syncing) {
    syncing = syncCatalog()
      .then(function (r) { db.zapiszMeta({ czas: r.czas }); })
      .finally(function () { syncing = null; });
  }
  await syncing.catch(function (e) { console.error("sync:", e.message); });
}

app.get("/", function (req, res) {
  res.json({ ok: true, endpointy: ["/api/products", "/api/products/:sku", "/api/categories", "POST /api/sync"] });
});

app.get("/api/products", async function (req, res) {
  await zapewnijDane();
  res.json(db.pobierzProdukty().map(bezDanychHurtowych));
});

app.get("/api/products/:sku", async function (req, res) {
  await zapewnijDane();
  const p = db.pobierzProdukt(req.params.sku);
  if (!p) return res.status(404).json({ error: "Nie znaleziono produktu" });
  res.json(bezDanychHurtowych(p));
});

app.get("/api/categories", async function (req, res) {
  await zapewnijDane();
  res.json(db.pobierzKategorie());
});

app.post("/api/sync", async function (req, res) {
  try {
    const r = await syncCatalog();
    db.zapiszMeta({ czas: r.czas });
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

if (require.main === module) {
  app.listen(PORT, function () {
    console.log("Backend sklepu działa: http://localhost:" + PORT);
    syncCatalog()
      .then(function (r) { db.zapiszMeta({ czas: r.czas }); console.log("Synchronizacja startowa OK:", r.zsynchronizowano, "produktów"); })
      .catch(function (e) { console.warn("Synchronizacja startowa nieudana (sprawdź backend/.env i dane TIM):", e.message); });
    setInterval(function () {
      syncCatalog()
        .then(function (r) { db.zapiszMeta({ czas: r.czas }); console.log("Sync cykliczny:", r.zsynchronizowano, "produktów"); })
        .catch(function (e) { console.error("Sync cykliczny błąd:", e.message); });
    }, 30 * 60 * 1000);
  });
}

module.exports = { app: app, bezDanychHurtowych: bezDanychHurtowych };
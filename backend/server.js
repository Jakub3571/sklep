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

app.get("/api/products", function (req, res) {
  res.json(db.pobierzProdukty().map(bezDanychHurtowych));
});

app.get("/api/products/:sku", function (req, res) {
  const p = db.pobierzProdukt(req.params.sku);
  if (!p) return res.status(404).json({ error: "Nie znaleziono produktu" });
  res.json(bezDanychHurtowych(p));
});

app.get("/api/categories", function (req, res) {
  res.json(db.pobierzKategorie());
});

app.post("/api/sync", async function (req, res) {
  try {
    res.json(await syncCatalog());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

if (require.main === module) {
  app.listen(PORT, async function () {
    console.log("Backend sklepu działa: http://localhost:" + PORT);
    try {
      const r = await syncCatalog();
      console.log("Synchronizacja startowa OK:", r.zsynchronizowano, "produktów");
    } catch (e) {
      console.warn("Synchronizacja startowa nieudana (sprawdź backend/.env i dane TIM):", e.message);
    }
    setInterval(function () {
      syncCatalog()
        .then(function (r) { console.log("Sync cykliczny:", r.zsynchronizowano, "produktów"); })
        .catch(function (e) { console.error("Sync cykliczny błąd:", e.message); });
    }, 30 * 60 * 1000);
  });
}

module.exports = { app: app, bezDanychHurtowych: bezDanychHurtowych };
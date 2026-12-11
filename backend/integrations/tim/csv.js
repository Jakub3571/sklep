function parseCsv(text) {
  if (!text) return [];
  const firstLine = text.split("\n")[0] || "";
  const delimiter = firstLine.split(";").length >= firstLine.split(",").length ? ";" : ",";
  const rows = [];
  let field = "";
  let row = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === delimiter) {
      row.push(field); field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const header = rows[0].map(function (h) { return h.trim().replace(/^﻿/, ""); });
  return rows.slice(1).map(function (r) {
    const obj = { __row: r };
    header.forEach(function (h, i) { obj[h] = (r[i] !== undefined ? r[i] : "").trim(); });
    return obj;
  });
}

function toNumberPl(v) {
  if (v === undefined || v === null || v === "") return 0;
  return Number(String(v).replace(/ /g, "").replace(",", "."));
}

function znajdzKolumne(obj, wzorce) {
  const keys = Object.keys(obj).filter(function (k) { return k !== "__row"; });
  for (const w of wzorce) {
    const k = keys.find(function (key) { return key.toLowerCase().indexOf(w) !== -1; });
    if (k) return obj[k];
  }
  return "";
}

module.exports = { parseCsv: parseCsv, toNumberPl: toNumberPl, znajdzKolumne: znajdzKolumne };
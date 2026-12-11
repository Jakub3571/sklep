const serverless = require("serverless-http");
const backend = require("../../backend/server");

const base = serverless(backend.app);

exports.handler = async (event, context) => {
  const p = backend.zapewnijDane().catch(function (e) { console.error("sync w tle:", e.message); });
  if (context && context.waitUntil) context.waitUntil(p);
  return base(event, context);
};
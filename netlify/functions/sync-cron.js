const { syncCatalog } = require("../../backend/integrations/tim/sync");

exports.handler = async function () {
  try {
    const r = await syncCatalog();
    console.log("sync cron OK:", r.zsynchronizowano, "produktów");
    return { statusCode: 200, body: JSON.stringify(r) };
  } catch (e) {
    console.error("sync cron FAIL:", e.message);
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};

exports.config = { schedule: "*/30 * * * *" };
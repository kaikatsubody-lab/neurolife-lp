// Netlify function for the existing name/phone -> Google Sheets -> LINE flow.
const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function response(statusCode, body) {
  return { statusCode, headers, body: JSON.stringify(body) };
}

exports.handler = async function handler(event) {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }
  if (event.httpMethod !== "POST") {
    return response(405, { error: "Method not allowed" });
  }

  let data;
  try {
    const body = event.isBase64Encoded
      ? Buffer.from(event.body || "", "base64").toString("utf8")
      : event.body || "";
    data = JSON.parse(body);
  } catch {
    return response(400, { error: "送信データを確認してください" });
  }

  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const phone = typeof data?.phone === "string" ? data.phone.trim() : "";
  if (!name || !phone || name.length > 200 || phone.length > 50) {
    return response(400, { error: "名前と電話番号を確認してください" });
  }

  const gasUrl = process.env.GAS_WEBAPP_URL;
  if (!gasUrl) {
    console.error("[Submit] GAS_WEBAPP_URL is not configured");
    return response(503, { error: "受付設定を確認中です。しばらくしてからお試しください" });
  }

  try {
    const gasResponse = await fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, timestamp: new Date().toISOString() }),
      signal: AbortSignal.timeout(20000),
    });
    if (!gasResponse.ok) {
      console.error("[Submit] Google Sheets webhook returned", gasResponse.status);
      return response(502, { error: "送信できませんでした。もう一度お試しください" });
    }
    const resultText = await gasResponse.text();
    try {
      const result = JSON.parse(resultText);
      if (result?.success === false || result?.error) {
        console.error("[Submit] Google Sheets webhook rejected the submission");
        return response(502, { error: "送信できませんでした。もう一度お試しください" });
      }
    } catch {
      // Some existing GAS endpoints return plain text rather than JSON.
    }
    return response(200, { success: true });
  } catch {
    console.error("[Submit] Google Sheets webhook request failed");
    return response(502, { error: "送信できませんでした。もう一度お試しください" });
  }
};

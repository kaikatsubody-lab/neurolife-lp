exports.handler = async function handler() {
  return {
    statusCode: 404,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    body: JSON.stringify({ error: "Not found" }),
  };
};

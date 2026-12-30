import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { handler } = require("../netlify/functions/submit.cjs");

function event(method: string, body = "") {
  return { httpMethod: method, body, isBase64Encoded: false };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Netlify submission function", () => {
  it("rejects methods without sending any personal data", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await handler(event("GET"))).statusCode).toBe(405);
    expect((await handler(event("OPTIONS"))).statusCode).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects invalid JSON, missing values and non-string values", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const body of ["{", "{}", '{"name":"a","phone":" "}', '{"name":42,"phone":"090"}']) {
      expect((await handler(event("POST", body))).statusCode).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns an error when the destination is not configured", async () => {
    vi.stubEnv("GAS_WEBAPP_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await handler(event("POST", '{"name":"unit test","phone":"000"}'))).statusCode).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends trimmed values only to the configured mocked webhook", async () => {
    vi.stubEnv("GAS_WEBAPP_URL", "https://example.invalid/test-webhook");
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"success":true}', { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await handler(event("POST", '{"name":" test ","phone":" 000 "}'));
    expect(result.statusCode).toBe(200);
    expect(JSON.parse(result.body)).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://example.invalid/test-webhook");
    expect(JSON.parse(options.body)).toEqual({ name: "test", phone: "000", timestamp: expect.any(String) });
  });

  it("does not report success when the mocked webhook fails", async () => {
    vi.stubEnv("GAS_WEBAPP_URL", "https://example.invalid/test-webhook");
    for (const response of [new Response("error", { status: 500 }), new Response('{"success":false}', { status: 200 })]) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
      expect((await handler(event("POST", '{"name":"test","phone":"000"}'))).statusCode).toBe(502);
    }
  });
});

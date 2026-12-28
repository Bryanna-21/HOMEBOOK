const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeItem, normalizeResponse } = require("./index.cjs");

test("normalizes valid Bilibili results and enforces the source identity", () => {
  const result = normalizeItem({
    id: "BV123",
    sourceId: "attacker-controlled",
    sourceName: "Fake",
    title: "Example film",
    webUrl: "https://www.bilibili.com/video/BV123",
    thumbnailUrl: "https://i.example.org/poster.jpg",
    year: "2025",
  });
  assert.equal(result.sourceId, "bilibili");
  assert.equal(result.sourceName, "Bilibili");
  assert.equal(result.title, "Example film");
  assert.equal(result.thumbnailUrl, "https://i.example.org/poster.jpg");
});

test("rejects records without a safe HTTPS destination", () => {
  assert.equal(normalizeItem({ id: "1", title: "Bad", webUrl: "javascript:alert(1)" }), null);
  assert.equal(normalizeItem({ id: "1", title: "Bad", webUrl: "http://example.org/video" }), null);
  assert.equal(normalizeItem({ id: "1", title: "Bad", webUrl: "https://user:pass@example.org/video" }), null);
});

test("drops invalid records and bounds result lists", () => {
  const results = Array.from({ length: 35 }, (_, index) => ({
    id: String(index),
    title: `Title ${index}`,
    webUrl: `https://www.bilibili.com/video/${index}`,
  }));
  results.push({ id: "unsafe", title: "Unsafe", webUrl: "http://bad.example" });
  const normalized = normalizeResponse({ results, related: "not-an-array" });
  assert.equal(normalized.results.length, 30);
  assert.deepEqual(normalized.related, []);
});

test("rejects a malformed provider payload", () => {
  assert.throws(() => normalizeResponse(null), /invalid response/i);
});


test("health endpoint is reachable and rejects unsupported methods", async (t) => {
  const { createServer } = require("./index.cjs");
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const address = server.address();
  const base = `http://127.0.0.1:${address.port}`;

  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, "ok");

  const wrongMethod = await fetch(`${base}/health`, { method: "POST" });
  assert.equal(wrongMethod.status, 405);
});

test("search route fails closed until the authorized provider is configured", async (t) => {
  const previousEndpoint = process.env.HOMEBOOK_BILIBILI_AUTHORIZED_ENDPOINT;
  const previousToken = process.env.HOMEBOOK_BILIBILI_AUTHORIZED_TOKEN;
  delete process.env.HOMEBOOK_BILIBILI_AUTHORIZED_ENDPOINT;
  delete process.env.HOMEBOOK_BILIBILI_AUTHORIZED_TOKEN;

  const { createServer } = require("./index.cjs");
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  t.after(() => {
    if (previousEndpoint === undefined) delete process.env.HOMEBOOK_BILIBILI_AUTHORIZED_ENDPOINT;
    else process.env.HOMEBOOK_BILIBILI_AUTHORIZED_ENDPOINT = previousEndpoint;
    if (previousToken === undefined) delete process.env.HOMEBOOK_BILIBILI_AUTHORIZED_TOKEN;
    else process.env.HOMEBOOK_BILIBILI_AUTHORIZED_TOKEN = previousToken;
  });

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/v1/media/search?source=bilibili&q=example`);
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /not configured/i);
});

test("rejects oversized upstream provider responses", async () => {
  const { readLimitedJson } = require("./index.cjs");
  const oversized = new Response("x".repeat(1_048_577), {
    headers: { "content-type": "application/json" },
  });
  await assert.rejects(readLimitedJson(oversized), /too large/i);
});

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

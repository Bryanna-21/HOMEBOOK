const http = require("node:http");
const { URL, URLSearchParams } = require("node:url");
const { isIP } = require("node:net");

const PORT = Number(process.env.PORT || 8787);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}
const REQUEST_TIMEOUT_MS = 12000;
const MAX_RESULTS = 30;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const MAX_TRACKED_CLIENTS = 10_000;
const MAX_UPSTREAM_BYTES = 1_048_576;
const clients = new Map();

function configuredUpstream() {
  const raw = process.env.HOMEBOOK_BILIBILI_AUTHORIZED_ENDPOINT;
  if (!raw) return null;
  let url;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || isIP(url.hostname)) return null;
  return url;
}

function cleanString(value, max = 2000) {
  if (typeof value !== "string") return undefined;
  const result = value.trim();
  return result ? result.slice(0, max) : undefined;
}

function safeHttpsUrl(value) {
  const raw = cleanString(value, 2048);
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function normalizeItem(item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const id = cleanString(item.id, 160);
  const title = cleanString(item.title, 300);
  const webUrl = safeHttpsUrl(item.webUrl);
  if (!id || !title || !webUrl) return null;
  return {
    id,
    sourceId: "bilibili",
    sourceName: "Bilibili",
    title,
    webUrl,
    thumbnailUrl: safeHttpsUrl(item.thumbnailUrl),
    description: cleanString(item.description, 1000),
    year: cleanString(item.year, 12),
    category: cleanString(item.category, 80),
    duration: cleanString(item.duration, 40),
    matchReason: cleanString(item.matchReason, 240),
  };
}

function normalizeResponse(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("The authorized provider returned an invalid response.");
  }
  const read = (items) => Array.isArray(items)
    ? items.slice(0, MAX_RESULTS).map(normalizeItem).filter(Boolean)
    : [];
  return { results: read(payload.results), related: read(payload.related) };
}

function isAllowedOrigin(origin) {
  const allowed = (process.env.HOMEBOOK_ALLOWED_ORIGINS || "")
    .split(",").map((value) => value.trim()).filter(Boolean);
  return Boolean(origin && allowed.includes(origin));
}

function consumeRateLimit(ip) {
  const now = Date.now();
  const current = clients.get(ip);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    if (!current && clients.size >= MAX_TRACKED_CLIENTS) {
      for (const [clientIp, entry] of clients) {
        if (now - entry.startedAt >= WINDOW_MS) clients.delete(clientIp);
      }
      if (clients.size >= MAX_TRACKED_CLIENTS) return false;
    }
    clients.set(ip, { startedAt: now, count: 1 });
    return true;
  }
  current.count += 1;
  return current.count <= MAX_REQUESTS_PER_WINDOW;
}

function sendJson(response, status, payload, origin) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...(origin ? {
      "Access-Control-Allow-Origin": origin,
      "Vary": "Origin",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Accept",
    } : {}),
  });
  response.end(JSON.stringify(payload));
}

async function readLimitedJson(upstreamResponse) {
  const declaredLength = Number(upstreamResponse.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_UPSTREAM_BYTES) {
    throw new Error("The authorized provider response is too large.");
  }
  if (!upstreamResponse.body) throw new Error("The authorized provider response is empty.");
  const reader = upstreamResponse.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_UPSTREAM_BYTES) {
      await reader.cancel();
      throw new Error("The authorized provider response is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function handleRequest(request, response) {
  const origin = request.headers.origin;
  if (origin && !isAllowedOrigin(origin)) {
    sendJson(response, 403, { error: "Origin is not allowed." });
    return;
  }
  if (request.method === "OPTIONS") {
    if (!origin) return sendJson(response, 400, { error: "Origin is required." });
    response.writeHead(204, {
      "Access-Control-Allow-Origin": origin,
      "Vary": "Origin",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Accept",
      "Access-Control-Max-Age": "600",
    });
    response.end();
    return;
  }

  let url;
  try { url = new URL(request.url, "http://homebook.local"); } catch {
    sendJson(response, 400, { error: "Invalid request URL." });
    return;
  }
  if (url.pathname === "/health") {
    if (request.method !== "GET") {
      sendJson(response, 405, { error: "Method not allowed." }, origin);
      return;
    }
    sendJson(response, 200, { status: "ok", providerConfigured: Boolean(configuredUpstream()) }, origin);
    return;
  }
  if (url.pathname !== "/v1/media/search" || request.method !== "GET") {
    sendJson(response, 404, { error: "Route not found." }, origin);
    return;
  }
  if (!consumeRateLimit(request.socket.remoteAddress || "unknown")) {
    sendJson(response, 429, { error: "Too many searches. Please wait and try again." }, origin);
    return;
  }

  const query = cleanString(url.searchParams.get("q"), 120);
  const source = url.searchParams.get("source");
  if (source !== "bilibili" || !query || query.length < 2) {
    sendJson(response, 400, { error: "A Bilibili source and a title of at least two characters are required." }, origin);
    return;
  }

  const upstream = configuredUpstream();
  const token = process.env.HOMEBOOK_BILIBILI_AUTHORIZED_TOKEN;
  if (!upstream || !token) {
    sendJson(response, 503, { error: "The authorized Bilibili search integration is not configured." }, origin);
    return;
  }

  const target = new URL(upstream);
  target.searchParams.set("q", query);
  target.searchParams.set("source", "bilibili");

  try {
    const upstreamResponse = await fetch(target, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: "error",
    });
    if (!upstreamResponse.ok) {
      sendJson(response, upstreamResponse.status === 429 ? 503 : 502, {
        error: "The authorized provider search service could not complete the request.",
      }, origin);
      return;
    }
    const payload = await readLimitedJson(upstreamResponse);
    sendJson(response, 200, normalizeResponse(payload), origin);
  } catch {
    sendJson(response, 502, { error: "The authorized provider search service is unavailable or returned invalid data." }, origin);
  }
}

function createServer() {
  return http.createServer((request, response) => {
    handleRequest(request, response).catch(() => {
      if (!response.headersSent) sendJson(response, 500, { error: "Search service error." });
      else response.destroy();
    });
  });
}

if (require.main === module) {
  const server = createServer();
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 5_000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`HOMEBOOK search service listening on port ${PORT}`);
  });
}

module.exports = { createServer, normalizeResponse, normalizeItem, configuredUpstream, readLimitedJson };

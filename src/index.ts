import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { ApiError } from "./lib/errors";
import {
  generateApiKey,
  readApiKey,
  readBearer,
  sha256Hex,
  timingSafeEqual,
} from "./lib/auth";
import {
  consumeQuota,
  createKey,
  findActiveKey,
  listKeys,
  revokeKey,
  touchKey,
  usageToday,
} from "./lib/db";
import { toPublicKey, type ApiKeyRow, type Env } from "./lib/types";
import { openapi } from "./openapi";
import { docsPage, landingPage } from "./pages";

type Variables = {
  requestId: string;
  apiKey: ApiKeyRow;
};

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

const SERVICES = [
  { name: "portfolio", url: "https://ashonlogist.website" },
  { name: "hub", url: "https://hub.ashonlogist.website" },
  { name: "adwuma", url: "https://adwuma.ashonlogist.website" },
  { name: "kyemp3", url: "https://kyemp3.ashonlogist.website" },
  { name: "randomlink", url: "https://randomlink.ashonlogist.website" },
  { name: "netrange", url: "https://netrange.ashonlogist.website" },
  { name: "skuul", url: "https://skuul.ashonlogist.website" },
  { name: "blue-corridor", url: "https://bluecoridor.ashonlogist.website" },
  { name: "adorafashions", url: "https://adorafashions.ashonlogist.website" },
];

function allowedOrigins(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

// Request ID + security headers.
app.use("*", secureHeaders());
app.use("*", async (c, next) => {
  const requestId = c.req.header("cf-ray") ?? crypto.randomUUID();
  c.set("requestId", requestId);
  await next();
  c.header("X-Request-Id", requestId);
});

// CORS with an explicit allow-list. Wildcard is supported for local tooling.
app.use("*", async (c, next) => {
  const origin = c.req.header("origin");
  const origins = allowedOrigins(c.env.CORS_ORIGINS);
  const allowAny = origins.includes("*");
  if (origin && (allowAny || origins.includes(origin))) {
    c.header("Access-Control-Allow-Origin", allowAny ? "*" : origin);
    if (!allowAny) c.header("Vary", "Origin");
  }
  if (c.req.method === "OPTIONS") {
    c.header("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
    c.header("Access-Control-Allow-Headers", "Authorization,Content-Type,X-API-Key");
    c.header("Access-Control-Max-Age", "86400");
    return c.body(null, 204);
  }
  await next();
});

const adminAuth = async (c: any, next: any) => {
  if (!c.env.ADMIN_TOKEN) {
    throw new ApiError(503, "not_configured", "ADMIN_TOKEN is not configured");
  }
  const provided = readBearer(c.req.raw.headers);
  if (!provided || !timingSafeEqual(provided, c.env.ADMIN_TOKEN)) {
    throw new ApiError(401, "unauthorized", "A valid admin token is required");
  }
  await next();
};

const apiKeyAuth = async (c: any, next: any) => {
  const raw = readApiKey(c.req.raw.headers);
  if (!raw) {
    throw new ApiError(401, "missing_api_key", "Provide an API key via X-API-Key or Authorization: Bearer");
  }
  const key = await findActiveKey(c.env.DB, await sha256Hex(raw));
  if (!key) {
    throw new ApiError(401, "invalid_api_key", "The API key is invalid or revoked");
  }
  const day = new Date().toISOString().slice(0, 10);
  const hits = await consumeQuota(c.env.DB, key, day);
  if (hits === null) {
    throw new ApiError(429, "rate_limited", "Daily quota exceeded for this API key");
  }
  c.header("RateLimit-Limit", String(key.daily_limit));
  c.header("RateLimit-Remaining", String(Math.max(0, key.daily_limit - hits)));
  await touchKey(c.env.DB, key.id);
  c.set("apiKey", key);
  await next();
};

// Browsers get a human-friendly landing page; API clients still get JSON.
app.get("/", (c) => {
  const accept = c.req.header("accept") ?? "";
  if (accept.includes("text/html")) return c.html(landingPage(c.env));
  return c.json({
    name: c.env.APP_NAME ?? "Ashonlogist API",
    version: c.env.API_VERSION ?? "v1",
    environment: c.env.APP_ENV ?? "production",
    docs: "/docs",
    openapi: "/openapi.json",
    health: "/health",
  });
});

app.get("/docs", (c) => c.html(docsPage(c.env)));

app.get("/health", (c) =>
  c.json({
    status: "ok",
    service: "ashonlogist-api",
    version: c.env.API_VERSION ?? "v1",
    time: new Date().toISOString(),
  }),
);

app.get("/openapi.json", (c) => c.json(openapi));

app.get("/v1", (c) =>
  c.json({
    version: c.env.API_VERSION ?? "v1",
    endpoints: [
      { method: "GET", path: "/v1/status", auth: false },
      { method: "GET", path: "/v1/me", auth: "api_key" },
      { method: "GET", path: "/v1/admin/keys", auth: "admin" },
      { method: "POST", path: "/v1/admin/keys", auth: "admin" },
      { method: "DELETE", path: "/v1/admin/keys/:id", auth: "admin" },
    ],
  }),
);

app.get("/v1/status", (c) =>
  c.json({
    status: "ok",
    updated_at: new Date().toISOString(),
    services: SERVICES,
  }),
);

app.get("/v1/me", apiKeyAuth, async (c) => {
  const key = c.get("apiKey");
  const day = new Date().toISOString().slice(0, 10);
  return c.json({
    key: toPublicKey(key),
    usage: {
      day,
      hits: await usageToday(c.env.DB, key.id, day),
      daily_limit: key.daily_limit,
    },
  });
});

app.get("/v1/admin/keys", adminAuth, async (c) => {
  const rows = await listKeys(c.env.DB);
  return c.json({ keys: rows.map(toPublicKey) });
});

app.post("/v1/admin/keys", adminAuth, async (c) => {
  let body: unknown = {};
  try {
    body = await c.req.json();
  } catch {
    body = {};
  }
  const input = (body ?? {}) as { name?: unknown; daily_limit?: unknown };
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) {
    throw new ApiError(400, "invalid_request", "`name` is required");
  }
  const requested = Number(input.daily_limit);
  const dailyLimit =
    Number.isInteger(requested) && requested > 0 ? requested : 1000;

  const generated = await generateApiKey();
  const row = await createKey(c.env.DB, {
    id: crypto.randomUUID(),
    name,
    hash: generated.hash,
    prefix: generated.prefix,
    dailyLimit,
    createdAt: new Date().toISOString(),
  });

  return c.json({ ...toPublicKey(row), key: generated.plaintext }, 201);
});

app.delete("/v1/admin/keys/:id", adminAuth, async (c) => {
  const row = await revokeKey(c.env.DB, c.req.param("id"));
  if (!row) throw new ApiError(404, "not_found", "API key not found");
  return c.json({ key: toPublicKey(row) });
});

app.notFound((c) =>
  c.json(
    {
      error: {
        code: "not_found",
        message: "Route not found",
        requestId: c.get("requestId") ?? null,
      },
    },
    404,
  ),
);

app.onError((err, c) => {
  const requestId = c.get("requestId") ?? null;
  if (err instanceof ApiError) {
    return c.json(
      { error: { code: err.code, message: err.message, requestId } },
      err.status as any,
    );
  }
  console.error("Unhandled error", { requestId, error: err });
  return c.json(
    {
      error: {
        code: "internal_error",
        message: "Internal server error",
        requestId,
      },
    },
    500,
  );
});

export default app;

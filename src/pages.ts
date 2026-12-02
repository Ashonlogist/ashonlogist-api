import type { Env } from "./lib/types";

const SHARED_STYLE = `
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #e6e8ee;
    background:
      radial-gradient(1200px 600px at 15% -10%, rgba(99,102,241,.28), transparent 60%),
      radial-gradient(1000px 500px at 100% 0%, rgba(34,211,238,.18), transparent 55%),
      #0b0d12;
  }
  a { color: #a5b4fc; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .wrap { max-width: 860px; margin: 0 auto; padding: 64px 24px 48px; }
  .badge {
    display: inline-flex; align-items: center; gap: 8px;
    font-size: 13px; letter-spacing: .02em;
    padding: 6px 12px; border-radius: 999px;
    border: 1px solid rgba(255,255,255,.14);
    background: rgba(255,255,255,.05);
    color: #c7d2fe;
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #34d399; box-shadow: 0 0 0 4px rgba(52,211,153,.15); }
  h1 { font-size: clamp(32px, 5vw, 52px); line-height: 1.05; margin: 24px 0 12px; letter-spacing: -.02em; }
  .lede { font-size: 18px; color: #9aa3b2; max-width: 60ch; margin: 0 0 36px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
  .card {
    display: block; padding: 20px; border-radius: 16px;
    border: 1px solid rgba(255,255,255,.10);
    background: linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.02));
    transition: transform .15s ease, border-color .15s ease, background .15s ease;
  }
  .card:hover { transform: translateY(-2px); border-color: rgba(165,180,252,.45); text-decoration: none; }
  .card .k { font-weight: 650; color: #eef2ff; margin-bottom: 6px; }
  .card .d { font-size: 14px; color: #98a2b3; }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: .92em; padding: 2px 6px; border-radius: 6px;
    background: rgba(255,255,255,.08); color: #dbeafe;
  }
  .section { margin-top: 40px; }
  .section h2 { font-size: 15px; text-transform: uppercase; letter-spacing: .12em; color: #7c8698; margin: 0 0 14px; }
  .row { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,.07); font-size: 15px; }
  .row:last-child { border-bottom: 0; }
  .muted { color: #8b95a7; }
  footer { margin-top: 48px; font-size: 13px; color: #6b7385; }
`;

export function landingPage(env: Env): string {
  const name = env.APP_NAME ?? "Ashonlogist API";
  const version = env.API_VERSION ?? "v1";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
<meta name="description" content="Shared backend for the Ashonlogist ecosystem.">
<style>${SHARED_STYLE}</style>
</head>
<body>
  <main class="wrap">
    <span class="badge"><span class="dot"></span> ${version} · operational</span>
    <h1>${name}</h1>
    <p class="lede">Shared backend for the Ashonlogist ecosystem. Hono on Cloudflare Workers, with D1-backed API keys and per-key daily quotas.</p>

    <div class="grid">
      <a class="card" href="/docs">
        <div class="k">Interactive docs &rarr;</div>
        <div class="d">Browse and try every endpoint in the browser.</div>
      </a>
      <a class="card" href="/openapi.json">
        <div class="k">OpenAPI spec</div>
        <div class="d">Machine-readable OpenAPI 3.1 document.</div>
      </a>
      <a class="card" href="/v1/status">
        <div class="k">Service status</div>
        <div class="d">Live list of services in the ecosystem.</div>
      </a>
      <a class="card" href="/health">
        <div class="k">Health check</div>
        <div class="d">Liveness probe used by monitoring.</div>
      </a>
    </div>

    <section class="section">
      <h2>Authentication</h2>
      <div class="row"><span>API keys</span><span class="muted"><code>X-API-Key</code> or <code>Authorization: Bearer</code></span></div>
      <div class="row"><span>Admin</span><span class="muted"><code>Authorization: Bearer &lt;ADMIN_TOKEN&gt;</code></span></div>
      <div class="row"><span>Quota</span><span class="muted">Enforced per key, per day</span></div>
    </section>

    <section class="section">
      <h2>Quick start</h2>
      <div class="row"><span class="muted">Key metadata + usage</span><code>GET /v1/me</code></div>
      <div class="row"><span class="muted">Create a key (admin)</span><code>POST /v1/admin/keys</code></div>
      <div class="row"><span class="muted">Revoke a key (admin)</span><code>DELETE /v1/admin/keys/:id</code></div>
    </section>

    <footer>
      &copy; Ashonlogist · <a href="https://ashonlogist.website">ashonlogist.website</a>
    </footer>
  </main>
</body>
</html>`;
}

export function docsPage(env: Env): string {
  const name = env.APP_NAME ?? "Ashonlogist API";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} — API Reference</title>
<style>${SHARED_STYLE}
  .bar { max-width: 100%; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,.08); }
  .bar a { font-weight: 600; }
  #fallback { max-width: 720px; margin: 48px auto; padding: 0 24px; }
</style>
</head>
<body>
  <div class="bar">
    <a href="/">&larr; ${name}</a>
    <a href="/openapi.json">openapi.json</a>
  </div>
  <div id="fallback">
    <p class="muted">Loading the interactive API reference&hellip; If it does not appear, open
      <a href="/openapi.json">/openapi.json</a> directly.</p>
  </div>
  <script id="api-reference" data-url="/openapi.json"></script>
  <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1"></script>
</body>
</html>`;
}

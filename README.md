# Ashonlogist API

Shared backend for the Ashonlogist ecosystem, served at **https://api.ashonlogist.website**.

- Runtime: Cloudflare Workers
- Framework: Hono + TypeScript
- Database: Cloudflare D1 (`ashonlogist-api-db`)
- Deploy: Cloudflare Workers Builds from this GitHub repo (push to `main`)

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/` | none | Landing page (HTML) or JSON service info |
| GET | `/docs` | none | Interactive API reference |
| GET | `/health` | none | Liveness probe |
| GET | `/openapi.json` | none | OpenAPI 3.1 spec |
| GET | `/v1` | none | Endpoint index |
| GET | `/v1/status` | none | List of Ashonlogist services |
| GET | `/v1/me` | API key | Key metadata + today's usage |
| GET | `/v1/admin/keys` | admin | List keys |
| POST | `/v1/admin/keys` | admin | Create a key (plaintext returned once) |
| DELETE | `/v1/admin/keys/:id` | admin | Revoke a key |

API keys are sent as `X-API-Key: <key>` or `Authorization: Bearer <key>`.
Admin calls use `Authorization: Bearer <ADMIN_TOKEN>`.

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars   # set a local ADMIN_TOKEN
npm run db:migrate:local
npm run dev
```

## Database

```sh
npm run db:migrate:remote
```

Migrations live in `migrations/` and are applied with Wrangler.

## Deploy

Pushes to `main` trigger Cloudflare Workers Builds:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

`wrangler.jsonc` binds the D1 database and the `api.ashonlogist.website`
custom domain, so a successful deploy provisions DNS and the certificate.

## Secrets

Set `ADMIN_TOKEN` as a Worker secret (not in `wrangler.jsonc`):

```sh
npx wrangler secret put ADMIN_TOKEN
```

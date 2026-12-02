export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Ashonlogist API",
    version: "0.1.0",
    description:
      "Shared backend for the Ashonlogist ecosystem. API keys are stored as SHA-256 hashes and limited per day.",
  },
  servers: [{ url: "https://api.ashonlogist.website" }],
  components: {
    securitySchemes: {
      ApiKey: { type: "apiKey", in: "header", name: "X-API-Key" },
      Bearer: { type: "http", scheme: "bearer" },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              requestId: { type: "string", nullable: true },
            },
            required: ["code", "message"],
          },
        },
      },
      ApiKey: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          prefix: { type: "string" },
          daily_limit: { type: "integer" },
          active: { type: "boolean" },
          created_at: { type: "string" },
          last_used_at: { type: "string", nullable: true },
        },
      },
    },
  },
  paths: {
    "/": {
      get: {
        summary: "Landing page (HTML for browsers, JSON for API clients)",
        responses: { "200": { description: "Service info or landing page" } },
      },
    },
    "/docs": {
      get: {
        summary: "Interactive API reference",
        responses: { "200": { description: "HTML documentation" } },
      },
    },
    "/health": {
      get: {
        summary: "Liveness probe",
        responses: { "200": { description: "Service is up" } },
      },
    },
    "/v1/status": {
      get: {
        summary: "Status of the Ashonlogist services",
        responses: { "200": { description: "Service list" } },
      },
    },
    "/v1/me": {
      get: {
        summary: "Metadata and today's usage for the calling key",
        security: [{ ApiKey: [] }],
        responses: {
          "200": { description: "Key metadata" },
          "401": { description: "Missing or invalid key", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "429": { description: "Daily quota exceeded", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/v1/admin/keys": {
      get: {
        summary: "List API keys",
        security: [{ Bearer: [] }],
        responses: { "200": { description: "Key list" } },
      },
      post: {
        summary: "Create an API key",
        security: [{ Bearer: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name"],
                properties: {
                  name: { type: "string" },
                  daily_limit: { type: "integer", minimum: 1, default: 1000 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Created key (plaintext returned once)" },
          "401": { description: "Invalid admin token" },
        },
      },
    },
    "/v1/admin/keys/{id}": {
      delete: {
        summary: "Revoke an API key",
        security: [{ Bearer: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Revoked key" },
          "404": { description: "Not found" },
        },
      },
    },
  },
} as const;

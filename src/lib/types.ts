export interface Env {
  DB: D1Database;
  ADMIN_TOKEN: string;
  APP_NAME: string;
  APP_ENV: string;
  API_VERSION: string;
  CORS_ORIGINS: string;
}

export interface ApiKeyRow {
  id: string;
  name: string;
  key_hash: string;
  prefix: string;
  daily_limit: number;
  active: number;
  created_at: string;
  last_used_at: string | null;
}

export interface ApiKeyPublic {
  id: string;
  name: string;
  prefix: string;
  daily_limit: number;
  active: boolean;
  created_at: string;
  last_used_at: string | null;
}

export function toPublicKey(row: ApiKeyRow): ApiKeyPublic {
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    daily_limit: row.daily_limit,
    active: row.active === 1,
    created_at: row.created_at,
    last_used_at: row.last_used_at,
  };
}

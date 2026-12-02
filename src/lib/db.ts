import type { ApiKeyRow } from "./types";

export interface NewApiKey {
  id: string;
  name: string;
  hash: string;
  prefix: string;
  dailyLimit: number;
  createdAt: string;
}

export async function createKey(db: D1Database, key: NewApiKey): Promise<ApiKeyRow> {
  const row = await db
    .prepare(
      `INSERT INTO api_keys (id, name, key_hash, prefix, daily_limit, active, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?)
       RETURNING *`,
    )
    .bind(key.id, key.name, key.hash, key.prefix, key.dailyLimit, key.createdAt)
    .first<ApiKeyRow>();
  if (!row) throw new Error("Failed to create API key");
  return row;
}

export async function findActiveKey(db: D1Database, hash: string): Promise<ApiKeyRow | null> {
  return db
    .prepare(`SELECT * FROM api_keys WHERE key_hash = ? AND active = 1`)
    .bind(hash)
    .first<ApiKeyRow>();
}

export async function listKeys(db: D1Database): Promise<ApiKeyRow[]> {
  const { results } = await db
    .prepare(`SELECT * FROM api_keys ORDER BY created_at DESC`)
    .all<ApiKeyRow>();
  return results ?? [];
}

export async function revokeKey(db: D1Database, id: string): Promise<ApiKeyRow | null> {
  return db
    .prepare(`UPDATE api_keys SET active = 0 WHERE id = ? RETURNING *`)
    .bind(id)
    .first<ApiKeyRow>();
}

export async function touchKey(db: D1Database, id: string): Promise<void> {
  await db
    .prepare(`UPDATE api_keys SET last_used_at = ? WHERE id = ?`)
    .bind(new Date().toISOString(), id)
    .run();
}

/**
 * Atomically increments today's usage and returns the new count.
 * Returns null when the key has already reached its daily limit.
 */
export async function consumeQuota(
  db: D1Database,
  key: ApiKeyRow,
  day: string,
): Promise<number | null> {
  const row = await db
    .prepare(
      `INSERT INTO api_key_usage (key_id, day, hits) VALUES (?, ?, 1)
       ON CONFLICT(key_id, day) DO UPDATE SET hits = hits + 1
       WHERE api_key_usage.hits < ?
       RETURNING hits`,
    )
    .bind(key.id, day, key.daily_limit)
    .first<{ hits: number }>();
  return row ? row.hits : null;
}

export async function usageToday(
  db: D1Database,
  keyId: string,
  day: string,
): Promise<number> {
  const row = await db
    .prepare(`SELECT hits FROM api_key_usage WHERE key_id = ? AND day = ?`)
    .bind(keyId, day)
    .first<{ hits: number }>();
  return row?.hits ?? 0;
}

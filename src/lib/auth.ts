const encoder = new TextEncoder();

/** SHA-256 of a string, lowercase hex. Used to store API keys at rest. */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export interface GeneratedApiKey {
  plaintext: string;
  hash: string;
  prefix: string;
}

/** Creates a 256-bit key. Only the hash should ever be persisted. */
export async function generateApiKey(): Promise<GeneratedApiKey> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const plaintext = `ask_live_${toBase64Url(bytes)}`;
  return {
    plaintext,
    hash: await sha256Hex(plaintext),
    prefix: plaintext.slice(0, 14),
  };
}

/** Constant-time string comparison for secrets. */
export function timingSafeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left[i] ^ right[i];
  return diff === 0;
}

/** Reads an API key from `X-API-Key` or `Authorization: Bearer`. */
export function readApiKey(headers: Headers): string | null {
  const direct = headers.get("x-api-key");
  if (direct) return direct.trim();
  const auth = headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return null;
}

/** Reads an admin token from `Authorization: Bearer`. */
export function readBearer(headers: Headers): string | null {
  const auth = headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return null;
}

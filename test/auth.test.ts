import { describe, expect, it } from "vitest";
import { generateApiKey, readApiKey, sha256Hex, timingSafeEqual } from "../src/lib/auth";

describe("auth", () => {
  it("hashes deterministically", async () => {
    expect(await sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("generates unique prefixed keys", async () => {
    const a = await generateApiKey();
    const b = await generateApiKey();
    expect(a.plaintext.startsWith("ask_live_")).toBe(true);
    expect(a.plaintext).not.toBe(b.plaintext);
    expect(a.hash).toBe(await sha256Hex(a.plaintext));
    expect(a.prefix).toBe(a.plaintext.slice(0, 14));
  });

  it("compares secrets safely", () => {
    expect(timingSafeEqual("token", "token")).toBe(true);
    expect(timingSafeEqual("token", "tokeN")).toBe(false);
    expect(timingSafeEqual("short", "longer")).toBe(false);
  });

  it("reads keys from either header", () => {
    expect(readApiKey(new Headers({ "x-api-key": "abc" }))).toBe("abc");
    expect(readApiKey(new Headers({ authorization: "Bearer xyz" }))).toBe("xyz");
    expect(readApiKey(new Headers())).toBeNull();
  });
});

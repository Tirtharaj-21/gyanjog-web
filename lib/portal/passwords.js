import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const N = 32768;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 64 * 1024 * 1024;

export const MIN_PASSWORD_LENGTH = 8;

// Stored as "scrypt$N$r$p$salt$hash" so the cost can be raised later without breaking old hashes.
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH, { N, r: R, p: P, maxmem: MAX_MEMORY });
  return ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password, stored) {
  const [scheme, n, r, p, salt, hash] = String(stored ?? "").split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const key = await scryptAsync(password, Buffer.from(salt, "base64"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAX_MEMORY,
  });
  return timingSafeEqual(key, expected);
}

// The old PHP portal stores branch passwords in plain text. Compare them in constant time.
export function matchesLegacyPassword(password, legacy) {
  if (!password || !legacy) return false;
  return timingSafeEqual(sha256(password), sha256(legacy));
}

export function sha256(value) {
  return createHash("sha256").update(String(value)).digest();
}

export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function tokenHash(token) {
  return sha256(token).toString("hex");
}

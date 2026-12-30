import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptRaw = promisify(scrypt);

// scrypt runs on Node's small shared thread pool (4 threads), which database connections (host
// name lookup), file reads and response compression also need. During a burst of logins, hashes
// filled every thread, new database connections timed out after 10 s and logins failed with 500.
// At most two hashes run at once; the others wait their turn, so two threads always stay free.
const MAX_PARALLEL_HASHES = 2;
let runningHashes = 0;
const waitingHashes = [];
async function scryptAsync(...args) {
  if (runningHashes >= MAX_PARALLEL_HASHES) await new Promise((resolve) => waitingHashes.push(resolve));
  else runningHashes += 1;
  try {
    return await scryptRaw(...args);
  } finally {
    const next = waitingHashes.shift();
    if (next) next(); // hands this slot straight to the next waiting hash
    else runningHashes -= 1;
  }
}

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

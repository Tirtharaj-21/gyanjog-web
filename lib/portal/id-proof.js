import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// ID proof numbers (Aadhaar, Voter ID, PAN) are stored encrypted with AES-256-GCM.
// The key is ID_PROOF_ENCRYPTION_KEY: 64 hexadecimal characters (32 random bytes), set only
// on the server (Vercel environment variables). Without the key the numbers cannot be read,
// so keep a safe copy of it: if it is lost, the stored numbers are lost too.
// Stored format: v1:<iv>:<tag>:<ciphertext> (base64).

function key() {
  const hex = process.env.ID_PROOF_ENCRYPTION_KEY ?? "";
  return /^[0-9a-fA-F]{64}$/.test(hex) ? Buffer.from(hex, "hex") : null;
}

export const idProofKeyConfigured = () => key() !== null;

export function encryptIdProof(value) {
  const secret = key();
  if (!secret) throw new Error("ID_PROOF_ENCRYPTION_KEY is not set (64 hexadecimal characters).");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret, iv);
  const data = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), data].map((part) => (typeof part === "string" ? part : part.toString("base64"))).join(":");
}

// Only for the printed admission form. Returns null if the value cannot be decrypted.
export function decryptIdProof(stored) {
  const secret = key();
  const [version, iv, tag, data] = String(stored ?? "").split(":");
  if (!secret || version !== "v1" || !iv || !tag || !data) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", secret, Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// What the screens show: only the last 4 characters.
export const maskedIdProof = (last4) => (last4 ? `XXXX XXXX ${last4}` : "");

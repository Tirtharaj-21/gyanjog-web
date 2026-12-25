import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";

// Uploaded documents are private. Stored values:
//   "blob:<pathname>"  Vercel Blob (private access, needs BLOB_READ_WRITE_TOKEN)
//   "local:<pathname>" .portal-uploads/ folder, development only
//   "profile/..."      file saved by the old PHP site. Served only when LEGACY_FILES_BASE_URL
//                      names where those files are still published (e.g. https://old.gyanjog.org);
//                      the file is fetched on the server and never linked to directly.
const LOCAL_DIR = path.join(process.cwd(), ".portal-uploads");
export const MAX_FILE_BYTES = 1024 * 1024;

const TYPES = [
  { ext: "jpg", type: "image/jpeg", magic: [0xff, 0xd8, 0xff] },
  { ext: "png", type: "image/png", magic: [0x89, 0x50, 0x4e, 0x47] },
  { ext: "pdf", type: "application/pdf", magic: [0x25, 0x50, 0x44, 0x46] },
];

const sizeText = (bytes) => `${bytes / (1024 * 1024)} MB`;

// Returns { file } for a valid upload, { error } for an invalid one, or {} if none was chosen.
// The type is checked from the file's first bytes, not from its name.
export async function readUpload(value, label, { required = true, allowPdf = true, maxBytes = MAX_FILE_BYTES } = {}) {
  if (!value || typeof value === "string" || value.size === 0) {
    return required ? { error: `${label} is required.` } : {};
  }
  if (value.size > maxBytes) return { error: `${label} must be ${sizeText(maxBytes)} or smaller.` };
  const bytes = Buffer.from(await value.arrayBuffer());
  const kind = TYPES.find(({ magic }) => magic.every((byte, i) => bytes[i] === byte));
  if (!kind || (kind.ext === "pdf" && !allowPdf)) {
    return { error: `${label} must be a JPG or PNG image${allowPdf ? " or a PDF" : ""}.` };
  }
  return { file: { bytes, ...kind } };
}

export async function saveUpload(file, folder) {
  const pathname = `portal/${folder}/${randomUUID()}.${file.ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    await put(pathname, file.bytes, { access: "private", contentType: file.type });
    return `blob:${pathname}`;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("File storage is not configured (BLOB_READ_WRITE_TOKEN).");
  }
  const target = path.join(LOCAL_DIR, pathname);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, file.bytes);
  return `local:${pathname}`;
}

// Deletes a file this site stored (used for uploads that were never used by a form).
export async function deleteStoredFile(stored) {
  const value = String(stored ?? "");
  const pathname = value.slice(value.indexOf(":") + 1);
  if (!/^portal\/[a-z-]+\/[0-9a-f-]{36}\.(jpg|png|pdf)$/.test(pathname)) return;
  if (value.startsWith("blob:") && process.env.BLOB_READ_WRITE_TOKEN) await del(pathname);
  else if (value.startsWith("local:")) await unlink(path.join(LOCAL_DIR, pathname)).catch(() => {});
}

const typeOf = (name) => TYPES.find(({ ext }) => name.endsWith(`.${ext}`))?.type;

const LEGACY_TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", pdf: "application/pdf" };

async function openLegacyFile(value) {
  const match = /^profile\/([^/\\]+)\.(jpe?g|png|pdf)$/i.exec(value);
  const base = process.env.LEGACY_FILES_BASE_URL;
  if (!match || match[1].includes("..") || !base) return null;
  let url;
  try {
    url = new URL(`profile/${encodeURIComponent(`${match[1]}.${match[2]}`)}`, base.replace(/\/*$/, "/"));
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!response?.ok || !response.body) return null;
  return { body: response.body, type: LEGACY_TYPES[match[2].toLowerCase()] };
}

// Returns a Response body and content type, or null if the file is not stored by this site.
export async function openStoredFile(stored) {
  const value = String(stored ?? "");
  if (value.startsWith("profile/")) return openLegacyFile(value);
  const pathname = value.slice(value.indexOf(":") + 1);
  if (!/^portal\/[a-z-]+\/[0-9a-f-]{36}\.(jpg|png|pdf)$/.test(pathname)) return null;
  if (value.startsWith("blob:") && process.env.BLOB_READ_WRITE_TOKEN) {
    const result = await get(pathname, { access: "private" });
    return result?.statusCode === 200 ? { body: result.stream, type: result.blob.contentType } : null;
  }
  if (value.startsWith("local:") && process.env.NODE_ENV !== "production") {
    const body = await readFile(path.join(LOCAL_DIR, pathname)).catch(() => null);
    return body && { body, type: typeOf(pathname) };
  }
  return null;
}

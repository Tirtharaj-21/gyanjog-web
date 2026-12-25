// Uploads the admission form master copy to PRIVATE Vercel Blob storage, for deployments that
// are built from git (the master is not in git because it has a real signature and stamp).
//
//   BLOB_READ_WRITE_TOKEN=... node db/scripts/upload-master-form.mjs [path/to/master_copy.pdf]
//
// The site reads it from private/enrolment-form/master_copy.pdf in the project first, then
// from this Blob path (lib/enrolment/form-pdf.js). Private Blob files are only readable with the
// store token on the server; there is no public link.
import { readFile } from "node:fs/promises";
import { put } from "@vercel/blob";

const file = process.argv[2] ?? "private/enrolment-form/master_copy.pdf";
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("Set BLOB_READ_WRITE_TOKEN (Vercel → Storage → Blob → the store's token) first.");
  process.exit(1);
}
const bytes = await readFile(file);
if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
  console.error(`${file} is not a PDF.`);
  process.exit(1);
}
await put("private/enrolment-form/master_copy.pdf", bytes, {
  access: "private",
  contentType: "application/pdf",
  addRandomSuffix: false,
  allowOverwrite: true,
});
console.log(`Uploaded ${file} (${bytes.length} bytes) to private Blob storage.`);

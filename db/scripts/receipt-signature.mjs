// Prepares the chairman's signature for the money receipts (lib/portal/receipt.js) from the
// signature PDF supplied by the institute, and optionally uploads it to PRIVATE Vercel Blob.
//
//   node db/scripts/receipt-signature.mjs path/to/Chairman_signature.pdf
//   BLOB_READ_WRITE_TOKEN=... node db/scripts/receipt-signature.mjs path/to/Chairman_signature.pdf --upload
//
// The original scanned picture is taken out of the PDF unchanged (no redrawing), the white paper
// is made transparent and the picture is cropped to the ink with a small margin, at the scan's
// own resolution. On white paper the result looks exactly like the scan.
//
// It is a real signature and the repo is public, so the PNG is kept out of git (.gitignore):
// the site reads private/receipt/chairman_signature.png in the project first, then the same
// path in private Blob storage (deployments built from git). sharp comes with Next.js.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import sharp from "sharp";

const SIGNATURE_PATH = "private/receipt/chairman_signature.png";
const [source, flag] = process.argv.slice(2);
if (!source) {
  console.error("Usage: node db/scripts/receipt-signature.mjs path/to/Chairman_signature.pdf [--upload]");
  process.exit(1);
}

// 1. The scanned picture inside the PDF (the PDF holds exactly one).
const pdf = await PDFDocument.load(await readFile(source));
const images = pdf.context.enumerateIndirectObjects()
  .map(([, object]) => object)
  .filter((object) => object instanceof PDFRawStream && String(object.dict.get(PDFName.of("Subtype"))) === "/Image");
if (images.length !== 1) throw new Error(`Expected one picture in the PDF, found ${images.length}.`);
const { data, info } = await sharp(Buffer.from(images[0].contents)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;

// 2. Paper colour: the 90th percentile of each channel (most of the scan is paper).
const paper = [0, 1, 2].map((channel) => {
  const values = new Uint8Array(width * height);
  for (let i = 0; i < values.length; i += 1) values[i] = data[i * 3 + channel];
  return Math.max(200, values.sort()[Math.floor(values.length * 0.9)]);
});

// 3. Paper -> transparent ("colour to alpha" against the paper colour). Each pixel keeps the
// colour it had on the paper; faint scanner noise (under 10% ink) becomes fully transparent.
const out = Buffer.alloc(width * height * 4);
let [left, top, right, bottom] = [width, height, -1, -1];
for (let y = 0; y < height; y += 1) {
  for (let x = 0; x < width; x += 1) {
    const i = y * width + x;
    const rgb = [0, 1, 2].map((c) => Math.min(255, (data[i * 3 + c] * 255) / paper[c]));
    let alpha = Math.max(...rgb.map((v) => (255 - v) / 255));
    if (alpha < 0.1) alpha = 0;
    for (let c = 0; c < 3; c += 1) {
      out[i * 4 + c] = alpha ? Math.round(Math.max(0, Math.min(255, 255 - (255 - rgb[c]) / alpha))) : 255;
    }
    out[i * 4 + 3] = Math.round(alpha * 255);
    if (alpha > 0.35) {
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
}
if (right < 0) throw new Error("No ink found in the picture.");

// 4. Crop to the ink (signature, name, designation and institute) with a small margin.
const margin = 10;
const crop = {
  left: Math.max(0, left - margin),
  top: Math.max(0, top - margin),
  width: Math.min(width, right + margin + 1) - Math.max(0, left - margin),
  height: Math.min(height, bottom + margin + 1) - Math.max(0, top - margin),
};
const png = await sharp(out, { raw: { width, height, channels: 4 } }).extract(crop).png({ compressionLevel: 9 }).toBuffer();
await mkdir(path.dirname(SIGNATURE_PATH), { recursive: true });
await writeFile(SIGNATURE_PATH, png);
console.log(`Scan ${width}x${height}px, paper rgb(${paper.join(",")}); saved ${SIGNATURE_PATH} (${crop.width}x${crop.height}px, ${png.length} bytes).`);

// 5. Optional: private Blob copy for deployments built from git.
if (flag === "--upload") {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error("Set BLOB_READ_WRITE_TOKEN (Vercel → Storage → Blob → the store's token) to upload.");
    process.exit(1);
  }
  const { put } = await import("@vercel/blob");
  await put(SIGNATURE_PATH, png, { access: "private", contentType: "image/png", addRandomSuffix: false, allowOverwrite: true });
  console.log("Uploaded to private Blob storage.");
}

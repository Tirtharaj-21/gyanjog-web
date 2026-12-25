"use client";

import { uploadDocumentAction } from "@/lib/portal/upload-action";

const MB = 1024 * 1024;

// Phone photos are often 3-8 MB. Re-encode images as JPEG (longest side 1600 px) so each
// file stays small. PDFs are sent unchanged.
async function shrink(file) {
  if (!file.type.startsWith("image/") || (file.type === "image/jpeg" && file.size < 400 * 1024)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // e.g. HEIC on a browser that cannot read it; the server will explain.
  }
}

// A photo of a signature on white paper: the paper becomes transparent and the picture is
// cropped to the ink, so on the form only the signature shows (as a small PNG).
// Returns the original file if it cannot be read or no ink is found.
export async function cleanSignature(file) {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0, width, height);
    const image = context.getImageData(0, 0, width, height);
    const px = image.data;

    // The paper's brightness: the 90th percentile of all pixels (most of the photo is paper).
    const histogram = new Array(256).fill(0);
    const light = new Uint8Array(width * height);
    for (let i = 0; i < light.length; i += 1) {
      light[i] = Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]);
      histogram[light[i]] += 1;
    }
    let seen = 0;
    let paper = 255;
    for (let v = 0; v < 256; v += 1) {
      seen += histogram[v];
      if (seen >= light.length * 0.9) { paper = v; break; }
    }
    const range = Math.max(40, paper * 0.5);
    let [left, top, right, bottom] = [width, height, -1, -1];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = y * width + x;
        const alpha = Math.max(0, Math.min(255, Math.round(((paper - 18 - light[i]) * 255) / range)));
        px[i * 4 + 3] = alpha;
        if (alpha > 60) {
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      }
    }
    if (right < 0) return file; // no ink found
    context.putImageData(image, 0, 0);
    const margin = 8;
    const crop = document.createElement("canvas");
    const [x0, y0] = [Math.max(0, left - margin), Math.max(0, top - margin)];
    crop.width = Math.min(width, right + margin + 1) - x0;
    crop.height = Math.min(height, bottom + margin + 1) - y0;
    crop.getContext("2d").drawImage(canvas, x0, y0, crop.width, crop.height, 0, 0, crop.width, crop.height);
    const blob = await new Promise((resolve) => crop.toBlob(resolve, "image/png"));
    return blob ? new File([blob], "signature.png", { type: "image/png" }) : file;
  } catch {
    return file;
  }
}

// Files already uploaded from this page: if the form comes back with an error and is sent
// again, the same chosen file is not uploaded a second time.
const uploaded = new WeakMap();

// Prepares the form for sending. Each chosen file is made smaller (a signature is cleaned),
// checked for size, and uploaded on its own request; the form then carries only a token per
// file, so no request goes over the hosting limit. Inputs say what they are with
// data-kind (upload kind), data-label (name in messages) and data-max-bytes.
// options: context "branch" (the admission form: files go up one by one); without a context the
// files are sent with the form (payment proof).
// Returns { data } or { error, field }.
export async function prepareFormData(form, { context } = {}) {
  const data = new FormData(form);
  for (const [name, value] of [...data.entries()]) {
    if (!(value instanceof File)) continue;
    if (value.size === 0) {
      data.delete(name);
      continue;
    }
    const input = form.querySelector(`[name="${name}"]`);
    const kind = input?.dataset.kind ?? name;
    const label = input?.dataset.label ?? name;
    const maxBytes = Number(input?.dataset.maxBytes) || MB;

    let token = uploaded.get(value);
    if (!token) {
      const file = kind === "signature" ? await cleanSignature(value) : await shrink(value);
      if (file.size > maxBytes) {
        return { error: `${label} is larger than ${maxBytes / MB} MB. Please choose a smaller file.`, field: name };
      }
      if (!context) {
        data.set(name, file);
        continue;
      }
      const request = new FormData();
      request.set("context", context);
      request.set("kind", kind);
      request.set("file", file);
      const result = await uploadDocumentAction(request).catch(() => ({ error: `${label} could not be uploaded. Please check the connection and try again.` }));
      if (result.error) return { error: result.error, field: name };
      token = result.token;
      uploaded.set(value, token);
    }
    data.delete(name);
    data.set(`${kind}_upload`, token);
  }
  return { data };
}

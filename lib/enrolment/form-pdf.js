import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { get } from "@vercel/blob";
import { decodePDFRawStream, PDFArray, PDFDocument, PDFRawStream, rgb, StandardFonts } from "pdf-lib";
import { query } from "@/lib/db";
import { getCourseByName } from "@/lib/portal/course-fees";
import { currentCourseName, oldCourseDuration } from "@/src/data/studentCourses";
import { feeTableRows, parsePlan, planLabel } from "@/lib/portal/fee-plan";
import { openStoredFile } from "@/lib/portal/files";
import { decryptIdProof } from "@/lib/portal/id-proof";

// Fills the ORIGINAL 4-page "Student Enrollment & Training Agreement" (master_copy.pdf) with a
// student's details. The master is never changed or redesigned: its pages are pictures, so the
// details are written on top by position, and the few old typed texts that the details replace
// are removed from the page (not covered), so no table line is hidden.
//
// The master contains a real signature and stamp, so it is kept out of public/ and out of git:
//   1. private/enrolment-form/master_copy.pdf in the project (included in the Vercel deployment
//      by outputFileTracingIncludes in next.config.js when the file is there at build time), or
//   2. Vercel Blob, private, at private/enrolment-form/master_copy.pdf (see db/scripts/).

const MASTER_FILE = path.join(process.cwd(), "private", "enrolment-form", "master_copy.pdf");
export const MASTER_BLOB_PATH = "private/enrolment-form/master_copy.pdf";

async function loadMaster() {
  if (globalThis.__gyanjogMasterForm) return globalThis.__gyanjogMasterForm;
  let bytes = await readFile(MASTER_FILE).catch(() => null);
  if (!bytes && process.env.BLOB_READ_WRITE_TOKEN) {
    const result = await get(MASTER_BLOB_PATH, { access: "private" }).catch(() => null);
    if (result?.statusCode === 200) bytes = Buffer.from(await new Response(result.stream).arrayBuffer());
  }
  if (!bytes) throw new Error("The admission form master copy (master_copy.pdf) is missing.");
  globalThis.__gyanjogMasterForm = bytes;
  return bytes;
}

// The master's old typed texts that the student's details replace, found by their exact place
// in the page's text layer. If the master is ever replaced and one is not found, the form is
// not produced (instead of printing over old text).
const OLD_TEXTS = [
  { page: 0, marker: "509.89099 615.59802 Tm", what: "year 26" },
  { page: 0, marker: "177.653 234.088 Tm", what: "APAAR ID -" },
  { page: 0, marker: "461.52499 215.834 Tm", what: "GYAN/WB/" },
  { page: 0, marker: "458.92099 152.586 Tm", what: "6 MONTHS" },
  { page: 1, marker: "269.548 559.66302 Tm", what: "5,499.00 (admission fee)" },
  { page: 1, marker: "270.66501 456.23199 Tm", what: "5,499.00 (total)" },
  { page: 1, marker: "/Im2 Do", what: "UPI tick" },
];

function removeOldTexts(pdf) {
  for (const { page, marker, what } of OLD_TEXTS) {
    const contents = pdf.getPages()[page].node.Contents();
    if (!(contents instanceof PDFArray)) throw new Error("Unexpected master copy layout");
    let found = 0;
    for (let i = 0; i < contents.size(); i += 1) {
      const stream = pdf.context.lookup(contents.get(i));
      if (!(stream instanceof PDFRawStream)) continue;
      const text = Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1");
      if (!text.includes(marker)) continue;
      // Each of these small streams starts with "Q" (closing the page's opening "q"); keep only that.
      const replacement = text.trimStart().startsWith("Q") ? "Q\n" : "";
      contents.set(i, pdf.context.register(pdf.context.flateStream(replacement)));
      found += 1;
    }
    if (found !== 1) throw new Error(`Master copy: old text "${what}" not found exactly once`);
  }
}

// Everything the form needs for one student, or null if the student has no admission-form details.
export async function getFormData(memberId) {
  const [row] = await query(
    `SELECT m.id, m.member_id, m.name, m.phone, m.email, m.course, m.gender, m.address, m.qualification, m.path,
       m.status, m.c_fees, m.type, m.installment_plan, m.course_duration, m.payment_mode, m.fee_admission,
       m.fee_assessment, m.fee_not_set,
       NULLIF(DATE_FORMAT(m.dob, '%Y-%m-%d'), '0000-00-00') AS dob,
       NULLIF(DATE_FORMAT(m.doa, '%Y-%m-%d'), '0000-00-00') AS doa,
       d.guardian_name, d.id_proof_type, d.id_proof_encrypted, d.id_proof_last4, d.city_district, d.pin_code,
       d.apaar_id, d.sidh_candidate_id, d.signature_path, DATE_FORMAT(d.updated_at, '%Y-%m-%dT%H:%i:%s') AS updated_at
     FROM member m JOIN member_admission_detail d ON d.member_id = m.id WHERE m.id = ?`,
    [memberId],
  );
  if (!row) return null;
  // Students admitted before fees were saved with them: duration from the course table (a student
  // who kept the old name of a renamed course keeps its old duration).
  const course = row.course_duration || oldCourseDuration(row.course)
    ? null : await getCourseByName(currentCourseName(row.course));
  return {
    ...row,
    duration: row.course_duration || oldCourseDuration(row.course) || course?.duration || "",
    plan: parsePlan(row.installment_plan),
    total: Number(row.c_fees) || 0,
    feeNotSet: row.fee_not_set === 1 || !(Number(row.c_fees) > 0),
  };
}

// ---------------------------------------------------------------- drawing helpers
const PAGE_HEIGHT = 841.89;
const INK = rgb(0.06, 0.07, 0.12);
// Same grey and thickness as the master's own table lines (measured from the page picture).
const TABLE_LINE = { color: rgb(0.42, 0.42, 0.42), thickness: 0.95 };
const latin1 = (value) => String(value ?? "").replace(/[^\x20-\x7e\xa0-\xff]/g, "?").replace(/\s+/g, " ").trim();
const caps = (value) => latin1(value).toUpperCase();
// Width as drawText draws it (pdf-lib's widthOfTextAtSize subtracts kerning, drawText does not).
const measure = (font, text, size) => [...text].reduce((sum, ch) => sum + font.widthOfTextAtSize(ch, size), 0);

// Splits text into lines no wider than maxWidth; a word wider than the line is split.
function wrap(text, font, size, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ").filter(Boolean)) {
    let piece = word;
    while (measure(font, piece, size) > maxWidth) {
      let cut = piece.length - 1;
      while (cut > 1 && measure(font, piece.slice(0, cut), size) > maxWidth) cut -= 1;
      if (line) lines.push(line);
      lines.push(piece.slice(0, cut));
      line = "";
      piece = piece.slice(cut);
    }
    const next = line ? `${line} ${piece}` : piece;
    if (line && measure(font, next, size) > maxWidth) {
      lines.push(line);
      line = piece;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

// The largest size (max..min) at which the text fits the width and height; at the smallest
// size anything that still does not fit is cut off with "...", so text never leaves its box.
function fit(text, font, maxWidth, maxHeight, { max = 10, min = 5, maxLines = 4, leading = 1.2 } = {}) {
  for (let size = max; size >= min; size -= 0.25) {
    const lines = wrap(text, font, size, maxWidth);
    if (lines.length <= maxLines && lines.length * size * leading <= maxHeight) return { size, lines };
  }
  const room = Math.max(1, Math.min(maxLines, Math.floor(maxHeight / (min * leading))));
  const lines = wrap(text, font, min, maxWidth);
  if (lines.length > room) {
    lines.length = room;
    let last = lines[room - 1];
    while (last && measure(font, `${last}...`, min) > maxWidth) last = last.slice(0, -1);
    lines[room - 1] = `${last}...`;
  }
  return { size: min, lines };
}

// Writes text inside a table cell given by its lines [left, top, right, bottom] (top-left points).
function cell(page, font, text, [left, top, right, bottom], { padX = 5, padY = 3, align = "left", ...options } = {}) {
  if (!text) return;
  const width = right - left - padX * 2;
  const { size, lines } = fit(text, font, width, bottom - top - padY * 2, options);
  const leading = size * (options.leading ?? 1.2);
  // Centre the block of lines vertically; the baseline sits about 0.75 of the size below the line top.
  let y = top + (bottom - top - lines.length * leading) / 2 + size * 0.85;
  for (const line of lines) {
    const w = measure(font, line, size);
    const x = align === "center" ? left + (right - left - w) / 2 : left + padX;
    page.drawText(line, { x, y: PAGE_HEIGHT - y, size, font, color: INK });
    y += leading;
  }
}

// Writes one line of text on a printed blank ____ (baseline just above the line), shrinking it to fit.
function onLine(page, font, text, left, right, lineTop, { max = 10.5, min = 5, align = "left" } = {}) {
  if (!text) return;
  let size = max;
  while (size > min && measure(font, text, size) > right - left) size -= 0.25;
  const { lines } = fit(text, font, right - left, size * 1.3, { max: size, min: size, maxLines: 1 });
  const w = measure(font, lines[0], size);
  const x = align === "center" ? left + (right - left - w) / 2 : left;
  page.drawText(lines[0], { x, y: PAGE_HEIGHT - (lineTop - 1.6), size, font, color: INK });
}

// A tick inside a printed check box [left, top, right, bottom].
function tick(page, [left, top, right, bottom]) {
  const p = (x, y) => ({ x, y: PAGE_HEIGHT - y });
  const h = bottom - top;
  page.drawLine({ start: p(left + 1.2, top + h * 0.52), end: p(left + (right - left) * 0.42, bottom - 1), thickness: 1.2, color: INK });
  page.drawLine({ start: p(left + (right - left) * 0.42, bottom - 1), end: p(right - 0.9, top + 1), thickness: 1.2, color: INK });
}

const amountText = (n) => (n === null || n === undefined ? "" : Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const MONTH_NAMES = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

async function photoBytes(stored) {
  const opened = stored ? await openStoredFile(stored).catch(() => null) : null;
  if (!opened) return null;
  return Buffer.from(await new Response(opened.body).arrayBuffer());
}

// ---------------------------------------------------------------- the form
// Returns the filled PDF (Uint8Array). The same student data always gives exactly the same
// bytes (fixed dates in the file), so the preview and every download are the same file.
export async function buildFormPdf(data) {
  const pdf = await PDFDocument.load(await loadMaster(), { updateMetadata: false });
  removeOldTexts(pdf);
  const fixedDate = new Date(`${data.updated_at || "2026-01-01T00:00:00"}+05:30`);
  pdf.setTitle(`Student Enrollment & Training Agreement - ${data.member_id}`);
  pdf.setAuthor("Gyanjog Institute of Psychology and Spiritual Development");
  pdf.setCreator("Gyanjog Institute of Psychology and Spiritual Development");
  pdf.setProducer("Gyanjog website");
  pdf.setCreationDate(fixedDate);
  pdf.setModificationDate(fixedDate);

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const [p1, p2, p3, p4] = pdf.getPages();
  const embedImage = (bytes) => (!bytes ? null : bytes[0] === 0x89 ? pdf.embedPng(bytes) : bytes[0] === 0xff ? pdf.embedJpg(bytes) : null);

  // Page 1: agreement date (date of submission / admission, India time)
  if (data.doa) {
    const [year, month, day] = data.doa.split("-");
    onLine(p1, bold, String(Number(day)), 262.1, 305.8, 227.0, { align: "center" });
    onLine(p1, bold, MONTH_NAMES[Number(month) - 1], 376.4, 475.3, 227.0, { align: "center" });
    onLine(p1, bold, year.slice(2), 504.5, 526.6, 227.0, { align: "center" });
  }

  // Page 1: particulars (block letters, except the email)
  cell(p1, bold, caps(data.name), [176.2, 317.3, 448.4, 360.0], { maxLines: 3 });
  cell(p1, bold, caps(data.guardian_name), [176.2, 360.0, 448.4, 402.7], { maxLines: 3 });
  cell(p1, bold, data.dob ? data.dob.split("-").reverse().join("/") : "", [176.2, 402.7, 317.3, 445.4]);
  const genderBox = { Male: [369.6, 412.8, 376.8, 420.0], Female: [396.1, 412.8, 403.7, 420.0], Other: [419.6, 412.8, 426.8, 420.0] }[data.gender];
  if (genderBox) tick(p1, genderBox);
  const idNumber = decryptIdProof(data.id_proof_encrypted);
  cell(p1, bold, caps(`${data.id_proof_type}${idNumber ? ` - ${idNumber}` : ""}`), [176.2, 445.4, 448.4, 488.2]);
  cell(p1, regular, caps(data.address), [176.2, 488.2, 549.2, 530.9], { maxLines: 4, max: 10 });
  cell(p1, bold, caps(`${data.city_district} - ${data.pin_code}`), [176.2, 530.9, 317.3, 573.6], { maxLines: 3 });
  cell(p1, bold, data.phone, [448.4, 530.9, 549.2, 573.6]);
  cell(p1, regular, latin1(data.email), [176.2, 573.6, 317.3, 600.5], { maxLines: 2, max: 9.5 });
  cell(p1, bold, caps(data.qualification), [448.4, 573.6, 549.2, 600.5], { maxLines: 2, max: 9.5 });

  // SIDH Candidate ID answer cell: two equal rows, divided only inside this cell.
  const rowLine = (600.5 + 643.2) / 2;
  p1.drawLine({ start: { x: 176.5, y: PAGE_HEIGHT - rowLine }, end: { x: 317.6, y: PAGE_HEIGHT - rowLine }, ...TABLE_LINE });
  // Both rows use the same text size (the one that fits the longer row).
  const rowTexts = [`APAAR ID - ${caps(data.apaar_id)}`, `SIDH Candidate ID - ${caps(data.sidh_candidate_id)}`];
  const rowSize = Math.min(...rowTexts.map((t) => fit(t, bold, 317.3 - 176.2 - 10, rowLine - 600.5 - 3, { max: 8.5, min: 5, maxLines: 1 }).size));
  cell(p1, bold, rowTexts[0], [176.2, 600.5, 317.3, rowLine], { maxLines: 1, max: rowSize, min: Math.min(5, rowSize), padY: 1.5 });
  cell(p1, bold, rowTexts[1], [176.2, rowLine, 317.3, 643.2], { maxLines: 1, max: rowSize, min: Math.min(5, rowSize), padY: 1.5 });

  cell(p1, bold, caps(data.member_id), [448.4, 600.5, 549.2, 643.2], { maxLines: 1, max: 10, min: 5.5, padX: 4 });
  cell(p1, bold, caps(data.course), [176.2, 643.2, 549.2, 670.6], { maxLines: 2 });
  // QP Code & NSQF Level: left blank on purpose.
  cell(p1, bold, caps(data.duration), [448.4, 670.6, 549.2, 697.5], { maxLines: 1 });

  // Passport photo inside its box, scaled without stretching. The box is cleared first (inside
  // its lines), so the "Affix Recent Passport Size Photograph" note does not show around it.
  const image = await embedImage(await photoBytes(data.path));
  if (image) {
    const box = { left: 448.4, top: 317.3, right: 549.2, bottom: 488.2 };
    p1.drawRectangle({ x: box.left + 1.4, y: PAGE_HEIGHT - box.bottom + 1.4, width: box.right - box.left - 2.8, height: box.bottom - box.top - 2.8, color: rgb(1, 1, 1) });
    const scale = Math.min((box.right - box.left - 10) / image.width, (box.bottom - box.top - 10) / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    p1.drawImage(image, { x: box.left + (box.right - box.left - w) / 2, y: PAGE_HEIGHT - box.top - (box.bottom - box.top + h) / 2, width: w, height: h });
  }

  // Page 2: fee table (from the fee saved with the student; blank rows when not set)
  const rows = feeTableRows({ total: data.total, admissionFee: data.fee_admission, assessmentFee: data.fee_assessment, feeNotSet: data.feeNotSet });
  onLine(p2, regular, amountText(rows.admission), 250.1, 334.1, 282.7, { align: "center", max: 9.5 });
  onLine(p2, regular, amountText(rows.tuition), 250.1, 334.1, 309.6, { align: "center", max: 9.5 });
  onLine(p2, regular, amountText(rows.assessment), 250.1, 334.1, 344.1, { align: "center", max: 9.5 });
  onLine(p2, bold, amountText(rows.total), 251.1, 334.6, 386.9, { align: "center", max: 9.5 });
  if (!data.feeNotSet) onLine(p2, regular, planLabel(data.type === "installment" ? data.plan : null), 465.2, 538.6, 309.6, { align: "center", max: 9 });
  const modeBox = { UPI: [387.9, 370.5, 394.6, 377.7], NEFT: [422.9, 370.5, 430.1, 377.7], Cheque: [468.1, 370.5, 475.3, 377.7], Bank: [519.9, 370.5, 527.1, 377.7] }[data.payment_mode];
  if (modeBox) tick(p2, modeBox);
  // The master has no Cash box: for Cash, a ticked box and "Cash" are written after "Bank" on the
  // second line, in the same size, spacing and bold serif letters as the printed modes.
  if (data.payment_mode === "Cash") {
    const box = [385.2, 386.6, 392.4, 393.8];
    p2.drawRectangle({ x: box[0], y: PAGE_HEIGHT - box[3], width: box[2] - box[0], height: box[3] - box[1], borderColor: INK, borderWidth: 0.5 });
    tick(p2, box);
    p2.drawText("Cash", { x: box[2] + 4, y: PAGE_HEIGHT - 393.9, size: 10.3, font: await pdf.embedFont(StandardFonts.TimesRomanBold), color: INK });
  }

  // Page 3: declaration
  onLine(p3, bold, caps(data.name), 74, 413.8, 700.8);
  onLine(p3, bold, caps(data.guardian_name), 58, 354.3, 719.5);

  // Page 4: the student's uploaded signature beside "Student Signature", inside x 400-540,
  // y 130-172 (points from the top left): scaled without stretching, standing on the signature
  // line, starting just right of the label. The signature is stored with see-through paper, so it
  // covers no text or line. Parent / Guardian signature and the dates stay blank.
  const signature = await embedImage(await photoBytes(data.signature_path));
  if (signature) {
    const box = { left: 401, top: 131, right: 539, bottom: 170.5 };
    const scale = Math.min((box.right - box.left) / signature.width, (box.bottom - box.top) / signature.height);
    const w = signature.width * scale;
    const h = signature.height * scale;
    p4.drawImage(signature, { x: box.left, y: PAGE_HEIGHT - box.bottom, width: w, height: h });
  }

  // Page 4: student name on its line.
  const name = caps(data.name);
  if (measure(bold, name, 7) <= 482 - 306) onLine(p4, bold, name, 306, 482, 210.2);
  else cell(p4, bold, name, [303, 196, 548, 209.5], { maxLines: 2, max: 7, min: 5, padX: 3, padY: 0.5 });

  return pdf.save();
}

export const formFileName = (data) => `Admission_Form_${String(data.member_id || data.id).replace(/[^\w-]+/g, "_")}.pdf`;

// The HTTP response for a form download (inline for the preview, attachment for Print Out).
export function formResponse(bytes, data, { download = false } = {}) {
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${formFileName(data)}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { get } from "@vercel/blob";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { amountInWords, INSTALLMENT_WORDS, slashDate } from "@/lib/portal/numbers";
import { LOGO_PNG_BASE64 } from "@/lib/portal/receipt-logo";

// Money receipt as on Gyanjog's printed receipts: A4 landscape, logo top left, institute
// details top right, letter number and date, then the receipt text, and the chairman's
// signature above "Authorized signature". Built in memory with pdf-lib (no fonts or browser
// needed), so it works the same locally and on Vercel.

const INSTITUTE = "Gyanjog Institute of Psychology & Spiritual Development";
// The header as the institute supplied it (the en dashes are in the PDF fonts' character set).
const HEADER_NAME = "Gyanjog Institute of Psychology and Spiritual Development";
const HEADER_LINES = [
  "Established Under the Act 1882, Govt. of West Bengal",
  "Khadinan, Gorai Math, (Near Urmila Apartment), Bagnan",
  "Dist \u2013 Howrah, West Bengal, PIN \u2013 711303",
  "Contact No. \u2013 9647562087",
];
const NSDC = "National Skill Development Corporation, Govt. of India.";
const INK = rgb(0.067, 0.067, 0.067);

// The chairman's signature: the original scan from the institute's signature PDF, with the paper
// made transparent (db/scripts/receipt-signature.mjs). It is a real signature and the repo is
// public, so it is not in git: it is read from private/receipt/ in the project (included in the
// deployment by outputFileTracingIncludes in next.config.js when the file is there at build
// time), or from private Vercel Blob storage at the same path.
const SIGNATURE_FILE = path.join(process.cwd(), "private", "receipt", "chairman_signature.png");
export const SIGNATURE_BLOB_PATH = "private/receipt/chairman_signature.png";

async function chairmanSignature() {
  if (globalThis.__gyanjogReceiptSignature) return globalThis.__gyanjogReceiptSignature;
  let bytes = await readFile(SIGNATURE_FILE).catch(() => null);
  if (!bytes && process.env.BLOB_READ_WRITE_TOKEN) {
    const result = await get(SIGNATURE_BLOB_PATH, { access: "private" }).catch(() => null);
    if (result?.statusCode === 200) bytes = Buffer.from(await new Response(result.stream).arrayBuffer());
  }
  if (!bytes) return null; // not cached: found once it is uploaded, without a new deployment
  globalThis.__gyanjogReceiptSignature = bytes;
  return bytes;
}

// The standard PDF fonts only cover Latin-1.
const latin1 = (value) => String(value ?? "").replace(/[^\x20-\x7e\xa0-\xff]/g, "?").replace(/\s+/g, " ").trim();

// receipt: { kind: 'admission' | 'installment', installmentNo, letterNo, receiptDate, amount,
//            paymentDate, paymentMethod, due }   student: { name, course, branch, doa }
export async function moneyReceiptPdf(receipt, student) {
  const signature = await chairmanSignature();
  if (!signature) console.error("Money receipt: the chairman's signature file is missing (private/receipt/chairman_signature.png).");
  // Normal spacing first. A very long name or course text can leave too little room for the
  // signature: then the same receipt is laid out again with tighter spacing between the lines.
  let built;
  for (const spacing of [1, 0.8, 0.6]) {
    built = await buildReceipt(receipt, student, spacing);
    if (!signature || built.room >= SIGNATURE_NORMAL) break;
  }
  const { pdf, page, left, room } = built;
  if (signature) {
    // Directly above "Authorized signature": at most 90 pt high, never stretched (same
    // proportions as the scan), smaller only when the receipt text leaves less room.
    const height = Math.min(SIGNATURE_MAX, room);
    if (height >= SIGNATURE_MIN) {
      const image = await pdf.embedPng(signature);
      page.drawImage(image, { x: left, y: SIGNATURE_BOTTOM, width: (image.width / image.height) * height, height });
    } else {
      console.error("Money receipt: no room for the chairman's signature", receipt.letterNo);
    }
  }
  return pdf.save();
}

// "Authorized signature" stands at LABEL_Y; the signature sits just above its capitals.
const LABEL_Y = 52;
const SIGNATURE_BOTTOM = LABEL_Y + 17;
const SIGNATURE_MAX = 90;
const SIGNATURE_NORMAL = 70; // less room than this: tighter spacing is tried
const SIGNATURE_MIN = 40;

// Draws everything except the signature. spacing scales the gaps between the blocks (1 = as on
// the printed receipts). Returns the document, the page and the height left for the signature.
async function buildReceipt(receipt, student, spacing) {
  const gap = (value) => value * spacing;
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Money Receipt ${receipt.letterNo}`);
  pdf.setAuthor(INSTITUTE);
  pdf.setCreator(INSTITUTE);
  const page = pdf.addPage([841.89, 595.28]); // A4 landscape
  const { width, height } = page.getSize();
  const fonts = {
    sans: await pdf.embedFont(StandardFonts.Helvetica),
    sansBold: await pdf.embedFont(StandardFonts.HelveticaBold),
    serif: await pdf.embedFont(StandardFonts.TimesRoman),
    serifBold: await pdf.embedFont(StandardFonts.TimesRomanBold),
    serifBoldItalic: await pdf.embedFont(StandardFonts.TimesRomanBoldItalic),
  };
  const left = 56;
  const right = width - 56;
  const text = (value, x, y, font, size) => page.drawText(latin1(value), { x, y, font, size, color: INK });

  // Header: logo on the left, institute details on the right.
  const logo = await pdf.embedPng(Buffer.from(LOGO_PNG_BASE64, "base64"));
  const logoWidth = 118;
  const logoHeight = (logo.height / logo.width) * logoWidth;
  page.drawImage(logo, { x: left, y: height - 40 - logoHeight, width: logoWidth, height: logoHeight });

  // Fixed texts, drawn as written (not through latin1(), which would turn the dashes into "?").
  const nameSize = 13;
  const lineSize = 9.5;
  const blockWidth = Math.max(
    measure(fonts.sansBold, HEADER_NAME, nameSize),
    ...HEADER_LINES.map((line) => measure(fonts.sans, line, lineSize)),
  );
  const blockX = right - blockWidth;
  let y = height - 58;
  page.drawText(HEADER_NAME, { x: blockX, y, font: fonts.sansBold, size: nameSize, color: INK });
  y -= 2; // a little more room under the name
  for (const line of HEADER_LINES) {
    y -= 15.5;
    page.drawText(line, { x: blockX, y, font: fonts.sans, size: lineSize, color: INK });
  }

  // Letter number (shrunk if a long branch name makes it too wide) and date
  y = height - 40 - logoHeight - 34;
  const dateLabel = `DATE: - ${slashDate(receipt.receiptDate)}`;
  const dateWidth = measure(fonts.serifBold, dateLabel, 12.5);
  text(dateLabel, right - dateWidth, y, fonts.serifBold, 12.5);
  const letter = `LETTER NO: - ${receipt.letterNo}`;
  text(letter, left, y, fonts.serifBold, fitSize(letter, fonts.serifBold, 12.5, right - left - dateWidth - 24));

  // Title
  y -= Math.max(40, gap(46));
  const title = "MONEY RECEIPT";
  text(title, (width - measure(fonts.serifBold, title, 30)) / 2, y, fonts.serifBold, 30);

  // "Dear, NAME" (long names wrap)
  y -= Math.max(32, gap(40));
  const dear = paragraph([{ text: `Dear, ${latin1(student.name).toUpperCase()}`, font: fonts.serifBold }], right - left, 16);
  y = drawParagraph(page, dear, left, y, 16, 21, false) - gap(12);

  // Receipt text; the size goes down a little if a very long course name needs more lines.
  const words = `(${amountInWords(receipt.amount)} only)`;
  const course = latin1(student.course).toUpperCase();
  const amount = `Rs. ${receipt.amount}/-`;
  const body = receipt.kind === "admission"
    ? [
        { text: `We have received ${amount} ${words} against the admission of`, font: fonts.serif },
        { text: course, font: fonts.serifBold },
        { text: "Course which is approved from", font: fonts.serif },
        { text: NSDC, font: fonts.serifBoldItalic },
      ]
    : [
        { text: `We have received ${amount} ${words} towards the ${INSTALLMENT_WORDS[receipt.installmentNo - 1]} Installment of the course fee for admission of`, font: fonts.serif },
        { text: course, font: fonts.serifBold },
        { text: "Course which is approved from", font: fonts.serif },
        { text: `${NSDC} (Due Amount Rs. ${Math.max(0, receipt.due)} Only).`, font: fonts.serifBoldItalic },
      ];
  let size = 13.5;
  let lines = paragraph(body, right - left, size);
  while (lines.length > 4 && size > 10.5) {
    size -= 0.5;
    lines = paragraph(body, right - left, size);
  }
  y = drawParagraph(page, lines, left, y, size, size * (spacing < 1 ? 1.4 : 1.55), true) - gap(16);

  const plain = (value, after = 26) => {
    text(value, left, y, fonts.serif, 13);
    y -= Math.max(18, gap(after));
  };
  plain(`BRANCH NAME: - ${latin1(student.branch).toUpperCase() || "HEAD OFFICE"}`);
  plain(`Payment Method: ${receipt.paymentMethod || ""}        Date of Payment: ${slashDate(receipt.paymentDate)}`);
  if (receipt.kind === "installment") plain(`DOA- ${slashDate(student.doa)}`);
  y -= gap(4);
  plain("We hereby acknowledge receipt of the above-mentioned amount", 24);
  text(INSTITUTE, left, y, fonts.serifBold, 13);

  text("Authorized signature", left, LABEL_Y, fonts.serif, 13);
  // Room for the signature: from above the label up to below the institute name's descenders.
  return { pdf, page, left, room: y - 10 - SIGNATURE_BOTTOM };
}

function fitSize(value, font, size, maxWidth) {
  let current = size;
  while (measure(font, latin1(value), current) > maxWidth && current > 8) current -= 0.5;
  return current;
}

// Width of text as drawText draws it. pdf-lib's widthOfTextAtSize subtracts kerning, which
// drawText does not apply, so words in capitals (AY, TA, ...) would print wider than measured.
const measure = (font, value, size) => [...value].reduce((sum, ch) => sum + font.widthOfTextAtSize(ch, size), 0);

// Splits styled segments into lines: [{ words: [{ word, font, width, scale? }], maxWidth }].
function paragraph(segments, maxWidth, size) {
  const space = (font) => measure(font, " ", size);
  const lines = [];
  let line = [];
  let lineWidth = 0;
  for (const { text: value, font } of segments) {
    for (const word of latin1(value).split(" ").filter(Boolean)) {
      const natural = measure(font, word, size);
      // A single word wider than the line (e.g. a long name without spaces) is shrunk to fit.
      const item = natural > maxWidth ? { word, font, width: maxWidth, scale: maxWidth / natural } : { word, font, width: natural };
      if (line.length && lineWidth + space(font) + item.width > maxWidth) {
        lines.push(line);
        line = [];
        lineWidth = 0;
      }
      lineWidth += (line.length ? space(font) : 0) + item.width;
      line.push(item);
    }
  }
  if (line.length) lines.push(line);
  return lines.map((words) => ({ words, maxWidth }));
}

// Draws the lines; justified lines stretch to the full width (except the last line).
// Returns the y position one line below the last line drawn.
function drawParagraph(page, lines, x, y, size, leading, justify) {
  lines.forEach(({ words, maxWidth }, index) => {
    const space = (font) => measure(font, " ", size);
    const spaces = words.slice(1).reduce((sum, w) => sum + space(w.font), 0);
    const used = words.reduce((sum, w) => sum + w.width, 0) + spaces;
    const stretch = justify && index < lines.length - 1 && words.length > 1 ? (maxWidth - used) / (words.length - 1) : 0;
    let cursor = x;
    words.forEach((w, i) => {
      if (i) cursor += space(w.font) + stretch;
      page.drawText(w.word, { x: cursor, y, font: w.font, size: size * (w.scale ?? 1), color: INK });
      cursor += w.width;
    });
    y -= leading;
  });
  return y;
}

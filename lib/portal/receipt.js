import "server-only";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { amountInWords, INSTALLMENT_WORDS, slashDate } from "@/lib/portal/numbers";
import { LOGO_PNG_BASE64 } from "@/lib/portal/receipt-logo";

// Money receipt as on Gyanjog's printed receipts: A4 landscape, logo top left, institute
// details top right, letter number and date, then the receipt text. Built in memory with
// pdf-lib (no files, fonts or browser needed), so it works the same locally and on Vercel.

const INSTITUTE = "Gyanjog Institute of Psychology & Spiritual Development";
const HEADER_LINES = [
  "Established Under Act 1882 Govt. of West Bengal, Recognized by NITI Aayog",
  "Vill-Dakshin Khalna, PO-Khalna, PS-Joypur, Dist-Howrah, Pin-711413",
  "Contact no.- 96475 62087",
];
const NSDC = "National Skill Development Corporation, Govt. of India.";
const INK = rgb(0.067, 0.067, 0.067);

// The standard PDF fonts only cover Latin-1.
const latin1 = (value) => String(value ?? "").replace(/[^\x20-\x7e\xa0-\xff]/g, "?").replace(/\s+/g, " ").trim();

// receipt: { kind: 'admission' | 'installment', installmentNo, letterNo, receiptDate, amount,
//            paymentDate, paymentMethod, due }   student: { name, course, branch, doa }
export async function moneyReceiptPdf(receipt, student) {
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

  const nameSize = 13;
  const lineSize = 9.5;
  const blockWidth = Math.max(
    measure(fonts.sansBold, INSTITUTE, nameSize),
    ...HEADER_LINES.map((line) => measure(fonts.sans, line, lineSize)),
  );
  const blockX = right - blockWidth;
  let y = height - 58;
  text(INSTITUTE, blockX, y, fonts.sansBold, nameSize);
  for (const line of HEADER_LINES) {
    y -= 17;
    text(line, blockX, y, fonts.sans, lineSize);
  }

  // Letter number (shrunk if a long branch name makes it too wide) and date
  y = height - 40 - logoHeight - 34;
  const dateLabel = `DATE: - ${slashDate(receipt.receiptDate)}`;
  const dateWidth = measure(fonts.serifBold, dateLabel, 12.5);
  text(dateLabel, right - dateWidth, y, fonts.serifBold, 12.5);
  const letter = `LETTER NO: - ${receipt.letterNo}`;
  text(letter, left, y, fonts.serifBold, fitSize(letter, fonts.serifBold, 12.5, right - left - dateWidth - 24));

  // Title
  y -= 46;
  const title = "MONEY RECEIPT";
  text(title, (width - measure(fonts.serifBold, title, 30)) / 2, y, fonts.serifBold, 30);

  // "Dear, NAME" (long names wrap)
  y -= 40;
  const dear = paragraph([{ text: `Dear, ${latin1(student.name).toUpperCase()}`, font: fonts.serifBold }], right - left, 16);
  y = drawParagraph(page, dear, left, y, 16, 21, false) - 12;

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
  y = drawParagraph(page, lines, left, y, size, size * 1.55, true) - 16;

  const plain = (value, gap = 26) => {
    text(value, left, y, fonts.serif, 13);
    y -= gap;
  };
  plain(`BRANCH NAME: - ${latin1(student.branch).toUpperCase() || "HEAD OFFICE"}`);
  plain(`Payment Method: ${receipt.paymentMethod || ""}        Date of Payment: ${slashDate(receipt.paymentDate)}`);
  if (receipt.kind === "installment") plain(`DOA- ${slashDate(student.doa)}`);
  y -= 4;
  plain("We hereby acknowledge receipt of the above-mentioned amount", 24);
  text(INSTITUTE, left, y, fonts.serifBold, 13);

  // The space above is left blank for the signature.
  text("Authorized signature", left, 52, fonts.serif, 13);

  return pdf.save();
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

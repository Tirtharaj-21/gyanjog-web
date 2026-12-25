// Numbering rules for receipts and registration numbers. Plain functions with no imports,
// so they can be tested on their own. Dates are "YYYY-MM-DD" strings that are
// already in Indian time (Asia/Kolkata).

export const INSTALLMENT_WORDS = ["First", "Second", "Third"];

const SHORT_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER",
  "OCTOBER", "NOVEMBER", "DECEMBER"];

// ---------------------------------------------------------------- amount in words (Indian)
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven",
  "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowHundred(n) {
  if (n < 20) return ONES[n];
  return [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(" ");
}

function belowThousand(n) {
  const hundreds = Math.floor(n / 100);
  return [hundreds ? `${ONES[hundreds]} Hundred` : "", belowHundred(n % 100)].filter(Boolean).join(" ");
}

// 999 -> "Nine Hundred Ninety Nine", 125000 -> "One Lakh Twenty Five Thousand".
export function amountInWords(value) {
  const n = Math.round(Number(value));
  if (!Number.isSafeInteger(n) || n < 0) throw new Error("Invalid amount");
  if (n === 0) return "Zero";
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  return [
    crore ? `${crore >= 100 ? amountInWords(crore) : belowHundred(crore)} Crore` : "",
    lakh ? `${belowHundred(lakh)} Lakh` : "",
    thousand ? `${belowHundred(thousand)} Thousand` : "",
    belowThousand(rest),
  ].filter(Boolean).join(" ");
}

// ---------------------------------------------------------------- dates
function parts(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  if (!match) throw new Error(`Invalid date: ${iso}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

export const slashDate = (iso) => (iso ? String(iso).split("-").reverse().join("/") : "");

export const todayInIndia = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

// The Indian financial year runs from 1 April to 31 March: 2026-12-23 -> "2026-27".
export function financialYear(iso) {
  const { year, month } = parts(iso);
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

// GYAN/SHYAMBAZAR/2026-27/DECEMBER/1271. A student without a branch counts as Head Office.
export function letterNumber({ branch, date, number }) {
  const name = String(branch ?? "").trim().replace(/\s+/g, " ").toUpperCase() || "HEAD OFFICE";
  return `GYAN/${name}/${financialYear(date)}/${MONTHS[parts(date).month - 1]}/${number}`;
}

// ---------------------------------------------------------------- registration numbers
// Students enrolled from this date get GYAN/{MON}/{YEAR}/{n}; earlier ones keep the old format.
export const REGISTRATION_START = "2027-01-01";

export const usesNewRegistration = (enrolmentDate) => String(enrolmentDate) >= REGISTRATION_START;

// GYAN/JAN/2027/111555 (month and year of the enrollment date).
export function registrationNumber(enrolmentDate, number) {
  const { year, month } = parts(enrolmentDate);
  if (!Number.isSafeInteger(number) || number < 1) throw new Error("Invalid registration number");
  return `GYAN/${SHORT_MONTHS[month - 1]}/${year}/${number}`;
}

// Takes the next number of a portal_counter row inside the caller's transaction. The row
// stays locked until that transaction ends, so two requests can never get the same number,
// and if the transaction fails the number is handed out again (it was never used).
export async function takeNumber(run, name) {
  const [row] = await run("SELECT next_value FROM portal_counter WHERE name = ? FOR UPDATE", [name]);
  if (!row) throw new Error(`The ${name} counter is missing. Run db/migrations/2026-12-25_receipts_registration.sql.`);
  await run("UPDATE portal_counter SET next_value = next_value + 1 WHERE name = ?", [name]);
  return Number(row.next_value);
}

// Registration numbers from 1 Jan 2027: GYAN/{MON}/{YEAR}/{n}, one sequence for every course and
// branch (starting at 111555), from the portal_counter row locked by the caller's transaction.
// A number that is somehow already on a student (in any month) is skipped, never given twice.
export async function nextRegistrationNumber(run, enrolmentDate) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const number = await takeNumber(run, "registration_number");
    const [taken] = await run("SELECT id FROM member WHERE member_id LIKE ? LIMIT 1", [`GYAN/___/____/${number}`]);
    if (!taken) return registrationNumber(enrolmentDate, number);
  }
  throw new Error("Could not find a free registration number");
}

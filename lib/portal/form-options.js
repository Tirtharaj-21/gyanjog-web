// Choices on the admission and payment forms. Shared by the forms (browser) and the
// Server Actions, which accept only these values.

// How a payment was received (receipts). The admission form's payment mode uses the first four,
// which are the boxes on the printed admission form (lib/portal/fee-plan.js PAYMENT_MODES).
export const PAYMENT_METHODS = ["UPI", "NEFT", "Cheque", "Bank", "Online Transfer", "Cash"];

// Stored in member.gender (a column the old site already has).
export const GENDERS = ["Male", "Female", "Other"];

// pattern: the number after spaces and dashes are removed and letters are made capital.
export const ID_PROOF_TYPES = [
  { value: "Aadhaar", pattern: /^[2-9]\d{11}$/, hint: "12 digits" },
  { value: "Voter ID", pattern: /^[A-Z]{3}\d{7}$/, hint: "3 letters and 7 digits, e.g. ABC1234567" },
  { value: "PAN", pattern: /^[A-Z]{5}\d{4}[A-Z]$/, hint: "10 characters, e.g. ABCDE1234F" },
];

export const normalizeIdNumber = (value) => String(value ?? "").replace(/[\s-]+/g, "").toUpperCase();

-- Undoes 2026-12-25_receipts_registration.sql. Only for use straight after a failed deployment:
-- it removes saved receipt numbers, payment methods, the counters and the extra admission-form
-- fields. Student and payment records themselves are not touched.
DROP TABLE IF EXISTS member_admission_detail;
DROP TABLE IF EXISTS money_receipt;
DROP TABLE IF EXISTS portal_counter;
ALTER TABLE pay DROP COLUMN payment_method;

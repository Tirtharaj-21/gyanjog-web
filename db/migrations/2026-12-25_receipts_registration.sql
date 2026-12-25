-- Money receipts, payment method, registration numbers and the extra admission-form fields.
-- Safe on MariaDB 10.11 (StackCP) and MySQL 8+. It only ADDS one column and three tables;
-- no existing table, column, value or record is changed, renamed or deleted.
-- Take a phpMyAdmin export (backup) before running it on production. Run it once.

-- 1. How each payment was made (Online Transfer, Cash, UPI or Cheque). Old payments stay NULL.
ALTER TABLE pay
  ADD COLUMN payment_method VARCHAR(20) NULL DEFAULT NULL;

-- 2. Numbers that must never repeat. next_value is the number the NEXT record will get.
--    money_receipt: receipt (letter) numbers, starting at 1271.
--    registration_number: student registration numbers GYAN/{MON}/{YEAR}/{n} from 1 Jan 2027.
--    To start from a different number, change next_value BEFORE the first one is issued.
CREATE TABLE IF NOT EXISTS portal_counter (
  name VARCHAR(40) NOT NULL PRIMARY KEY,
  next_value INT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

INSERT IGNORE INTO portal_counter (name, next_value) VALUES
  ('money_receipt', 1271),
  ('registration_number', 111555);

-- 3. One row per receipt, created the first time it is downloaded, so downloading it again
--    always shows the same letter number and date. Linked to the payment (pay.id) and the
--    student (member.id), never to the student ID text, so a change of ID format cannot break it.
CREATE TABLE IF NOT EXISTS money_receipt (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pay_id INT NOT NULL,
  member_id INT NOT NULL,
  kind VARCHAR(12) NOT NULL,              -- 'admission' or 'installment'
  installment_no TINYINT NULL DEFAULT NULL, -- 1, 2 or 3 for installments
  receipt_number INT UNSIGNED NOT NULL,
  letter_no VARCHAR(150) NOT NULL,
  receipt_date DATE NOT NULL,
  created_at DATETIME NOT NULL,
  UNIQUE KEY money_receipt_payment (pay_id, member_id),
  UNIQUE KEY money_receipt_number (receipt_number),
  KEY money_receipt_member (member_id)
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- 4. Admission-form fields that the old member table has no column for (one row per student).
--    The ID proof number is stored encrypted (AES-256-GCM, key in ID_PROOF_ENCRYPTION_KEY);
--    only its last 4 characters are kept readable for display.
CREATE TABLE IF NOT EXISTS member_admission_detail (
  member_id INT NOT NULL PRIMARY KEY,
  guardian_name VARCHAR(100) NOT NULL,
  id_proof_type VARCHAR(20) NOT NULL,
  id_proof_encrypted VARCHAR(255) NOT NULL,
  id_proof_last4 CHAR(4) NOT NULL,
  city_district VARCHAR(100) NOT NULL,
  pin_code CHAR(6) NOT NULL,
  apaar_id VARCHAR(20) NULL DEFAULT NULL,
  sidh_candidate_id VARCHAR(40) NULL DEFAULT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

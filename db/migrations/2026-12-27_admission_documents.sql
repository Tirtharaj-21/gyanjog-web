-- Admission form: the student's signature and ID proof files, and one-by-one file uploads.
-- Run AFTER 2026-12-26_courses_enrolment.sql. Safe on MariaDB 10.11 (StackCP) and MySQL 8+.
-- It only ADDS two columns and one table; no existing table, column, value or record is
-- changed, renamed or deleted. Take a backup first. Run it once.

-- 1. Where the two new files are stored (private storage, like the other documents:
--    "blob:portal/..." on Vercel Blob or "local:portal/..." in development). NULL for students
--    admitted before these files were asked for; they still open, print and update normally.
ALTER TABLE member_admission_detail
  ADD COLUMN signature_path VARCHAR(300) NULL DEFAULT NULL,
  ADD COLUMN id_proof_path VARCHAR(300) NULL DEFAULT NULL;

-- 2. Files uploaded one by one while a form is being filled in (each request stays below the
--    4.5 MB Vercel limit). A row is removed when the form is saved with the file; files left
--    unused for a day are deleted. owner is a SHA-256 of who uploaded it (a branch session,
--    an enrolment session or the form's one-time token), so a form can only use its own files.
--    ip_hash is a SHA-256 of the uploader's IP address (never the address itself), used only to
--    limit how many files one visitor can upload to the public enrolment form in an hour.
CREATE TABLE IF NOT EXISTS pending_upload (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,   -- SHA-256 of the token given to the browser
  owner CHAR(64) NOT NULL,
  kind VARCHAR(20) NOT NULL,                  -- photo, signature, id_proof, qualification_doc, payment_proof
  stored_path VARCHAR(300) NOT NULL,
  ip_hash CHAR(64) NULL DEFAULT NULL,
  created_at DATETIME NOT NULL,
  KEY pending_upload_owner (owner),
  KEY pending_upload_ip (ip_hash, created_at),
  KEY pending_upload_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

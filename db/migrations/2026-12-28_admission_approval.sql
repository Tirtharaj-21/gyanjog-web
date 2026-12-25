-- Admissions through branches only, Head Office approval, and student accounts.
-- Run AFTER 2026-12-27_admission_documents.sql. Safe on MariaDB 10.11 (StackCP) and MySQL 8+.
-- It only ADDS columns, indexes and tables, and fills the NEW approval_status column for the rows
-- that exist. No existing table, column, value or record is changed, renamed or deleted.
-- Take a phpMyAdmin export (backup) before running it on production. Run it once.

-- 1. Approval of each enrolment (member row).
--    approval_status: draft | pending | sent_back | approved | rejected
--    The old status column is kept correct by the website: approved -> status 'active',
--    every other approval_status -> status 'inactive'.
--    approved_by: branch.id of the Head Office account that approved it.
--    updated_at: last change of the form by a branch (millisecond precision), so an approval
--    is refused when the branch changed the form after Head Office opened it.
ALTER TABLE member
  ADD COLUMN approval_status VARCHAR(10) NOT NULL DEFAULT 'pending',
  ADD COLUMN approval_reason VARCHAR(500) NULL DEFAULT NULL,
  ADD COLUMN approved_by INT NULL DEFAULT NULL,
  ADD COLUMN approved_at DATETIME NULL DEFAULT NULL,
  ADD COLUMN submitted_at DATETIME NULL DEFAULT NULL,
  ADD COLUMN updated_at DATETIME(3) NULL DEFAULT NULL,
  ADD KEY member_approval (approval_status, submitted_at),
  ADD KEY member_email (email);

-- The admission payment's transaction ID while the form is a draft (the payment itself is
-- recorded in `pay` when the branch submits the form).
ALTER TABLE member_admission_detail
  ADD COLUMN admission_txn_ref VARCHAR(100) NULL DEFAULT NULL;

-- Existing rows: active (approved on the old site) -> approved; everything else -> pending.
UPDATE member SET approval_status = IF(status = 'active', 'approved', 'pending');

-- 2. Student login accounts. Login ID = email. One account can hold several enrolments.
--    password_hash: scrypt hash (never the password itself). A temporary password must be
--    changed at first login and stops working at temp_password_expires_at.
CREATE TABLE IF NOT EXISTS student_account (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NULL DEFAULT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 1,
  temp_password_expires_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  UNIQUE KEY student_account_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Which enrolments (member.id) belong to which account. An enrolment has at most one account.
CREATE TABLE IF NOT EXISTS student_account_member (
  member_id INT NOT NULL PRIMARY KEY,
  account_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  KEY student_account_member_account (account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- A signed-in student session now belongs to an account (older sessions without one stop working).
ALTER TABLE student_session
  ADD COLUMN account_id INT NULL DEFAULT NULL,
  ADD KEY student_session_account (account_id);

-- 3. Every approval action, never edited or deleted by the website.
--    action: submitted, resubmitted, edited, approved, sent_back, rejected, moved_to_pending,
--            login_closed, login_opened, login_sent, email_changed, sidh_changed
--    done_by: branch.id of the user who did it (Head Office or the branch); done_by_name: its name then.
CREATE TABLE IF NOT EXISTS approval_log (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  action VARCHAR(20) NOT NULL,
  reason VARCHAR(500) NULL DEFAULT NULL,
  done_by INT NULL DEFAULT NULL,
  done_by_name VARCHAR(200) NOT NULL DEFAULT '',
  done_at DATETIME NOT NULL,
  KEY approval_log_member (member_id, done_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Failed student sign-ins, per email and per IP address (stored only as SHA-256 hashes).
--    5 failures block that key for 15 minutes.
CREATE TABLE IF NOT EXISTS student_login_failure (
  key_hash CHAR(64) NOT NULL PRIMARY KEY,
  failed INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL DEFAULT NULL,
  updated_at DATETIME NOT NULL,
  KEY student_login_failure_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Whether login details reached the student (no message text and no password is stored).
--    channel: email | phone;  status: sent | failed | not_configured
CREATE TABLE IF NOT EXISTS student_message (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  account_id INT NULL DEFAULT NULL,
  kind VARCHAR(20) NOT NULL,              -- login_details | course_added
  channel VARCHAR(10) NOT NULL,
  status VARCHAR(16) NOT NULL,
  detail VARCHAR(200) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  KEY student_message_member (member_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Password reset links reuse the existing student_password_reset table
-- (2026-12-24_student_portal.sql): single use, 30 minutes, only the token's SHA-256 is stored.

-- Undo 2026-12-28_admission_approval.sql (removes only what it added). Take a backup first:
-- this deletes student accounts, approval history and message status.
DROP TABLE IF EXISTS student_message;
DROP TABLE IF EXISTS student_login_failure;
DROP TABLE IF EXISTS approval_log;
DROP TABLE IF EXISTS student_account_member;
DROP TABLE IF EXISTS student_account;
ALTER TABLE member_admission_detail DROP COLUMN admission_txn_ref;
ALTER TABLE student_session DROP KEY student_session_account, DROP COLUMN account_id;
ALTER TABLE member
  DROP KEY member_approval,
  DROP KEY member_email,
  DROP COLUMN approval_status,
  DROP COLUMN approval_reason,
  DROP COLUMN approved_by,
  DROP COLUMN approved_at,
  DROP COLUMN submitted_at,
  DROP COLUMN updated_at;

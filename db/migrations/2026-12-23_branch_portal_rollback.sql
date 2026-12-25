-- Undo 2026-12-23_branch_portal.sql. Removes the new columns and table and the data in them
-- (branch emails, password hashes, discounts, payment references, sessions).
-- Owner/address values copied in step 5 are left in place.
DROP TABLE IF EXISTS branch_session;
ALTER TABLE pay DROP KEY pay_student_id, DROP COLUMN txn_ref;
ALTER TABLE member DROP KEY member_branch, DROP KEY member_member_id, DROP COLUMN discount;
ALTER TABLE branch DROP KEY branch_email_unique, DROP COLUMN email, DROP COLUMN password_hash, DROP COLUMN photo,
  DROP COLUMN failed_logins, DROP COLUMN locked_until, DROP COLUMN reset_token_hash, DROP COLUMN reset_expires;

-- Undo 2026-12-24_student_portal.sql. Removes the student portal tables only; student
-- (`member`) rows, payments and enquiries are not touched. Students' new passwords and
-- the live class list are lost, so export those tables first if you may need them.
DROP TABLE IF EXISTS student_session;
DROP TABLE IF EXISTS student_password_reset;
DROP TABLE IF EXISTS student_login_attempt;
DROP TABLE IF EXISTS student_credential;
DROP TABLE IF EXISTS live_class;
DROP TABLE IF EXISTS lesson_access;
-- `lead`.mail is left at VARCHAR(190): shrinking it back to 40 could cut saved enquiries.

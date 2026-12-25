-- Undoes 2026-12-26_courses_enrolment.sql. Only for use straight after a failed deployment: it
-- removes the course table, the saved fee details and the enrolment sessions. Student and
-- payment records themselves are not deleted.
DROP TABLE IF EXISTS enrolment_submission;
DROP TABLE IF EXISTS enrolment_session;
DROP TABLE IF EXISTS course;
ALTER TABLE member
  DROP COLUMN course_duration,
  DROP COLUMN installment_plan,
  DROP COLUMN payment_mode,
  DROP COLUMN fee_admission,
  DROP COLUMN fee_assessment,
  DROP COLUMN fee_not_set,
  DROP COLUMN registered_at;

-- Course fees and durations, saved fee details on each student, and the online enrolment form.
-- Run AFTER 2026-12-25_receipts_registration.sql. Safe on MariaDB 10.11 (StackCP) and MySQL 8+.
-- It only ADDS one table of courses, seven member columns and two small tables; no existing
-- table, column, value or record is changed, renamed or deleted. Take a backup first. Run it once.

-- 1. Courses: the only place fees and durations are kept (edited in Branch Portal > Courses & Fees).
--    name must match member.course exactly. Amounts are whole rupees; NULL means "not set"
--    (the forms then show "Please contact the institute for the fee").
--    installment_total is always installment_1 + installment_2 + installment_3.
CREATE TABLE IF NOT EXISTS course (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(70) NOT NULL,
  type VARCHAR(10) NOT NULL,                 -- 'nsdc' or 'online'
  duration VARCHAR(30) NULL DEFAULT NULL,    -- printed as typed, e.g. 3 MONTHS
  course_fee INT NULL DEFAULT NULL,
  offer_fee INT NULL DEFAULT NULL,
  one_time_fee INT NULL DEFAULT NULL,
  installment_1 INT NULL DEFAULT NULL,
  installment_2 INT NULL DEFAULT NULL,
  installment_3 INT NULL DEFAULT NULL,
  installment_total INT NULL DEFAULT NULL,
  admission_fee INT NULL DEFAULT NULL,       -- Registration & Admission Fee row of the form
  assessment_fee INT NULL DEFAULT NULL,      -- NSDC / SSC Assessment & Certification Fee row
  active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NULL DEFAULT NULL,
  UNIQUE KEY course_name_unique (name)
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

INSERT IGNORE INTO course
  (name, type, duration, course_fee, offer_fee, one_time_fee, installment_1, installment_2, installment_3, installment_total) VALUES
  ('Certified Child Counselor', 'nsdc', '3 MONTHS', 28000, 15000, 12000, 5000, 5000, 5000, 15000),
  ('Psychological Counselor and Therapist', 'nsdc', '12 MONTHS', 30000, NULL, 28000, 10000, 10000, 10000, 30000),
  ('Counselor and Special Child Therapist (1 Year)', 'nsdc', '1 YEAR', 30000, NULL, NULL, NULL, NULL, NULL, NULL),
  ('Certified Career Counselor (2 Months)', 'nsdc', '2 MONTHS', 15000, NULL, 12000, 5000, 5000, 5000, 15000),
  ('Child Counselling Certificate Course (3 Months)', 'online', '3 MONTHS', NULL, NULL, 4999, NULL, NULL, NULL, NULL),
  ('Diploma in Child Counselling (6 Months)', 'online', '6 MONTHS', NULL, NULL, 9999, NULL, NULL, NULL, NULL),
  ('Neuro Linguistic Programming (NLP) : 6 Months', 'online', '6 MONTHS', NULL, NULL, 11999, NULL, NULL, NULL, NULL),
  ('Career Counselling Certificate Course (2 Months)', 'online', '2 MONTHS', NULL, NULL, 7999, NULL, NULL, NULL, NULL),
  ('Residential Training Programme Mind Training and Therapy', 'online', '5 DAYS', NULL, NULL, 18999, NULL, NULL, NULL, NULL),
  ('Post Graduate Diploma in Counselling Psychology', 'online', '6 MONTHS', NULL, NULL, NULL, NULL, NULL, NULL, NULL);

-- 2. Fee details copied from the course when a student registers or is admitted, so a later
--    change of the course fee never changes an existing student. The final payable fee goes in
--    the existing member.c_fees column (used for the due amount and the receipts), and the
--    payment option (one_time / installment) in the existing member.type column.
--    Old students keep NULL here.
ALTER TABLE member
  ADD COLUMN course_duration VARCHAR(30) NULL DEFAULT NULL,
  ADD COLUMN installment_plan VARCHAR(40) NULL DEFAULT NULL,  -- e.g. 5000,5000,5000
  ADD COLUMN payment_mode VARCHAR(10) NULL DEFAULT NULL,      -- UPI, NEFT, Cheque or Bank
  ADD COLUMN fee_admission INT NULL DEFAULT NULL,
  ADD COLUMN fee_assessment INT NULL DEFAULT NULL,
  ADD COLUMN fee_not_set TINYINT(1) NOT NULL DEFAULT 0,        -- 1: the course had no fee yet
  ADD COLUMN registered_at DATETIME NULL DEFAULT NULL;        -- online enrolment form only

-- 3. Online enrolment form: the browser session that lets a new student (who cannot log in
--    until Head Office approves them) see, edit and print their own form. The browser only
--    holds a random token; its SHA-256 is stored here.
CREATE TABLE IF NOT EXISTS enrolment_session (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  member_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  KEY enrolment_session_member (member_id),
  KEY enrolment_session_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- 4. One row per submitted form (a random value placed in the form when it is shown), so
--    refreshing the page or pressing Submit twice never creates a second student.
CREATE TABLE IF NOT EXISTS enrolment_submission (
  form_token CHAR(43) NOT NULL PRIMARY KEY,
  member_id INT NOT NULL,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

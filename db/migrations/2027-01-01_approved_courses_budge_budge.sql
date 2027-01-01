-- 1 Jan 2027: only the four approved courses are offered; new branch Budge Budge.
-- Safe to run more than once. Nothing is deleted, and no student, payment, receipt,
-- certificate or lesson record is changed: students keep the course name, duration and fees
-- saved with their admission (the code maps the old names to the same course IDs).
-- Undo: 2027-01-01_approved_courses_budge_budge_rollback.sql

-- 1. Rename courses 2 and 3 (same IDs) with a 6-month duration; course 3 gets a one-time fee.
--    Applies to new admissions only (each admission keeps the values saved with it).
UPDATE course
   SET name = 'Psychological Counselor and Therapist (NLP 6 Month)', duration = '6 MONTHS', updated_at = NOW()
 WHERE id = 2 AND name = 'Psychological Counselor and Therapist';
UPDATE course
   SET name = 'Counselor and Special Child Therapist (Diploma 6 Month)', duration = '6 MONTHS', one_time_fee = 30000,
       updated_at = NOW()
 WHERE id = 3 AND name = 'Counselor and Special Child Therapist (1 Year)';

-- 2. Hide every course except IDs 1-4 (website, admission and enquiry forms, Courses & Fees).
--    Show one again with: UPDATE course SET active = 1 WHERE id = ...;
UPDATE course SET active = 0, updated_at = NOW() WHERE id IN (5, 6, 7, 8, 9, 10) AND active = 1;

-- 3. Budge Budge branch. It has no password, so it cannot sign in until Head Office sets one
--    with db/scripts/set-branch-password.mjs (an empty password never matches).
INSERT INTO branch (branch_name, code, address, owner, phone, status, password, email, password_hash)
SELECT 'Budge Budge', 'GYAN/WB/581',
       'Ramnagar, Khagramuri, Bishnupur-II, South 24 Parganas, West Bengal, PIN - 700140',
       'Anushree Pailan Pal', '', 'active', '', NULL, NULL
  FROM DUAL
 WHERE NOT EXISTS (SELECT 1 FROM branch WHERE code = 'GYAN/WB/581' OR branch_name = 'Budge Budge');

-- Undo of 2027-01-01_approved_courses_budge_budge.sql (course names, durations, fee and
-- visibility as they were before). The Budge Budge branch is removed only while no student
-- or payment uses it.
UPDATE course SET name = 'Psychological Counselor and Therapist', duration = '12 MONTHS', updated_at = NOW()
 WHERE id = 2 AND name = 'Psychological Counselor and Therapist (NLP 6 Month)';
UPDATE course SET name = 'Counselor and Special Child Therapist (1 Year)', duration = '1 YEAR', one_time_fee = NULL,
       updated_at = NOW()
 WHERE id = 3 AND name = 'Counselor and Special Child Therapist (Diploma 6 Month)';
UPDATE course SET active = 1, updated_at = NOW() WHERE id IN (5, 6, 7, 8, 9, 10);
DELETE FROM branch
 WHERE code = 'GYAN/WB/581' AND branch_name = 'Budge Budge'
   AND NOT EXISTS (SELECT 1 FROM member WHERE branch = 'Budge Budge')
   AND NOT EXISTS (SELECT 1 FROM pay WHERE branch = 'Budge Budge');

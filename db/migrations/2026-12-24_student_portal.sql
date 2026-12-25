-- Gyanjog student portal (login, dashboard, protected recorded videos).
-- Safe to run on the live database: only CREATE TABLE and one column widening.
-- No existing row is changed or deleted, and the old PHP site keeps working.
-- Take a backup first (phpMyAdmin > Export), then run this file once.
--
-- How it fits the existing data:
--   * A student enrolment is a `member` row (one row per course). Its email, photo (`path`),
--     certificate, result fields and status are read as they are.
--   * `member.password` (the date of birth in plain text) is only used for a student's first
--     sign-in; the student must then choose a new password, which is stored hashed below.

-- Hashed passwords for student enrolments (one row per member.id).
CREATE TABLE IF NOT EXISTS student_credential (
  member_id     INT          NOT NULL PRIMARY KEY,
  password_hash VARCHAR(255) NOT NULL,
  updated_at    DATETIME     NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Signed-in students. Only the SHA-256 of the cookie token is stored.
CREATE TABLE IF NOT EXISTS student_session (
  token_hash  CHAR(64)   NOT NULL PRIMARY KEY,
  member_id   INT        NOT NULL,
  must_change TINYINT(1) NOT NULL DEFAULT 0,
  created_at  DATETIME   NOT NULL,
  expires_at  DATETIME   NOT NULL,
  KEY idx_student_session_member (member_id),
  KEY idx_student_session_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Failed sign-in counter per email (5 failures lock the email for 15 minutes).
CREATE TABLE IF NOT EXISTS student_login_attempt (
  email        VARCHAR(190) NOT NULL PRIMARY KEY,
  failed       INT          NOT NULL DEFAULT 0,
  locked_until DATETIME     NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Password reset links (single use, 30 minutes). Only the SHA-256 of the token is stored.
CREATE TABLE IF NOT EXISTS student_password_reset (
  token_hash CHAR(64)     NOT NULL PRIMARY KEY,
  email      VARCHAR(190) NOT NULL,
  created_at DATETIME     NOT NULL,
  expires_at DATETIME     NOT NULL,
  KEY idx_student_reset_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Live classes, added by Head Office (e.g. in phpMyAdmin).
--   course: exactly as stored in member.course, or '*' for every student.
--   link:   the Google Meet / Zoom / YouTube Live address (https:// only is shown).
--   status: 'active' to show it, anything else hides it.
CREATE TABLE IF NOT EXISTS live_class (
  id               INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  course           VARCHAR(70)  NOT NULL,
  title            VARCHAR(200) NOT NULL,
  starts_at        DATETIME     NOT NULL,
  duration_minutes INT          NOT NULL DEFAULT 60,
  link             VARCHAR(500) NOT NULL,
  notes            VARCHAR(500) NOT NULL DEFAULT '',
  status           VARCHAR(10)  NOT NULL DEFAULT 'active',
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_live_class_course (course, starts_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Which courses may watch which recorded-lesson categories.
--   course:        as stored in member.course, or '*' for every course.
--   category_slug: a slug from src/data/lessonVideos.js, or '*' for every category.
-- The row below gives every active student every category (the agreed starting point).
-- To restrict later: delete it and add rows such as ('Certified Child Counselor', 'career-development').
CREATE TABLE IF NOT EXISTS lesson_access (
  course        VARCHAR(70) NOT NULL,
  category_slug VARCHAR(60) NOT NULL,
  PRIMARY KEY (course, category_slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO lesson_access (course, category_slug) VALUES ('*', '*');

-- Website course enquiries are saved in the existing `lead` table (used by the old
-- lead_entry.php page). Its email column is only 40 characters; widen it so longer
-- addresses are not cut off. Widening keeps every existing value.
ALTER TABLE `lead` MODIFY mail VARCHAR(190) NOT NULL;

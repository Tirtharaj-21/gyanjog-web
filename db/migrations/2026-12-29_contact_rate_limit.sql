-- Rate limit for the website Contact Us form (emails to admin@gyanjog.org).
-- Can run at any time (it does not depend on the other migrations). Safe on MariaDB 10.11 (StackCP)
-- and MySQL 8+. It only ADDS one table; nothing existing is changed or deleted. Run it once.
--
-- One row per sender key and hour: key_hash is the SHA-256 of "contact-ip:<address>" or
-- "contact-email:<address>", so no IP or email address is stored in clear. Rows older than a day
-- are deleted by the website itself.
CREATE TABLE IF NOT EXISTS contact_rate_limit (
  key_hash CHAR(64) NOT NULL,
  window_start DATETIME NOT NULL,
  hits INT NOT NULL DEFAULT 0,
  PRIMARY KEY (key_hash, window_start),
  KEY contact_rate_limit_window (window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

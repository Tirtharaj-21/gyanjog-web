-- DO NOT RUN until the old PHP branch portal is no longer used. After this, the old PHP
-- branch login stops working. Branches that have never signed in to the new portal will
-- keep their plain-text password until they sign in to the new portal once; run this again later.
UPDATE branch SET password = '' WHERE password_hash IS NOT NULL AND password_hash <> '';

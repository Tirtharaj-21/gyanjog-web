-- Branch portal: login, branch profile, discounts and payment references.
-- Safe to run once on MariaDB 10.11 (StackCP) and MySQL 8+. It only ADDS columns/tables and
-- fills EMPTY branch fields; no existing value or record is changed or deleted.
-- Take a phpMyAdmin export (backup) before running it on production.

-- 1. Branch login and profile
ALTER TABLE branch
  ADD COLUMN email VARCHAR(190) NULL DEFAULT NULL,
  ADD COLUMN password_hash VARCHAR(255) NULL DEFAULT NULL,
  ADD COLUMN photo VARCHAR(500) NULL DEFAULT NULL,
  ADD COLUMN failed_logins INT NOT NULL DEFAULT 0,
  ADD COLUMN locked_until DATETIME NULL DEFAULT NULL,
  ADD COLUMN reset_token_hash CHAR(64) NULL DEFAULT NULL,
  ADD COLUMN reset_expires DATETIME NULL DEFAULT NULL,
  ADD UNIQUE KEY branch_email_unique (email);

-- 2. Discount per student (only Head Office can change it)
ALTER TABLE member
  ADD COLUMN discount INT NOT NULL DEFAULT 0,
  ADD KEY member_branch (branch),
  ADD KEY member_member_id (member_id);

-- 3. Transaction / UTR number for payments recorded on the new site
ALTER TABLE pay
  ADD COLUMN txn_ref VARCHAR(100) NULL DEFAULT NULL,
  ADD KEY pay_student_id (student_id);

-- 4. Login sessions (the browser only holds a random token; its SHA-256 is stored here)
CREATE TABLE IF NOT EXISTS branch_session (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  branch_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  KEY branch_session_branch (branch_id),
  KEY branch_session_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- 5. Branch head name, address and photo for the ID card, copied from the public
--    Branches page. Only fills fields that are empty; branch codes are not touched.
UPDATE branch SET owner = IF(owner = '', 'Moumita Biswas', owner), address = IF(address = '', 'Bagnan, OT Road, Near Axis Bank (Landmark), Howrah, West Bengal, PIN - 711303', address), photo = IF(photo IS NULL OR photo = '', '/branches/bagnan.webp', photo) WHERE id = 1 AND branch_name = 'Bagnan';
UPDATE branch SET owner = IF(owner = '', 'Priyatosh Kumar Mandal', owner), address = IF(address = '', '1st Floor, Fl No. 2A, 1A Roypara Bye Lane, Near Shib Kali Mandir, Kolkata, West Bengal, PIN - 700050', address), photo = IF(photo IS NULL OR photo = '', '/branches/dum-dum.webp', photo) WHERE id = 3 AND branch_name = 'Dum Dum';
UPDATE branch SET owner = IF(owner = '', 'Chaitali Mandal', owner), address = IF(address = '', 'Ranaghat Dey Chowdhury Para, Ranaghat, Nadia, West Bengal, PIN - 741201', address), photo = IF(photo IS NULL OR photo = '', '/branches/ranaghat.webp', photo) WHERE id = 4 AND branch_name = 'Ranaghat';
UPDATE branch SET owner = IF(owner = '', 'Sudipa Halder', owner), address = IF(address = '', 'Jaydebpally, Dighirpar, Canning Town, South 24 Pgns, West Bengal, PIN - 743329', address), photo = IF(photo IS NULL OR photo = '', '/branches/canning.webp', photo) WHERE id = 5 AND branch_name = 'Canning';
UPDATE branch SET owner = IF(owner = '', 'Sampurna Majumder', owner), address = IF(address = '', 'Block - C, Flat No. 5, 2, Ananda Chatterjee Lane, Near Manindra Chandra College, Baghbazar, West Bengal, PIN - 700003', address), photo = IF(photo IS NULL OR photo = '', '/branches/shyambazar.webp', photo) WHERE id = 6 AND branch_name = 'Shyambazar';
UPDATE branch SET owner = IF(owner = '', 'Saumen Das', owner), address = IF(address = '', 'A8/375 Kalyani, Nadia, West Bengal, PIN - 741235', address), photo = IF(photo IS NULL OR photo = '', '/branches/kalyani.webp', photo) WHERE id = 7 AND branch_name = 'Kalyani';
UPDATE branch SET owner = IF(owner = '', 'Samir Chandra', owner), address = IF(address = '', 'Narkel Bagan, Hrikesh Chatterjee Lane, Barddhaman, West Bengal, PIN - 713104', address), photo = IF(photo IS NULL OR photo = '', '/branches/burdwan.webp', photo) WHERE id = 8 AND branch_name = 'Burdwan';
UPDATE branch SET owner = IF(owner = '', 'Salki Laha', owner), address = IF(address = '', 'Garia, Pratapgarh, Purbapara, Laskarpur, Kolkata, West Bengal, PIN - 700153', address), photo = IF(photo IS NULL OR photo = '', '/branches/garia.webp', photo) WHERE id = 9 AND branch_name = 'Garia';
UPDATE branch SET owner = IF(owner = '', 'Kaushik Bhattacherjee', owner), address = IF(address = '', 'Sudarshanpur, Raiganj, Uttar Dinajpur, West Bengal, PIN - 733134', address), photo = IF(photo IS NULL OR photo = '', '/branches/raiganj.webp', photo) WHERE id = 10 AND branch_name = 'Raiganj';
UPDATE branch SET owner = IF(owner = '', 'Anindita Bhattacharya', owner), address = IF(address = '', 'Baguiati, EB 4/4, Deshbandhu Nagar, Block B, Kolkata, West Bengal, PIN - 700059', address), photo = IF(photo IS NULL OR photo = '', '/branches/baguiati.webp', photo) WHERE id = 11 AND branch_name = 'Baguiati';
UPDATE branch SET owner = IF(owner = '', 'Souvik Kumar Saha', owner), address = IF(address = '', 'Swasti, Nowapara Sonarpur Baishali Road, Kolkata, West Bengal, PIN - 700150 (Nearest Landmark: Nabajagaran Sangha)', address), photo = IF(photo IS NULL OR photo = '', '/branches/sonarpur.webp', photo) WHERE id = 12 AND branch_name = 'Sonarpur';
UPDATE branch SET owner = IF(owner = '', 'Priti Saha', owner), address = IF(address = '', 'Nabapally Housing Complex, Phase 2, Flat no - G/H, Nabapally, Colony More, Barasat, 24 Pgs (N), West Bengal, PIN - 700126', address), photo = IF(photo IS NULL OR photo = '', '/branches/barasat.webp', photo) WHERE id = 13 AND branch_name = 'Barasat';
UPDATE branch SET owner = IF(owner = '', 'Ipsita Basu', owner), address = IF(address = '', 'Baro Goswami Para, P.O - Santipur, Nadia, West Bengal, PIN - 741404', address), photo = IF(photo IS NULL OR photo = '', '/branches/santipur.webp', photo) WHERE id = 14 AND branch_name = 'Santipur';
UPDATE branch SET owner = IF(owner = '', 'Susmita Chowdhury', owner), address = IF(address = '', '10/1 Dr AK Pal Road, Behala, Kolkata, West Bengal, PIN - 700034', address), photo = IF(photo IS NULL OR photo = '', '/branches/behala.webp', photo) WHERE id = 15 AND branch_name = 'Behala';
UPDATE branch SET owner = IF(owner = '', 'Tapasi Roy, Rani Jati', owner), address = IF(address = '', '3/1/1 Nanda Mukherjee Lane, Kadamtala, Howrah, West Bengal, PIN - 711101', address), photo = IF(photo IS NULL OR photo = '', '/branches/howrah.webp', photo) WHERE id = 16 AND branch_name = 'Howrah';
UPDATE branch SET owner = IF(owner = '', 'Dr. Susmita Pal', owner), address = IF(address = '', '7 Solok Pally, Haltu, Kolkata, West Bengal, PIN - 700078', address), photo = IF(photo IS NULL OR photo = '', '/branches/jadavpur.webp', photo) WHERE id = 18 AND branch_name = 'Jadavpur';
UPDATE branch SET owner = IF(owner = '', 'Bijoylakshmi Koley', owner), address = IF(address = '', '251 Rabindra Sarani (Near Jorasanko Thakurbari), Kolkata, West Bengal, PIN - 700007', address), photo = IF(photo IS NULL OR photo = '', '/branches/central-avenue.webp', photo) WHERE id = 19 AND branch_name = 'Central Avenue';
UPDATE branch SET owner = IF(owner = '', 'Siraj Mondal', owner), address = IF(address = '', 'Chowgacha, P.S - Chakdaha, West Bengal, PIN - 741222', address), photo = IF(photo IS NULL OR photo = '', '/branches/chakdaha.webp', photo) WHERE id = 20 AND branch_name = 'Chakda';
UPDATE branch SET owner = IF(owner = '', 'Tanima Kar', owner), address = IF(address = '', '5/7 SEPCO Township, B-Zone, Durgapur, Paschim Bardhaman, West Bengal, PIN - 713205', address), photo = IF(photo IS NULL OR photo = '', '/branches/durgapur.webp', photo) WHERE id = 21 AND branch_name = 'Durgapur';
UPDATE branch SET owner = IF(owner = '', 'Mukul Sen', owner), address = IF(address = '', '15/2 Centre Sinthee Road, Kolkata, West Bengal, PIN - 700050', address), photo = IF(photo IS NULL OR photo = '', '/branches/Sinthee.webp', photo) WHERE id = 22 AND branch_name = 'Sinthee';
UPDATE branch SET owner = IF(owner = '', 'Bikash Chandra Saha', owner), address = IF(address = '', '15/A/1 Babul Bona Road, PO & PS - Berhampore, District - Murshidabad, West Bengal, PIN - 742101', address), photo = IF(photo IS NULL OR photo = '', '/branches/berhampore.webp', photo) WHERE id = 23 AND branch_name = 'BERHAMPORE';
UPDATE branch SET owner = IF(owner = '', 'Sanjukta Choudhury', owner), address = IF(address = '', 'Hormaz Villa, Plot No - 6, Basunagar, Madhyamgram, West Bengal, PIN - 700129', address), photo = IF(photo IS NULL OR photo = '', '/branches/madhyamgram.webp', photo) WHERE id = 24 AND branch_name = 'MADHYAMGRAM';
UPDATE branch SET owner = IF(owner = '', 'Sanjib Thander', owner), address = IF(address = '', 'Ratanpally, Santiniketan, Bolpur, Birbhum, West Bengal', address), photo = IF(photo IS NULL OR photo = '', '/branches/santiniketan.webp', photo) WHERE id = 25 AND branch_name = 'SHANTINIKETAN';
UPDATE branch SET owner = IF(owner = '', 'Shreya Kundu', owner), address = IF(address = '', 'Bongaon, Baduria, North 24 Parganas, West Bengal', address), photo = IF(photo IS NULL OR photo = '', '/branches/bongaon.webp', photo) WHERE id = 26 AND branch_name = 'BONGAON';

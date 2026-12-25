-- Undo 2026-12-27_admission_documents.sql. Only for a failed deployment: it removes the
-- references to uploaded signature and ID proof files (the files stay in storage).
DROP TABLE IF EXISTS pending_upload;
ALTER TABLE member_admission_detail
  DROP COLUMN signature_path,
  DROP COLUMN id_proof_path;

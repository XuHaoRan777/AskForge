-- Add management timestamps to questionnaire rows. Safe to replay on the same database.
SET @has_created_at := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'created_at');
SET @sql := IF(@has_created_at = 0,
  'ALTER TABLE page ADD created_at BIGINT NOT NULL DEFAULT 0', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @has_updated_at := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'updated_at');
SET @sql := IF(@has_updated_at = 0,
  'ALTER TABLE page ADD updated_at BIGINT NOT NULL DEFAULT 0', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Existing rows have no historical timestamps and remain explicitly zero.

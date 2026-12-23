-- LC-006 AC-06: published result rules are independent of draft JSON.
-- Forward migration, safe to replay. Existing publications keep their success message.
SET @has_result_config := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'result_config');
SET @sql := IF(@has_result_config = 0,
  'ALTER TABLE page ADD result_config JSON NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Check: SHOW COLUMNS FROM page LIKE 'result_config';
-- Rollback only before writing result snapshots, with explicit authorization:
-- ALTER TABLE page DROP COLUMN result_config;

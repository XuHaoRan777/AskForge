-- LC-004 AC-05: only the published snapshot; drafts stay in draft JSON.
-- Forward migration; safe to replay. Existing rows keep NULL (default theme).
SET @has_theme := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'theme');
SET @sql := IF(@has_theme = 0,
  'ALTER TABLE page ADD theme JSON NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Check: SHOW COLUMNS FROM page LIKE 'theme';
-- Rollback only before writing theme data, with explicit authorization:
-- ALTER TABLE page DROP COLUMN theme;

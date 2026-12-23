-- LC-005 AC-06: published mode is independent of the draft JSON.
-- Forward migration, safe to replay; existing rows use all.
SET @has_fill_mode := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'fill_mode');
SET @sql := IF(@has_fill_mode = 0,
  'ALTER TABLE page ADD fill_mode VARCHAR(4) NOT NULL DEFAULT ''all''', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Check: SHOW COLUMNS FROM page LIKE 'fill_mode';
-- Rollback only before writing step snapshots, with explicit authorization:
-- ALTER TABLE page DROP COLUMN fill_mode;

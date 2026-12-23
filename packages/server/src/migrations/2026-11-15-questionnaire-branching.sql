-- LC-011 AC-08: published branching rules are independent of draft JSON.
-- Forward migration, safe to replay. Existing publications keep NULL.
SET @has_branching := (SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'branching');
SET @sql := IF(@has_branching = 0,
  'ALTER TABLE page ADD branching JSON NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Check: SHOW COLUMNS FROM page LIKE 'branching';
-- Rollback only before writing branching snapshots, with explicit authorization:
-- ALTER TABLE page DROP COLUMN branching;

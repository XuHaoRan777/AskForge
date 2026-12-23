-- LC-001; execute only against the approved development database.
-- AC-02/04/07: draft, published; AC-09: starts_at/ends_at; AC-10: stopped.
-- AC-11: cascading child deletion; AC-06: unique respondent per questionnaire.
-- Existing user/resources/OSS data are never touched.
-- MySQL DDL commits implicitly. Old questionnaire data cannot be recovered by rollback.
-- Replaying after a successful conversion preserves all new questionnaire data.
SET @lc_new = (SELECT COUNT(*) = 0 FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'draft');
SET @lc_sql = IF(@lc_new, 'DELETE FROM component_data', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF(@lc_new, 'DELETE FROM component', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF(@lc_new, 'DELETE FROM page', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'draft') = 0,
 'ALTER TABLE page ADD draft LONGTEXT NULL', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'published') = 0,
 'ALTER TABLE page ADD published TINYINT NOT NULL DEFAULT 0', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'starts_at') = 0,
 'ALTER TABLE page ADD starts_at BIGINT NULL', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'ends_at') = 0,
 'ALTER TABLE page ADD ends_at BIGINT NULL', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'page' AND column_name = 'stopped') = 0,
 'ALTER TABLE page ADD stopped TINYINT NOT NULL DEFAULT 0', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='component_data' AND index_name='uq_answer_page_user')=0,
 'ALTER TABLE component_data ADD UNIQUE INDEX uq_answer_page_user (page_id, user)', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema=DATABASE() AND table_name='component' AND constraint_name='fk_component_page')=0,
 'ALTER TABLE component ADD CONSTRAINT fk_component_page FOREIGN KEY (page_id) REFERENCES page(id) ON DELETE CASCADE', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
SET @lc_sql = IF((SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema=DATABASE() AND table_name='component_data' AND constraint_name='fk_answer_page')=0,
 'ALTER TABLE component_data ADD CONSTRAINT fk_answer_page FOREIGN KEY (page_id) REFERENCES page(id) ON DELETE CASCADE', 'DO 0');
PREPARE lc_stmt FROM @lc_sql; EXECUTE lc_stmt; DEALLOCATE PREPARE lc_stmt;
-- Verify: SHOW CREATE TABLE page; SHOW CREATE TABLE component; SHOW CREATE TABLE component_data;
-- Rollback boundary: stop application writes before removing the FKs/index/new columns.
-- Dropping the new columns loses all drafts and collection state; old data is unrecoverable.

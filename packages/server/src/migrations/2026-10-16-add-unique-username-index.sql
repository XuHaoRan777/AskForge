-- MySQL：先在数据库客户端选中项目数据库，再执行本文件。
-- 1. 检查重复用户名；有结果时先人工处理账号，再执行下面的 ALTER TABLE。
-- 本文件不会自动删除、合并或重命名账号。
SELECT `username`, COUNT(*) AS `account_count`
FROM `user`
GROUP BY `username`
HAVING COUNT(*) > 1;

-- 2. 创建用户名唯一索引。存在重复用户名时 MySQL 会拒绝创建索引。
-- MySQL DDL 隐式提交，不能通过事务 ROLLBACK 撤销。
SET @username_index_exists := (
  SELECT CASE
    WHEN COUNT(*) = 1
      AND MIN(`non_unique`) = 0
      AND MIN(`column_name`) = 'username'
      AND MIN(`seq_in_index`) = 1
    THEN 1
    ELSE 0
  END
  FROM information_schema.statistics
  WHERE `table_schema` = DATABASE()
    AND `table_name` = 'user'
    AND `index_name` = 'UQ_user_username'
);
SET @username_index_ddl := IF(
  @username_index_exists = 0,
  'ALTER TABLE `user` ADD UNIQUE INDEX `UQ_user_username` (`username`)',
  'SELECT ''UQ_user_username already exists with the expected definition'' AS `message`'
);
PREPARE username_index_stmt FROM @username_index_ddl;
EXECUTE username_index_stmt;
DEALLOCATE PREPARE username_index_stmt;

-- 3. 确认索引：Non_unique 应为 0，Column_name 应为 username。
SHOW INDEX FROM `user` WHERE `Key_name` = 'UQ_user_username';

-- 如需撤销本次索引变更，单独执行下一行；撤销后不再有用户名并发查重保障。
-- ALTER TABLE `user` DROP INDEX `UQ_user_username`;

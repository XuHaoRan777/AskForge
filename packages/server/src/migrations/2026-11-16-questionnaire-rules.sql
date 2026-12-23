-- LC-012 AC-09: convert saved score ranges to ordered rules without changing the page schema.
-- Safe to replay: converted objects no longer contain `ranges`.

UPDATE page p
SET p.draft = JSON_REMOVE(
  JSON_SET(
    p.draft,
    '$.resultConfig.optionScores',
    COALESCE((
      SELECT JSON_ARRAYAGG(JSON_OBJECT('componentId', scores.component_id, 'optionId', scores.option_id, 'score', scores.score))
        OVER (ORDER BY scores.score_ordinal ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
      FROM JSON_TABLE(p.draft, '$.resultConfig.optionScores[*]' COLUMNS (
        score_ordinal FOR ORDINALITY,
        component_id VARCHAR(191) PATH '$.componentId',
        option_id VARCHAR(191) PATH '$.optionId',
        score INT PATH '$.score'
      )) AS scores
      JOIN JSON_TABLE(p.draft, '$.components[*]' COLUMNS (
        component_id VARCHAR(191) PATH '$.id',
        component_type VARCHAR(32) PATH '$.type',
        NESTED PATH '$.options.options[*]' COLUMNS (option_id VARCHAR(191) PATH '$.id')
      )) AS actual_options ON actual_options.component_id = scores.component_id AND actual_options.option_id = scores.option_id
      WHERE actual_options.component_type IN ('radio', 'checkbox', 'select')
      ORDER BY scores.score_ordinal
      LIMIT 1
    ), JSON_ARRAY()),
    '$.resultConfig.rules',
    COALESCE((
      SELECT JSON_ARRAYAGG(JSON_OBJECT(
        'title', ranges.title,
        'description', ranges.description,
        'conditions', JSON_ARRAY(JSON_OBJECT('kind', 'score', 'lineId', 'all', 'min', ranges.min_value, 'max', ranges.max_value))
      )) OVER (ORDER BY ranges.range_ordinal ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
      FROM JSON_TABLE(p.draft, '$.resultConfig.ranges[*]' COLUMNS (
        range_ordinal FOR ORDINALITY,
        min_value BIGINT PATH '$.min',
        max_value BIGINT PATH '$.max',
        title VARCHAR(1000) PATH '$.title',
        description TEXT PATH '$.description'
      )) AS ranges
      ORDER BY ranges.range_ordinal
      LIMIT 1
    ), JSON_ARRAY())
  ),
  '$.resultConfig.ranges'
)
WHERE p.draft IS NOT NULL
  AND JSON_CONTAINS_PATH(p.draft, 'one', '$.resultConfig.ranges')
  AND NOT JSON_CONTAINS_PATH(p.draft, 'one', '$.resultConfig.rules');

UPDATE page p
SET p.result_config = JSON_REMOVE(
  JSON_SET(
    p.result_config,
    '$.optionScores',
    COALESCE((
      SELECT JSON_ARRAYAGG(JSON_OBJECT('componentId', scores.component_id, 'optionId', scores.option_id, 'score', scores.score))
        OVER (ORDER BY scores.score_ordinal ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
      FROM JSON_TABLE(p.result_config, '$.optionScores[*]' COLUMNS (
        score_ordinal FOR ORDINALITY,
        component_id VARCHAR(191) PATH '$.componentId',
        option_id VARCHAR(191) PATH '$.optionId',
        score INT PATH '$.score'
      )) AS scores
      JOIN component c ON c.id = CAST(scores.component_id AS UNSIGNED) AND c.page_id = p.id
        AND FIND_IN_SET(CAST(c.id AS CHAR) COLLATE utf8mb4_bin, p.components COLLATE utf8mb4_bin) > 0
      JOIN JSON_TABLE(c.options, '$.options[*]' COLUMNS (option_id VARCHAR(191) PATH '$.id')) AS actual_options
        ON actual_options.option_id = scores.option_id
      WHERE c.type IN ('radio', 'checkbox', 'select')
      ORDER BY scores.score_ordinal
      LIMIT 1
    ), JSON_ARRAY()),
    '$.rules',
    COALESCE((
      SELECT JSON_ARRAYAGG(JSON_OBJECT(
        'title', ranges.title,
        'description', ranges.description,
        'conditions', JSON_ARRAY(JSON_OBJECT('kind', 'score', 'lineId', 'all', 'min', ranges.min_value, 'max', ranges.max_value))
      )) OVER (ORDER BY ranges.range_ordinal ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
      FROM JSON_TABLE(p.result_config, '$.ranges[*]' COLUMNS (
        range_ordinal FOR ORDINALITY,
        min_value BIGINT PATH '$.min',
        max_value BIGINT PATH '$.max',
        title VARCHAR(1000) PATH '$.title',
        description TEXT PATH '$.description'
      )) AS ranges
      ORDER BY ranges.range_ordinal
      LIMIT 1
    ), JSON_ARRAY())
  ),
  '$.ranges'
)
WHERE p.result_config IS NOT NULL
  AND JSON_CONTAINS_PATH(p.result_config, 'one', '$.ranges')
  AND NOT JSON_CONTAINS_PATH(p.result_config, 'one', '$.rules');

-- Check: SELECT id, draft->'$.resultConfig.rules', result_config->'$.rules' FROM page;
-- Roll back only with explicit authorization and after confirming no application writes used rules.
-- The statements below restore ranges only when every rule still has exactly one all-score condition.
-- Orphaned optionScores were intentionally removed and cannot be restored.
-- UPDATE page p
-- SET p.draft = JSON_REMOVE(JSON_SET(p.draft, '$.resultConfig.ranges', COALESCE((
--   SELECT JSON_ARRAYAGG(JSON_OBJECT('min', rules.min_value, 'max', rules.max_value, 'title', rules.title,
--     'description', COALESCE(rules.description, ''))) OVER (ORDER BY rules.rule_ordinal ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
--   FROM JSON_TABLE(p.draft, '$.resultConfig.rules[*]' COLUMNS (
--     rule_ordinal FOR ORDINALITY, rule_json JSON PATH '$', min_value BIGINT PATH '$.conditions[0].min',
--     max_value BIGINT PATH '$.conditions[0].max', title VARCHAR(1000) PATH '$.title', description TEXT PATH '$.description'
--   )) AS rules
--   WHERE JSON_LENGTH(rules.rule_json, '$.conditions') = 1
--     AND JSON_UNQUOTE(JSON_EXTRACT(rules.rule_json, '$.conditions[0].kind')) = 'score'
--     AND JSON_UNQUOTE(JSON_EXTRACT(rules.rule_json, '$.conditions[0].lineId')) = 'all'
--   ORDER BY rules.rule_ordinal LIMIT 1
-- ), JSON_ARRAY())), '$.resultConfig.rules')
-- WHERE p.draft IS NOT NULL AND JSON_CONTAINS_PATH(p.draft, 'one', '$.resultConfig.rules')
--   AND NOT JSON_CONTAINS_PATH(p.draft, 'one', '$.resultConfig.ranges')
--   AND NOT EXISTS (
--     SELECT 1 FROM JSON_TABLE(p.draft, '$.resultConfig.rules[*]' COLUMNS (rule_json JSON PATH '$')) AS invalid_rules
--     WHERE COALESCE(JSON_LENGTH(invalid_rules.rule_json, '$.conditions'), 0) <> 1
--       OR COALESCE(JSON_UNQUOTE(JSON_EXTRACT(invalid_rules.rule_json, '$.conditions[0].kind')), '') <> 'score'
--       OR COALESCE(JSON_UNQUOTE(JSON_EXTRACT(invalid_rules.rule_json, '$.conditions[0].lineId')), '') <> 'all'
--   );
-- UPDATE page p
-- SET p.result_config = JSON_REMOVE(JSON_SET(p.result_config, '$.ranges', COALESCE((
--   SELECT JSON_ARRAYAGG(JSON_OBJECT('min', rules.min_value, 'max', rules.max_value, 'title', rules.title,
--     'description', COALESCE(rules.description, ''))) OVER (ORDER BY rules.rule_ordinal ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
--   FROM JSON_TABLE(p.result_config, '$.rules[*]' COLUMNS (
--     rule_ordinal FOR ORDINALITY, rule_json JSON PATH '$', min_value BIGINT PATH '$.conditions[0].min',
--     max_value BIGINT PATH '$.conditions[0].max', title VARCHAR(1000) PATH '$.title', description TEXT PATH '$.description'
--   )) AS rules
--   WHERE JSON_LENGTH(rules.rule_json, '$.conditions') = 1
--     AND JSON_UNQUOTE(JSON_EXTRACT(rules.rule_json, '$.conditions[0].kind')) = 'score'
--     AND JSON_UNQUOTE(JSON_EXTRACT(rules.rule_json, '$.conditions[0].lineId')) = 'all'
--   ORDER BY rules.rule_ordinal LIMIT 1
-- ), JSON_ARRAY())), '$.rules')
-- WHERE p.result_config IS NOT NULL AND JSON_CONTAINS_PATH(p.result_config, 'one', '$.rules')
--   AND NOT JSON_CONTAINS_PATH(p.result_config, 'one', '$.ranges')
--   AND NOT EXISTS (
--     SELECT 1 FROM JSON_TABLE(p.result_config, '$.rules[*]' COLUMNS (rule_json JSON PATH '$')) AS invalid_rules
--     WHERE COALESCE(JSON_LENGTH(invalid_rules.rule_json, '$.conditions'), 0) <> 1
--       OR COALESCE(JSON_UNQUOTE(JSON_EXTRACT(invalid_rules.rule_json, '$.conditions[0].kind')), '') <> 'score'
--       OR COALESCE(JSON_UNQUOTE(JSON_EXTRACT(invalid_rules.rule_json, '$.conditions[0].lineId')), '') <> 'all'
--   );

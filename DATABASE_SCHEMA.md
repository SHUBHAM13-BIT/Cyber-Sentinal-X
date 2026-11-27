# Database Schema — Cyber Sentinel X

Engine: SQLAlchemy 2.0 (`sqlite:///./cyber_sentinel.db` in Phase 1; PostgreSQL-compatible via `DATABASE_URL`).

## Tables
1. `users`: `id`, `email` (unique), `username` (unique), `hashed_password`, `role`, `is_active`, `created_at`
2. `scan_records`: `id`, `scan_type` (indexed), `target`, `risk_score`, `severity` (indexed), `summary`, `findings_json`, `ai_analysis`, `created_by`, `created_at` (indexed)
3. `investigations`: `id`, `title`, `description`, `severity` (indexed), `status` (indexed), `assigned_to`, `created_by`, `created_at`, `updated_at`
4. `investigation_events`: `id`, `investigation_id` (FK -> `investigations.id` CASCADE), `event_type`, `description`, `evidence_json`, `actor`, `created_at`
5. `incidents`: `id`, `title`, `category`, `severity` (indexed), `status` (indexed), `affected_asset`, `containment_notes`, `assigned_to`, `created_by`, `created_at`, `updated_at`
6. `audit_logs`: `id`, `actor` (indexed), `action` (indexed), `resource_type`, `resource_id`, `details`, `ip_address`, `created_at` (indexed)
7. `knowledge_cases`: `id`, `case_id` (unique), `category` (indexed), `subcategory` (indexed), `input_indicators`, `expected_classification` (indexed), `severity` (indexed), `technical_explanation`, `recommended_action`, `source_reference`, `license_info`, `is_synthetic`, `verification_status` (indexed), `split_group` (indexed), `dataset_version` (indexed), `content_hash` (unique), `embedding_json`, `ingested_at`
8. `dataset_versions`: `id`, `version` (unique), `total_cases`, `verified_cases`, `notes`, `created_at`
9. `model_versions`: `id`, `version_tag` (unique), `algorithm`, `dataset_version`, `train_count`, `val_count`, `test_count`, `accuracy`, `precision`, `recall`, `f1_score`, `false_positive_rate`, `false_negative_rate`, `confusion_matrix_json`, `is_active`, `created_at`
10. `test_runs`: `id`, `run_uid` (unique), `framework`, `environment`, `status` (indexed), `total_tests`, `passed`, `failed`, `skipped`, `duration_ms`, `summary_logs`, `triggered_by`, `started_at`, `finished_at`
11. `test_case_results`: `id`, `test_run_id` (FK -> `test_runs.id` CASCADE), `test_id`, `test_name`, `module` (indexed), `category` (indexed), `status` (indexed), `duration_ms`, `expected_result`, `actual_result`, `error_details`, `logs`, `environment`, `executed_at`
12. `agent_tasks`: `id`, `task_uid` (unique), `agent_name` (indexed), `workstream`, `priority`, `title`, `status` (indexed), `files_modified`, `tests_executed`, `tests_passed`, `tests_failed`, `duration_ms`, `started_at`, `completed_at`

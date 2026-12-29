CREATE TABLE file_cleanup (
  storage_key text PRIMARY KEY,
  retry_at timestamptz NOT NULL DEFAULT now(),
  final_check timestamptz NOT NULL
);

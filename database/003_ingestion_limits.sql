-- Global per-project ingestion budget, enforced inside the event transaction.
CREATE TABLE IF NOT EXISTS ingestion_windows (
 project_id uuid NOT NULL REFERENCES projects(id),
 minute_bucket timestamptz NOT NULL,
 accepted integer NOT NULL DEFAULT 0 CHECK (accepted >= 0),
 PRIMARY KEY (project_id, minute_bucket)
);
CREATE INDEX IF NOT EXISTS idx_ingestion_windows_bucket ON ingestion_windows(minute_bucket);

-- Auditable incident alerts and event-retention support.
CREATE TABLE IF NOT EXISTS alert_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  project_id uuid NOT NULL REFERENCES projects(id),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  kind text NOT NULL DEFAULT 'incident_opened',
  delivery_status text NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending','acknowledged')),
  created_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  UNIQUE(incident_id,kind)
);
CREATE INDEX IF NOT EXISTS idx_alert_outbox_pending ON alert_outbox(created_at) WHERE delivery_status='pending';
CREATE TABLE IF NOT EXISTS operator_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  subject_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_operator_audit_created ON operator_audit(created_at DESC);

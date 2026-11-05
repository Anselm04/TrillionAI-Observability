# Operator operations (development)

## Database and credentials
1. Create a dedicated PostgreSQL database. Apply `database/001_init.sql`.
2. Generate independent random 32+ character tokens locally or with your hosting secret manager.
3. Configure `DATABASE_URL` and `OBSERVABILITY_ADMIN_TOKEN` using deployment secrets.
4. Create a tenant and project and store only the SHA-256 hash of an ingestion token:

```sql
INSERT INTO tenants (name) VALUES ('AppForge staging') RETURNING id;
INSERT INTO projects (tenant_id,slug) VALUES ('TENANT_UUID','appforge-staging') RETURNING id;
INSERT INTO api_keys (tenant_id, project_id, token_sha256, label)
VALUES ('TENANT_UUID', 'PROJECT_UUID', 'SHA256_HEX_OF_INGEST_TOKEN', 'staging-primary');
```

**Never use these illustrative identifiers literally.** Rotate ingestion tokens by creating a second key, updating applications, and revoking the original. Never log bearer tokens.

## Deployment
Set `HOST=127.0.0.1` for a proxy-managed deployment. Terminate HTTPS upstream, and restrict administrative endpoints to authorised operators. Prefer private network access. Set a minimum 32-byte administration token, no fallback or demo secrets.

## Incidents
The v1 error threshold is 5 events for an identical fingerprint in 60 minutes. Creation and acknowledgement are independent from AppForge's own repair system. No incident triggers a production code change.

## Verification
- `cd backend && npm test`
- Inject controlled synthetic errors with a separately provisioned ingestion token.
- Verify rejected unauthorised requests, redaction, per-project isolation, incident idempotency, and database persistence after restart.
- Verify AppForge is unaffected by the observability process being stopped.

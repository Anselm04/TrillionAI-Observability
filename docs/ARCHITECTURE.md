# TrillionAI Observability architecture

The service runs independently from AppForge. Its telemetry SDK suppresses network failures so the monitored application can continue operating.

```text
Node service / future Flutter app
        |
   bounded async SDK
        |
 HTTPS + project ingestion token
        |
 Node.js telemetry gateway
        |
 PostgreSQL transaction: key scope, rate quota, redaction,
 event insert, error fingerprint, incident detection, alert outbox
        |
 Private operator API / Flutter monitoring dashboard
        |
 [future] TrillionAI Manager and Secure adapters
```

## Deployment boundaries
- **Application availability**: independent of this service being reachable
- **Monitoring intelligence**: separately deployable, never in customer checkout's critical path
- **Repair authority**: absent in v0.2; later requires explicit approvals, testing and independent rollback gates
- **seL4**: an optional future isolated execution substrate, not a monitoring engine

## Release policy
No AppForge changes until standalone service, security controls, load tests, retention, alerting and disaster recovery pass. The integration must start in shadow mode alongside Sentry and must not trigger duplicate repairs.

## Owner-controlled secret management
Use GitHub Actions Secrets only for CI/deployment credentials and a cloud runtime secret manager for service tokens, database URL, signing keys and backup keys. Never put actual keys in source code, commits, README, Flutter assets or test fixtures.

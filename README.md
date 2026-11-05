# TrillionAI Observability

Independent TrillionAI Tech observability and incident-intelligence platform.

**Current status:** development foundation. **Not production-certified; not yet integrated with AppForge.**

## Architecture
- Node.js service with a durable PostgreSQL event and incident store.
- Tenant-isolated ingestion tokens (only SHA-256 hashes stored in PostgreSQL).
- Redacted event capture, grouped threshold-based incidents, durable alert outbox, bounded ingestion quotas, admin-only event inspection and acknowledgement.
- Configurable telemetry emitter for Node-based applications.
- Flutter management dashboard foundation (read-only interface; no production identity flow yet).
- Sentry stays operational in AppForge throughout evaluation; no automatic repair or production switchover.

## Run locally
Requires Node.js 22+, PostgreSQL, and environment variables. Create a dedicated PostgreSQL database and apply `database/001_init.sql` as your database administrator. Configure `DATABASE_URL`, `OBSERVABILITY_ADMIN_TOKEN` (32+ random characters), and `PORT` using runtime secrets, never Git.

```bash
cd backend
npm install
npm test
DATABASE_URL='postgres://...' OBSERVABILITY_ADMIN_TOKEN='a-32-character-minimum-random-secret' npm start
```

Create a tenant/project/ingestion token using the instructions in `docs/OPERATIONS.md`; never commit the token. Start service behind HTTPS reverse proxy, with private database networking and restricted operator access. Node server defaults to loopback and does not provide public ingress by itself.

## API
- `GET /health/live`: process liveness; not a database readiness assertion
- `GET /health/ready`: PostgreSQL connectivity
- `POST /api/v1/events`: tenant-scoped ingestion, bearer ingestion token
- `GET /api/v1/incidents`: admin-only, paginated incidents
- `POST /api/v1/incidents/:id/acknowledge`: admin-only incident acknowledgement
- `GET /api/v1/metrics`: admin-only event and incident totals
- `GET /api/v1/events`: admin-only paginated event inspection
- `GET /api/v1/alerts`: admin-only durable pending alert list
- `POST /api/v1/alerts/:id/acknowledge`: admin-only alert acknowledgement (does not deploy code)

Responses use JSON; administrative APIs require the distinct operator bearer token. Never share admin and ingestion tokens.

## Safety and limitations
- No live credentials, customer data or proprietary seL4 mechanisms are committed.
- Ingestion must never block monitored applications; client SDK uses bounded timeout and suppresses transport errors.
- Runtime monitoring and an OS microkernel are separate layers.
- Current error grouping is intentionally deterministic; replace the simple threshold engine after precision/recall validation.
- A complete release additionally requires alert delivery, retention jobs, per-tenant quotas, distributed rate limiting, key rotation, audit review, persistent queue retries, managed TLS, disaster recovery and shadow-mode comparisons.
- No automated edits, deployment, or incident repair authority is enabled.

See `docs/APPFORGE_MIGRATION.md` for the safe cutover protocol.

## Commercial SaaS expansion

TrillionAI Observability is intended to be a separately monetised, multi-tenant managed service for external developers and businesses as well as first-party TrillionAI products. Customers connect through documented secure APIs and supported SDKs; the proprietary backend is not distributed.

**Security gate:** Current development APIs are not approved for customer use. Before any commercial launch, implement independent tenant accounts, strong operator authentication/MFA, scoped session and key lifecycles, billing entitlement enforcement, audited access, production isolation and independent security verification.

See:
- [Commercial product and subscriptions](docs/COMMERCIAL_PRODUCT.md)
- [SaaS security boundaries and threat model](docs/SAAS_SECURITY_MODEL.md)

No AppForge or other product integration is authorised until the standalone platform is strengthened, independently certified, and explicitly approved.

# TrillionAI Observability — commercial product architecture

## Commercial purpose
An independently monetised hosted observability platform serving individuals, developers, agencies, small businesses and enterprises. Internal TrillionAI products are first-party tenants but must not have a privileged data path through customer-facing infrastructure.

## Customer integration
- Project dashboard with documented HTTPS ingest APIs, webhooks and SDKs
- Initial SDKs: Node.js/TypeScript, Flutter/Dart; then Python, .NET, Java, Go, browser and cloud adapters
- Customer integrates by installing a small SDK, generating a restricted project credential, choosing service/environment, and submitting sanitised monitoring events
- Read-only dashboards, incident timelines, alerts, performance charts, exports, per-tenant projects and configurable retention
- Customer may revoke keys and remove the integration at any time

## Suggested subscription model (proposed, not published pricing)
- **Free developer**: small event quota, short retention, core monitoring and clear upgrade path
- **Starter**: larger quota, alerting, basic dashboards and multiple services
- **Growth**: team collaboration, advanced diagnostics, custom retention and higher quotas
- **Business/Enterprise**: SSO, advanced policies, dedicated isolation options, audit exports, support and contractual SLA where supportable
- Metered top-ups for ingestion/storage/AI analysis with transparent hard spending caps and optional auto top-up only with express opt-in

Pricing must be validated against real hosting, storage, egress, queue, AI and support costs before launch. No invented revenue claims.

## SaaS account and billing lifecycle
Register -> verify email -> configure MFA -> create tenant/project -> review plan -> checkout -> verify Stripe webhook -> persist entitlement -> issue scoped ingest token -> ingest -> view dashboard -> manage quotas -> upgrade/downgrade -> cancel -> export/delete data.

- Stripe is authoritative for payments; internal verified webhooks update entitlements idempotently.
- Never send or store payment card details in monitoring events.
- Enforce quotas before expensive processing; show cost estimates before plan upgrades.
- Consent-based email, no unsolicited marketing and clear cancellation terms.

## Platform architecture
- **Ingestion API:** restricted public network ingress, no administrative privileges
- **Tenant API:** authenticated dashboard requests, per-tenant authorization
- **Telemetry worker:** separate limited runtime with durable queue and dead-letter handling
- **Incident engine:** duplicate grouping, rules, incident correlation and escalation
- **Alert delivery:** tenant-owned notification channels with validation and rate limits
- **AI diagnosis:** permissioned and optional, safe prompt/data boundaries, cost accounting
- **Control plane:** internal TrillionAI-only identity, network and credentials
- **Storage:** isolated tenant-aware PostgreSQL, retention, encrypted backups and audit
- **Dashboard:** Flutter web/mobile/desktop, with session-based identity rather than bundled global keys

## External security boundary
External customers cannot connect to AppForge, TrillionAI Manager, Secure or another product via the monitoring API. No shared database superuser, GitHub token, deployment token, admin session or network access is allowed.

## Certification milestones
1. Trusted, independently deployable product with full CI and threat model
2. Tenant onboarding, MFA, sessions, project roles, API key rotation/revocation
3. Durable ingestion pipeline with quotas, alerts, metrics, tracing, crash reporting and retention
4. Billing subscriptions, entitlements and cancellation with live end-to-end tests
5. Secure SDK and documentation for third-party product integrations
6. Security testing, attack simulation, reliability/load tests, disaster recovery and independent review
7. Beta with isolated consenting test tenants, support and contractual documentation
8. General availability with monitored SLA and verified unit economics
9. Separate, explicitly approved optional AppForge shadow integration, only after independent certification

**No changes to AppForge until product owners explicitly authorise its integration.**

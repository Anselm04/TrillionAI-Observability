# Commercial SaaS security architecture — TrillionAI Observability

**Status:** Design requirements, not implemented security guarantees. This document is non-secret; actual credentials, deployment internals, signing keys, and private defensive configuration are never committed.

## Product operating model

The product is a managed observability SaaS. Customers obtain tenant accounts and use documented, narrowly scoped APIs and SDKs. Customers **do not** receive server-side source, database access, privileged agent tools, or cloud infrastructure credentials. Public client SDK source may be published separately for interoperability and third-party review, but this repository remains private.

A private repository does not protect a running service by itself. Operate under the assumption that externally accessible APIs will be inspected, fuzzed and attacked. Authentication, authorisation, isolation, hardened defaults and secure software delivery provide the actual protection.

## Threat model

Threat actors include malicious subscribers, stolen customer credentials, insider misuse, a compromised tenant app or SDK, compromised third-party integrations, hostile telemetry payloads, supply-chain compromise and attempted pivots into TrillionAI's internal products.

High-value targets include production telemetry and personally identifiable data, customer payment state, cloud access, AI repair/deploy authorities, privileged internal control-plane APIs, credentials and the proprietary codebase.

Security goals:
1. Customer accounts and ingestion keys cannot inspect other tenants' data or control-plane resources.
2. Customer-facing ingestion cannot issue shell commands, code changes, deployments, remediation commands, or billing mutations.
3. Monitoring outages must not interrupt monitored applications.
4. A malicious or compromised customer cannot reach private AppForge/TrillionAI management infrastructure through shared service identities or unrestricted network paths.
5. A compromised API component has minimal secrets and permission scope, with meaningful detection and recovery.

## Segregated trust architecture

### Public ingestion plane
- Dedicated domain and service identity; accept minimal schema-validated events only.
- Project-scoped write-only, independently revocable, expiring credentials. Store hashes, not raw credentials.
- TLS and optional egress restrictions; no privileged inbound connection to a customer app.
- Explicit payload type/size limits, quotas, rate limits, budgets, and per-tenant abuse detection.
- Drop/strip executable content, unexpected fields, attachments and secrets before storage.
- Queue data to isolated asynchronous workers; never execute code from event payloads.

### Tenant application plane
- Tenant identity, MFA, RBAC, project-scoped roles and independently enforced ownership checks.
- PostgreSQL tenant-scoping constraints and row-level protections in production, with isolation tests.
- Separate customer management sessions from ingestion keys and from internal staff credentials.
- Controlled retention, export, deletion, incident history, audit logs and GDPR/NZ Privacy Act considerations.
- Limit support-staff access and log every privileged data access.

### Internal administration and recovery plane
- Separate service/deployment, identity provider, private network, credential authority and security boundary.
- Customer and ingestion credentials must have **zero** privilege on internal TrillionAI products.
- No direct customer-to-AppForge/Manager/Secure network route, database connection, repo token or shared privileged service account.
- Repair integrations use distinct outbound, tightly scoped control channels, durable signed intents, authorisation gates, sandbox validation, and explicit deployment policies.
- Multi-party approval and audit for sensitive actions; never auto-execute customer-supplied prompts or commands on privileged infrastructure.
- Keep privileged debugging, security policy internals and secrets outside all customer-visible telemetry.

### Data plane
- Encrypted transport and storage; managed encryption keys, key rotation, tested backups, retention, deletion, and restore exercises.
- Avoid storing tokens or credentials in telemetry; sanitise at sender and receiver.
- Per-tenant event attribution derives from authenticated identity, not a client-submitted tenant ID.
- Bounded per-tenant and global ingestion resources; noisy-neighbour containment and billing limits.
- Maintain data integrity checks, immutable audit records or tamper-evident equivalents.

## Software and source protection

- Keep proprietary backend repositories private with least-privilege collaborators and MFA.
- No live access tokens, signing keys, database URLs, private keys or actual secrets in code, Git commits, test fixtures or CI logs.
- Use GitHub environment/organization secrets and cloud runtime secret stores; rotate credentials after any suspected exposure.
- Signed releases, dependency pinning, SBOMs, security scanning and reviewed CI/CD; never auto-merge failed checks.
- Do not use obscurity as an authentication or authorization control. Assume code details can be inferred from runtime behaviour.
- Consider independent penetration tests and responsible vulnerability disclosure; enforce legally appropriate terms without discouraging lawful vulnerability reporting.
- Customer SDKs should be small, auditable and open to scrutiny. Keeping server code private does not require hiding the protocol.

## Core security acceptance criteria

- Automated cross-tenant read/write and IDOR tests, invalid token/revocation and credential rotation tests.
- API fuzzing and injection tests, SSRF/path traversal protection and attachment denial tests.
- Authentication MFA/session/logout tests, least-privilege and staff support-access audit tests.
- Ingestion quota, abuse, load, noisy-neighbour and cost exhaustion tests.
- Simulated database, queue, network, alert, dependency and cloud-region failures.
- Backup/restore, disaster recovery and monitoring-of-monitoring validation.
- Controlled repair threat testing: no arbitrary code execution, no unauthorised deployment or billing action.
- Independent security review before external customers or TrillionAI's production assets connect.

## Immediate implementation gap

The present v0.x development branch uses a **global operator bearer token** and has no production tenant accounts, billing entitlements, self-service onboarding, MFA, scoped operator sessions, automated key lifecycle or independent deployment isolation. It is a private development prototype and **must not be exposed to customers or treated as secure SaaS** until these features and tests are implemented.

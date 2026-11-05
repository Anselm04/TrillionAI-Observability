# Security baseline and threat model

**Development release. Not production-approved.**

## Assets
- Error/incident telemetry, customer identifiers, operational events
- Ingestion keys and global operator credential
- PostgreSQL data and backups
- Alert outbox and incident history
- Manager and Secure coordination interfaces

## Trust boundaries
1. Monitored services must use only dedicated project ingestion tokens; no operator credentials.
2. A token hash is stored in PostgreSQL; raw tokens are secrets held only at the sending service.
3. Operators use a distinct long, randomly generated credential for internal reads. No operator token is hard-coded in Flutter.
4. PostgreSQL must remain on a restricted private network with encrypted backups.
5. Production ingress uses HTTPS and strict network access; do not expose the current token-based dashboard publicly.

## Current controls
- Project ownership derived from authenticated API key, never arbitrary submitted tenant IDs
- Constant-time operator credential comparison
- Event data allowlisted, bounded, and redacted before persistence
- Per-project PostgreSQL-atomic one-minute ingestion quota
- Incident advisory locks and unique active-incident constraint
- Persistent alert outbox; no unauthorised repair or deployment authority
- Parameterised SQL queries; no user-supplied query structure
- Minimal JSON API and no telemetry-originated source-code execution

## Limitations that block production
- Token authentication needs scoped operator identities, rotation automation, expiry, audit and robust recovery
- Client-side redaction cannot guarantee secrets are absent; minimise data at source
- Retention mechanism exists but an authenticated scheduled retention worker, backup and restore testing are required
- No failover queue or durable offline client buffering
- No automated alert delivery adapter or independently tested escalation policy
- No independent security audit, load test, penetration test or multi-machine chaos test
- Flutter web browser credential handling needs session-based identity gateway before broad usage
- No comprehensive supply-chain reproducible pinning or release provenance yet
- No security claim about seL4 formal verification applies to this Node/Flutter service

Do not connect production customer telemetry until the applicable controls are implemented and validated.

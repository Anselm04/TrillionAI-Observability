# AppForge Sentry → TrillionAI Observability transition

**Never remove Sentry or its hooks before the independent system passes certification.**

1. Independently finish TrillionAI Observability and prove database backups, authentication, redaction, alerting and health checks.
2. Add a **disabled-by-default** AppForge monitoring adapter on a separate AppForge PR.
3. In staging only, enable shadow telemetry to both Sentry and Observability; do not duplicate repairs.
4. Compare event detection, grouping, incident counts, latency and dropped events under controlled failures.
5. Keep Sentry as the sole repair-trigger authority until the replacement is independently verified.
6. Run AppForge customer golden path (signup → verification → paid checkout → entitlements → build → save → export/deploy).
7. Authorise a limited production shadow rollout with rollback controls and no change to customer payments.
8. Promote Observability event source only after verified evidence and owner approval. Preserve a fallback.
9. Remove Sentry only in a separate tested change, including source-map, browser, backend and existing self-healing API dependencies.

For any cutover failure, disable the new adapter, retain Sentry, preserve queued events and incident evidence, and validate user-facing health. Do not silently treat a missing data source as zero incidents.

# TrillionAI Observability — APPROVED UI DESIGN CONTRACT

**Status:** OWNER-APPROVED / VISUAL DESIGN LOCKED — 6 November 2026 (NZ)

## Governing reference

The approved visual is the **TrillionAI Observability Command Centre** concept shown and approved in the project conversation, following the TrillionAI Identity Command Centre aesthetic. This document describes the approved image so engineers can implement it in Flutter without silently redesigning the product. The image is a *visual specification*, **not** a screenshot or evidence of currently operating features.

**Do not change the overall visual direction without explicit owner approval.** Responsive, accessible, and implementation-specific refinements are permitted.

## Style and structure

- Premium near-black/deep navy console background, luminous cyan/blue outlines, violet/magenta gradients, and subtle luminous glow.
- Consistent TrillionAI brand, with a dramatic violet-blue mountain/lightning skyline accent in the top banner and left sidebar.
- Large, clearly labeled **Observability Command Centre** heading, explanatory subtitle, global search, notifications, help, operator/avatar area.
- Left navigation with luminous selected state and meaningful descriptive names.
- Layout is dense but legible on desktop; panels collapse or regroup on tablet/mobile. Never force unreadably tiny text.
- Colour meaning: green healthy/completed, cyan active/informational, amber degraded/warning/pending, red incident/critical, violet AI/diagnostic or design highlights. Always accompany colour with a label/icon/text.
- Every panel must clearly state *what it measures*, *what it is doing now*, *what it has completed*, and *what needs approval*.

## Locked desktop dashboard anatomy

1. **Headline KPI cards**: System Health; Active Services; Applications; Active Incidents; Alerts (24h); Average Response Time; Throughput; Error Rate. Each card has a label, metric, and time frame or comparison, with clear empty/no-data state.
2. **Application & Service Overview**: visible dependency/service nodes (Web App → API Gateway → Auth Service → Database → Workers → AI Agents → Storage), linked service health and drill-down.
3. **Real-time Activity**: incoming requests, errors, events, traces, log entries and sparkline trends with refresh status.
4. **System Health & Performance**: CPU, memory, disk I/O, network, thresholds, timestamps and historical sparklines.
5. **Distributed Trace (Request Flow)**: waterfall visualization showing durations, services and hand-offs, plus errors, trace IDs and clickable span detail.
6. **Health by Region**: geographical/region visualization, verified location labels, region health and response-time context.
7. **Incidents & Alerts**: severity, affected service, elapsed time, responsible operator, current incident state and drill-down.
8. **AI Diagnostics**: likely cause and evidence, confidence explained, impact analysis, suggested next step. Do not present guesses as verified causes.
9. **Autonomous Recovery**: distinct Detect → Diagnose → Propose → Authorise → Execute → Validate steps; real status/audit history, and explicit permission gates. Never show a repair as running or successful unless supported by actual execution evidence.
10. **Performance Trends (24 hours)**: history for throughput, latency and errors with clearly differentiated units/axes.
11. **What It's Doing Now**: truthful live/pending/scheduled/blocked/idle operation statuses, timestamps and meaningful progress indicators.
12. **What It Has Done (Last 24 Hours)**: real auditable completed work, incidents analysed, recoveries, improvements; never fabricate outcome counts or success rates.
13. **System status sidebar**: live operational state, current degradation and navigation.

## Navigation

Dashboard; Applications & Services; Real-time Monitoring; Distributed Tracing; Logs & Events; Incidents & Alerts; AI Diagnostics; Autonomous Recovery; Performance & Capacity; Infrastructure; Security & Compliance; Tenants & Projects; Reports & Analytics; Settings.

## Functional acceptance criteria

- Flutter/Dart frontend; Node.js/TypeScript API; customer/tenant-scoped data and server-side permissions.
- No faux-live dashboards, decorative action buttons, fictional success rates or demo data presented as production truth. Show loading, no-data, offline, stale-data, permission-denied and error states explicitly.
- Live actions must display who/what/when, approval state, execution status and verification/rollback evidence.
- Search, filters, charts, navigation, drill-downs and action buttons must perform documented real operations.
- Accessible contrast, keyboard focus, screen-reader semantics, responsive layout, reduced-motion option.
- Protect API credentials, data and operator sessions; do not expose global administration tokens to customer web clients.
- Match the owner-approved reference image as closely as practical, while retaining honest operational semantics.

## Scope and change control

This approval is **for UI design**, not for autonomous repair permissions, production deployment, other TrillionAI integrations or commercial launch. **Do not modify AppForge or other product repositories.** The active foundation is still under development and must meet all production acceptance gates independently.

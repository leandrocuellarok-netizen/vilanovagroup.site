# AI FABRIC — Budget Operations Read Model

**Status:** Server-side read model implemented; tested with an offline fake PostgreSQL query pool. No database or admin endpoint is connected.  
**Review date:** 28 November 2026.

## Purpose

The budget ledger can reserve and settle money, but operators also need a safe way to inspect balances and unresolved provider charges. This read model adds two read-only queries without adding a browser-facing endpoint or changing the write ledger.

## Server-only API

`createPostgresBudgetReadModel({ pool, clock })` returns:

- `getAccountSummary({ principalId, periodKey? })`
- `listPendingReconciliations({ principalId, olderThanMs?, limit? })`

The principal identifier must come from a trusted server-side authentication context. It must never be accepted as an authoritative tenant selector from an untrusted browser request. Cross-tenant administrative reporting is intentionally not implemented.

### Account summary

The summary returns integer micro-USD strings for:

- monthly budget limit;
- currently reserved amount;
- settled spend;
- available balance;
- non-negative remaining balance;
- amount over the monthly limit, if any.

The signed `availableMicros` value is retained so an overrun is visible instead of being hidden by clamping. `remainingMicros` is clamped to zero for safe display. No floating-point currency arithmetic is performed.

The default period is the current UTC calendar month. An explicit period must use `YYYY-MM` with a valid month.

### Pending reconciliation queue

The queue is scoped to one authenticated principal and returns only operational metadata: reservation ID, request ID, period, held amount, timestamps, age and last outcome. It deliberately excludes request content, prompt text, request fingerprints and provider credentials.

- Oldest pending records are returned first.
- `olderThanMs` selects records whose last update is at or before the cutoff.
- `limit` is bounded from 1 to 100.
- The query is parameterized; values are never interpolated into SQL.
- Missing rows return an empty list or `null`, not fabricated zero-value accounts.

## Integration boundary

Call these functions only from a trusted server process after resolving the principal from authenticated session state. Do not expose the raw pool, arbitrary SQL, or a caller-controlled principal ID to the browser. Any future administration route must add role-based authorization, audit logging, CSRF/origin protection, and a documented support-access policy.

## Validation and limitations

`scripts/test-postgres-budget-read-model.mjs` uses a deterministic fake query pool to test exact micro-USD arithmetic, negative available balance, tenant isolation, age filtering, ordering, pagination bounds, redaction and invalid input handling.

This is not a live database integration test. The repository still has no PostgreSQL instance, driver, authentication service, admin route, monitoring worker or production deployment. A real PostgreSQL integration test and least-privilege database role review remain mandatory before launch.

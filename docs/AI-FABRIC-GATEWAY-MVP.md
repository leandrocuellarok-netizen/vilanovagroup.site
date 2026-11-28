# VILANOVA AI FABRIC — Offline Gateway Core

**Status:** dependency-injected gateway and PostgreSQL budget adapter implemented and regression-tested offline; not mounted, deployed or connected to a model provider or database.  
**Runtime target:** Node.js 22 with the built-in Fetch API.  
**Review date:** 28 November 2026.

## Request lifecycle

1. Accept POST only and enforce an exact configured HTTPS origin.
2. Require JSON and enforce a streaming request-body limit.
3. Validate the Spanish-to-English contract and mandatory UUID idempotency key.
4. Authenticate the principal and apply a server-side rate limit.
5. Require a provider adapter that explicitly enforces the maximum cost.
6. Estimate the maximum request cost and reject it before dispatch if it exceeds the per-request ceiling.
7. Atomically reserve that estimated maximum against the monthly budget.
8. Pass the estimated reservation amount—not the broader per-request ceiling—to the provider as its hard maximum.
9. Generate with client-cancellation and server-timeout signals.
10. Run deterministic quality checks and reconcile the actual charge.
11. Keep unknown charges reserved for later reconciliation; never release them merely because a request timed out.
12. Return no-store responses and never log prompt content.

## Server dependencies

The route supplies authentication, atomic rate limiting, provider and quality-check adapters. The budget dependencies can be supplied by `createPostgresBudgetStore({ pool })` from `server/postgres-budget-store.mjs`.

The PostgreSQL adapter uses a monthly account row lock, a unique idempotency constraint, integer micro-USD, atomic reserve/settle transactions and explicit pending reconciliation. See `docs/AI-FABRIC-POSTGRES-BUDGET-STORE.md` and migration `db/migrations/202611280001_ai_fabric_budget_ledger.sql`.

A budget account must be provisioned by an authorized operator. The adapter fails closed when no monthly account exists. It never seeds or increases a budget from a request.

## Important invariants

- The provider receives `maxCostUsd` equal to the amount reserved, not the larger per-request ceiling.
- A duplicate `(principalId, clientRequestId)` never dispatches a second generation.
- A changed request fingerprint under the same idempotency key is rejected.
- Repeated settlement with the same actual amount cannot double-count spend.
- Unknown upstream outcomes keep reserved funds held.
- Expired reservations become pending reconciliation; they are not automatically released.
- Actual cost above the estimate is fully recorded and marked as an overrun, freezing subsequent reservations when the monthly limit is exhausted.

## Remaining production gates

A real authentication/session provider, shared rate limiter, managed PostgreSQL instance, reviewed migration, provider adapter, secret manager, operational reconciliation worker, privacy policy, backups, monitoring and hosting-specific controls are still required. This implementation is not a deployed API and no paid provider or database has been selected or connected.

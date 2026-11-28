# AI FABRIC — PostgreSQL Budget Ledger Adapter

**Status:** PostgreSQL adapter and migration implemented; verified with a deterministic fake PostgreSQL pool. No database has been provisioned, migrated or connected.  
**Review date:** 28 November 2026.

## What this adds

- `server/postgres-budget-store.mjs` implements the gateway's `reserveBudget` and `settleBudget` dependency contracts against a PostgreSQL-compatible pool.
- `db/migrations/202611280001_ai_fabric_budget_ledger.sql` defines monthly accounts and idempotent reservations.
- `scripts/test-postgres-budget-store.mjs` tests transaction boundaries and ledger invariants without a network or database service.

The adapter uses only Node.js built-ins and a `pg`-compatible injected pool. The repository does not add a PostgreSQL driver or deployment configuration.

## Accounting model

All money is stored as integer micro-USD (USD 1.00 = 1,000,000). Reservation amounts are rounded upward to avoid under-reserving due to floating-point conversion.

Each account is keyed by `(principal_id, period_key)`, where `period_key` is the UTC calendar month. An operator must provision a positive monthly budget row before the gateway can accept a request. Missing rows fail closed; browser requests cannot create or increase budgets.

The reservation transaction:

1. Checks the existing `(principal_id, client_request_id)` idempotency claim.
2. Locks the monthly account row with `SELECT ... FOR UPDATE`.
3. Inserts a reservation protected by a database unique constraint.
4. Atomically increments reserved funds only when `spent + reserved + requested <= budget_limit`.
5. Rolls back the idempotency row if the monthly budget check fails.

The unique constraint is the final cross-process guard against duplicate requests, including retries that arrive on different application workers.

## Settlement and uncertainty

- A known actual cost moves the reserved amount to spent in one transaction.
- Repeated settlement with the same actual amount is idempotent and cannot double-count spend.
- A conflicting second settlement is rejected.
- An unknown actual cost changes the reservation to `pending_reconciliation` and leaves the reserved funds held.
- Expired in-flight reservations are marked pending; expiry never releases funds automatically.
- A later reconciliation may provide the actual amount and move the held amount to spent.
- If actual cost exceeds the reserved estimate, the ledger records the full actual cost and marks the reservation `overrun`. Future reservations are blocked when spent plus reserved exceeds the monthly limit.

No automatic release operation is provided. Releasing funds after an uncertain upstream result requires a separately reviewed administrative process and evidence that no charge occurred.

## Integration

Create the adapter in a server-only runtime:

    import { Pool } from "pg";
    import { createPostgresBudgetStore } from "./server/postgres-budget-store.mjs";

    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const budgetStore = createPostgresBudgetStore({ pool });

    const handler = createAiFabricHandler({
      ...serverOnlyDependencies,
      reserveBudget: budgetStore.reserveBudget,
      settleBudget: budgetStore.settleBudget
    });

This is an integration example, not an active connection. Do not put `DATABASE_URL` in browser code. Apply the migration only after an approved database, access policy, backup plan, retention policy and budget-owner process exist.

## Operational requirements still open

- Provision and rotate a managed PostgreSQL database.
- Restrict database role permissions to the minimum required tables and operations.
- Add a reviewed administrative budget-provisioning process.
- Run a scheduled reconciliation worker and alert on old pending reservations.
- Add backups, restore tests, connection-pool limits and database availability monitoring.
- Decide whether monthly limits are per principal, per tenant or also subject to a global account.
- Perform load and concurrency tests against a real PostgreSQL instance.
- Complete privacy, data-processing and incident-response review.

The fake-pool suite verifies adapter control flow and invariants; it is not a substitute for integration tests against PostgreSQL. No provider, database, paid account, secret, user store or production endpoint has been connected.

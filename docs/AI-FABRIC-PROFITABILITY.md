# AI FABRIC — Profitability Snapshot

**Status:** Pure server-side calculation module implemented and tested with deterministic fixtures. No billing provider, usage database, live ledger or administration endpoint is connected.  
**Review date:** 28 November 2026.

## Purpose

This module calculates a conservative monthly commercial snapshot from three independently sourced inputs:

- the AI Fabric budget ledger;
- recognized billing revenue and refunds;
- verified generation activity.

It does not fetch data, set prices, create invoices or expose a browser endpoint. A trusted server must assemble the inputs from authenticated, period-scoped records.

## Accounting definitions

All money values are non-negative integer micro-USD strings at input boundaries (USD 1.00 = 1,000,000 micro-USD). Signed outputs are strings because contribution and available budget can be negative.

- **Settled provider cost:** actual provider charges already reconciled in the budget ledger.
- **Reserved provider cost:** committed exposure for in-flight or unreconciled requests; it is not treated as settled expense.
- **Committed provider cost:** settled cost plus reserved exposure.
- **Net recognized revenue:** gross recognized revenue less refunds.
- **Contribution before overhead:** net recognized revenue less settled provider cost.
- **Contribution margin:** contribution divided by net recognized revenue, expressed in basis points. It is null when net revenue is zero.
- **Average settled provider cost per completed generation:** settled provider cost divided by verified completed generation count.
- **Average net revenue per paid generation:** net recognized revenue divided by verified paid generation count.

Contribution before overhead is not net profit. It excludes labor, payment processing, taxes, hosting, sales costs, support and other operating expenses. No pricing recommendation is generated.

## Source requirements

Each verified input requires a source reference:

- `ledger.sourceRef` must identify the tenant and month-scoped budget-ledger snapshot.
- `revenue.sourceRef` must identify an authoritative billing export or billing-ledger batch.
- `activity.sourceRef` must identify a tenant- and period-scoped usage record.

An input may instead use `{ status: "unavailable" }`. In that case its dependent calculations remain null. Missing revenue is never represented as zero revenue, missing costs are never represented as zero costs, and missing activity never produces invented per-generation averages.

The module rejects refunds greater than gross revenue, invalid periods, unsafe generation counts, negative/non-integer micro-USD values, missing source references and a zero budget limit.

## Server-only integration

Call `buildAiFabricProfitabilitySnapshot({ periodKey, asOf, ledger, revenue, activity })` only after trusted server-side tenant resolution. Do not accept tenant identifiers, source references, revenue values or budget values from browser input. The caller must verify that all three sources refer to the same tenant, currency and accounting period before invoking the calculation.

The function is pure and deterministic for a given input. It performs no network access, persistence, logging, model call or external side effect.

## Validation and limitations

`scripts/test-ai-fabric-profitability.mjs` covers positive contribution, a loss, zero net revenue, refunds, exact integer arithmetic, source unavailability, empty activity, signed budget headroom, unit averages and invalid inputs.

This is a calculation layer, not a live profitability dashboard. The repository still has no connected billing system, usage ledger, production PostgreSQL database, authentication service, admin endpoint or deployment. Real revenue and generation counts must not be displayed until their source integrations and reconciliation rules are approved.

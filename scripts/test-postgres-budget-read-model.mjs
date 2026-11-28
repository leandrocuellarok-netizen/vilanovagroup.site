import assert from "node:assert/strict";
import { createPostgresBudgetReadModel } from "../server/postgres-budget-read-model.mjs";

const NOW = new Date("2026-11-28T16:00:00.000Z");
const PRINCIPAL = "tenant-alpha";

class FakeReadPool {
  constructor() {
    this.calls = [];
    this.account = {
      budget_limit_micros: "1000000",
      reserved_micros: "200000",
      spent_micros: "900000",
      updated_at: "2026-11-28T15:30:00.000Z"
    };
    this.reservations = [
      {
        reservation_id: "res-old",
        request_id: "req-old",
        principal_id: PRINCIPAL,
        period_key: "2026-11",
        reserved_micros: "125000",
        created_at: "2026-11-24T15:00:00.000Z",
        updated_at: "2026-11-24T16:00:00.000Z",
        expires_at: "2026-11-24T15:15:00.000Z",
        last_outcome: "expired_unknown"
      },
      {
        reservation_id: "res-new",
        request_id: "req-new",
        principal_id: PRINCIPAL,
        period_key: "2026-11",
        reserved_micros: "75000",
        created_at: "2026-11-27T10:00:00.000Z",
        updated_at: "2026-11-27T11:00:00.000Z",
        expires_at: "2026-11-27T10:15:00.000Z",
        last_outcome: "unknown"
      },
      {
        reservation_id: "res-other-tenant",
        request_id: "req-other",
        principal_id: "tenant-beta",
        period_key: "2026-11",
        reserved_micros: "50000",
        created_at: "2026-11-20T10:00:00.000Z",
        updated_at: "2026-11-20T11:00:00.000Z",
        expires_at: "2026-11-20T10:15:00.000Z",
        last_outcome: "expired_unknown"
      }
    ];
  }

  async query(sql, params) {
    const marker = sql.match(/\/\* ([a-z0-9_.]+) \*\//)?.[1];
    this.calls.push({ marker, sql, params });
    if (marker === "ai_fabric.read.account_summary") {
      if (params[0] !== PRINCIPAL) return { rows: [] };
      assert.equal(params[1], "2026-11");
      return { rows: this.account ? [this.account] : [] };
    }
    if (marker === "ai_fabric.read.pending_reconciliations") {
      const [principalId, cutoff, limit] = params;
      const rows = this.reservations
        .filter(row => row.principal_id === principalId &&
          row.updated_at <= cutoff)
        .sort((a, b) => a.updated_at.localeCompare(b.updated_at) ||
          a.reservation_id.localeCompare(b.reservation_id))
        .slice(0, limit);
      return { rows };
    }
    throw new Error("Unexpected read-model SQL marker: " + marker);
  }
}

const pool = new FakeReadPool();
const model = createPostgresBudgetReadModel({ pool, clock: () => NOW });

const summary = await model.getAccountSummary({ principalId: PRINCIPAL });
assert.deepEqual(summary, {
  principalId: PRINCIPAL,
  periodKey: "2026-11",
  budgetLimitMicros: "1000000",
  reservedMicros: "200000",
  spentMicros: "900000",
  availableMicros: "-100000",
  remainingMicros: "0",
  overLimitMicros: "100000",
  updatedAt: "2026-11-28T15:30:00.000Z"
});

const pending = await model.listPendingReconciliations({
  principalId: PRINCIPAL,
  olderThanMs: 2 * 24 * 60 * 60 * 1000,
  limit: 10
});
assert.equal(pending.length, 1);
assert.equal(pending[0].reservationId, "res-old");
assert.equal(pending[0].reservedMicros, "125000");
assert.equal(pending[0].lastOutcome, "expired_unknown");
assert.equal(pending[0].ageMs, 4 * 24 * 60 * 60 * 1000);
assert.equal("requestFingerprint" in pending[0], false);
assert.equal("prompt" in pending[0], false);

const limited = await model.listPendingReconciliations({
  principalId: PRINCIPAL,
  limit: 1
});
assert.equal(limited.length, 1);
assert.equal(limited[0].reservationId, "res-old");
assert.equal(pool.calls.filter(call => call.marker === "ai_fabric.read.pending_reconciliations").length, 2);

await assert.rejects(
  model.getAccountSummary({ principalId: PRINCIPAL, periodKey: "2026-13" }),
  error => error.code === "invalid_input"
);
await assert.rejects(
  model.listPendingReconciliations({ principalId: PRINCIPAL, olderThanMs: -1 }),
  error => error.code === "invalid_input"
);
await assert.rejects(
  model.listPendingReconciliations({ principalId: PRINCIPAL, limit: 101 }),
  error => error.code === "invalid_input"
);
await assert.rejects(
  model.listPendingReconciliations({ principalId: " " }),
  error => error.code === "invalid_input"
);

const absent = await model.getAccountSummary({ principalId: "no-account" });
assert.equal(absent, null);

assert.throws(
  () => createPostgresBudgetReadModel({ pool: {} }),
  error => error.code === "pool_unavailable"
);

console.log("POSTGRES BUDGET READ-MODEL TESTS PASSED — exact micro-USD summary, negative available balance, tenant-scoped reconciliation queue, age threshold, deterministic ordering, bounded pagination, redacted metadata and input validation.");

import assert from "node:assert/strict";
import { createPostgresBudgetStore } from "../server/postgres-budget-store.mjs";

const USER = "budget-test-user";
const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";
const UUID_C = "33333333-3333-4333-8333-333333333333";
const HASH_A = "a".repeat(64);
const HASH_B = "b".repeat(64);

function clone(value) {
  return structuredClone(value);
}

class FakePgPool {
  constructor() {
    this.state = {
      accounts: [{
        principal_id: USER,
        period_key: "2026-11",
        budget_limit_micros: "1000000",
        reserved_micros: "0",
        spent_micros: "0"
      }],
      reservations: []
    };
    this.tail = Promise.resolve();
  }

  async connect() {
    let unlock = null;
    let snapshot = null;
    const pool = this;
    return {
      async query(sql, params = []) {
        const text = sql.replace(/\s+/g, " ").trim();
        const marker = text.match(/\/\* ([a-z0-9_.]+) \*\//)?.[1];
        if (text === "BEGIN") {
          const prior = pool.tail;
          pool.tail = new Promise(resolve => { unlock = resolve; });
          await prior;
          snapshot = clone(pool.state);
          return { rows: [], rowCount: 0 };
        }
        if (text === "COMMIT") {
          snapshot = null;
          unlock?.();
          unlock = null;
          return { rows: [], rowCount: 0 };
        }
        if (text === "ROLLBACK") {
          if (snapshot) pool.state = snapshot;
          snapshot = null;
          unlock?.();
          unlock = null;
          return { rows: [], rowCount: 0 };
        }

        const [a, b, c, d, e, f, g, h, i] = params;
        switch (marker) {
          case "ai_fabric.reserve.find_existing":
          case "ai_fabric.reserve.find_existing_after_conflict": {
            const row = pool.state.reservations.find(item => item.principal_id === a && item.client_request_id === b);
            return { rows: row ? [{ reservation_id: row.reservation_id, request_fingerprint: row.request_fingerprint }] : [], rowCount: row ? 1 : 0 };
          }
          case "ai_fabric.reserve.lock_account": {
            const row = pool.state.accounts.find(item => item.principal_id === a && item.period_key === b);
            return { rows: row ? [clone(row)] : [], rowCount: row ? 1 : 0 };
          }
          case "ai_fabric.reserve.insert": {
            const exists = pool.state.reservations.some(item => item.principal_id === b && item.client_request_id === e);
            if (exists) return { rows: [], rowCount: 0 };
            const row = {
              reservation_id: a, principal_id: b, period_key: c, request_id: d,
              client_request_id: e, request_fingerprint: f, reserved_micros: String(g),
              actual_micros: null, state: "reserved", last_outcome: "reserved",
              created_at: h, updated_at: h, expires_at: i
            };
            pool.state.reservations.push(row);
            return { rows: [{ reservation_id: a }], rowCount: 1 };
          }
          case "ai_fabric.reserve.increment": {
            const row = pool.state.accounts.find(item => item.principal_id === a && item.period_key === b);
            if (!row) return { rows: [], rowCount: 0 };
            const next = BigInt(row.reserved_micros) + BigInt(c);
            if (BigInt(row.spent_micros) + next > BigInt(row.budget_limit_micros)) return { rows: [], rowCount: 0 };
            row.reserved_micros = next.toString();
            row.updated_at = d;
            return { rows: [{ principal_id: a }], rowCount: 1 };
          }
          case "ai_fabric.settle.find_identity": {
            const row = pool.state.reservations.find(item => item.reservation_id === a);
            return { rows: row ? [{ principal_id: row.principal_id, period_key: row.period_key }] : [], rowCount: row ? 1 : 0 };
          }
          case "ai_fabric.settle.lock_account": {
            const row = pool.state.accounts.find(item => item.principal_id === a && item.period_key === b);
            return { rows: row ? [{ principal_id: row.principal_id }] : [], rowCount: row ? 1 : 0 };
          }
          case "ai_fabric.settle.lock_reservation": {
            const row = pool.state.reservations.find(item => item.reservation_id === a);
            return { rows: row ? [clone(row)] : [], rowCount: row ? 1 : 0 };
          }
          case "ai_fabric.settle.mark_pending": {
            const row = pool.state.reservations.find(item => item.reservation_id === a);
            if (!row) return { rows: [], rowCount: 0 };
            row.state = "pending_reconciliation";
            row.last_outcome = b;
            row.updated_at = c;
            return { rows: [], rowCount: 1 };
          }
          case "ai_fabric.settle.move_to_spent": {
            const row = pool.state.accounts.find(item => item.principal_id === a && item.period_key === b);
            if (!row || BigInt(row.reserved_micros) < BigInt(c)) return { rows: [], rowCount: 0 };
            row.reserved_micros = (BigInt(row.reserved_micros) - BigInt(c)).toString();
            row.spent_micros = (BigInt(row.spent_micros) + BigInt(d)).toString();
            row.updated_at = e;
            return { rows: [{ principal_id: a }], rowCount: 1 };
          }
          case "ai_fabric.settle.mark_terminal": {
            const row = pool.state.reservations.find(item => item.reservation_id === e);
            if (!row) return { rows: [], rowCount: 0 };
            row.actual_micros = String(a);
            row.state = b;
            row.last_outcome = c;
            row.updated_at = d;
            return { rows: [], rowCount: 1 };
          }
          case "ai_fabric.expire.mark_pending": {
            const expired = pool.state.reservations.filter(item => item.state === "reserved" && item.expires_at <= a);
            for (const row of expired) {
              row.state = "pending_reconciliation";
              row.last_outcome = "expired_unknown";
              row.updated_at = a;
            }
            return { rows: expired.map(row => ({ reservation_id: row.reservation_id })), rowCount: expired.length };
          }
          default:
            throw new Error("Unexpected SQL in fake PostgreSQL pool: " + text);
        }
      },
      release() {
        if (unlock) {
          if (snapshot) pool.state = snapshot;
          snapshot = null;
          unlock();
          unlock = null;
        }
      }
    };
  }
}

let now = new Date("2026-11-28T15:00:00.000Z");
const pool = new FakePgPool();
let idCounter = 0;
const store = createPostgresBudgetStore({
  pool,
  clock: () => now,
  uuid: () => [UUID_A, UUID_B, UUID_C, "44444444-4444-4444-8444-444444444444"][idCounter++],
  reservationTtlMs: 60_000
});

const base = {
  principalId: USER,
  requestId: UUID_A,
  clientRequestId: UUID_A,
  requestFingerprint: HASH_A,
  amountUsd: 0.4,
  ceilingUsd: 1
};

const first = await store.reserveBudget(base);
assert.equal(first.reserved, true);
assert.equal(pool.state.accounts[0].reserved_micros, "400000");
assert.deepEqual(await store.reserveBudget(base), { reserved: false, reason: "duplicate_request" });
assert.deepEqual(await store.reserveBudget({ ...base, requestFingerprint: HASH_B }), { reserved: false, reason: "idempotency_key_reused" });
assert.equal(pool.state.reservations.length, 1);

const concurrentPool = new FakePgPool();
const concurrentStore = createPostgresBudgetStore({ pool: concurrentPool, clock: () => now, uuid: () => UUID_B });
const concurrentInput = { ...base, clientRequestId: UUID_B, requestFingerprint: HASH_A };
const concurrent = await Promise.all([
  concurrentStore.reserveBudget(concurrentInput),
  concurrentStore.reserveBudget(concurrentInput)
]);
assert.equal(concurrent.filter(result => result.reserved).length, 1);
assert.equal(concurrent.filter(result => result.reason === "duplicate_request").length, 1);
assert.equal(concurrentPool.state.reservations.length, 1);
assert.equal(concurrentPool.state.accounts[0].reserved_micros, "400000");

const overBudget = await store.reserveBudget({
  ...base, requestId: UUID_B, clientRequestId: UUID_B, requestFingerprint: HASH_B, amountUsd: 0.7
});
assert.deepEqual(overBudget, { reserved: false, reason: "budget_exceeded" });
assert.equal(pool.state.reservations.length, 1, "failed reservations must roll back their idempotency claim");

const settled = await store.settleBudget({
  reservationId: first.reservationId, requestId: UUID_A, actualCostUsd: 0.25, outcome: "completed"
});
assert.equal(settled.settled, true);
assert.equal(settled.budgetState, "settled");
assert.equal(pool.state.accounts[0].reserved_micros, "0");
assert.equal(pool.state.accounts[0].spent_micros, "250000");

const repeatedSettlement = await store.settleBudget({
  reservationId: first.reservationId, requestId: UUID_A, actualCostUsd: 0.25, outcome: "completed"
});
assert.equal(repeatedSettlement.alreadySettled, true);
assert.equal(pool.state.accounts[0].spent_micros, "250000");
await assert.rejects(
  store.settleBudget({ reservationId: first.reservationId, requestId: UUID_A, actualCostUsd: 0.3, outcome: "completed" }),
  error => error.code === "settlement_conflict"
);

const pending = await store.reserveBudget({
  ...base, requestId: UUID_C, clientRequestId: UUID_C, requestFingerprint: HASH_B, amountUsd: 0.2
});
assert.equal(pending.reserved, true);
const pendingResult = await store.settleBudget({
  reservationId: pending.reservationId, requestId: UUID_C, actualCostUsd: null, outcome: "unknown"
});
assert.equal(pendingResult.budgetState, "pending_reconciliation");
assert.equal(pool.state.accounts[0].reserved_micros, "200000", "unknown charges must remain reserved");

now = new Date("2026-11-28T15:02:00.000Z");
const expired = await store.markExpiredReservations();
assert.equal(expired.markedPendingReconciliation, 0, "already pending reservations remain held without being re-released");

const lateReconciliation = await store.settleBudget({
  reservationId: pending.reservationId, requestId: UUID_C, actualCostUsd: 0.1, outcome: "completed"
});
assert.equal(lateReconciliation.budgetState, "settled");
assert.equal(pool.state.accounts[0].reserved_micros, "0");
assert.equal(pool.state.accounts[0].spent_micros, "350000");

const expiringPool = new FakePgPool();
const expiringStore = createPostgresBudgetStore({
  pool: expiringPool, clock: () => now,
  uuid: () => "55555555-5555-4555-8555-555555555555", reservationTtlMs: 60_000
});
const expiring = await expiringStore.reserveBudget({
  ...base, requestId: UUID_C, clientRequestId: "55555555-5555-4555-8555-555555555555", amountUsd: 0.3
});
assert.equal(expiring.reserved, true);
now = new Date("2026-11-28T15:04:00.000Z");
const marked = await expiringStore.markExpiredReservations();
assert.equal(marked.markedPendingReconciliation, 1);
assert.equal(expiringPool.state.accounts[0].reserved_micros, "300000", "expiry must never release an uncertain upstream charge");

const overrunPool = new FakePgPool();
const overrunStore = createPostgresBudgetStore({
  pool: overrunPool, clock: () => now, uuid: () => "66666666-6666-4666-8666-666666666666"
});
const overrun = await overrunStore.reserveBudget({
  ...base, principalId: USER, requestId: UUID_B, clientRequestId: "66666666-6666-4666-8666-666666666666", amountUsd: 0.1
});
const overrunResult = await overrunStore.settleBudget({
  reservationId: overrun.reservationId, requestId: UUID_B, actualCostUsd: 0.15, outcome: "overrun"
});
assert.equal(overrunResult.budgetState, "overrun");
assert.equal(overrunPool.state.accounts[0].reserved_micros, "0");
assert.equal(overrunPool.state.accounts[0].spent_micros, "150000");

const missingPool = new FakePgPool();
missingPool.state.accounts = [];
const missingStore = createPostgresBudgetStore({ pool: missingPool, clock: () => now });
await assert.rejects(
  missingStore.reserveBudget({ ...base, principalId: USER, requestId: UUID_A, clientRequestId: UUID_A }),
  error => error.code === "budget_account_not_configured"
);
assert.throws(() => createPostgresBudgetStore({ pool, reservationTtlMs: 1000 }), error => error.code === "invalid_configuration");

console.log("POSTGRES BUDGET STORE TESTS PASSED — transactional reservation, monthly cap, idempotency race, rollback, exact micro-USD accounting, terminal settlement, unknown-charge hold, late reconciliation, expiry handling and overrun accounting.");

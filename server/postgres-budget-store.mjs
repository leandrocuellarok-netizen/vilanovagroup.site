import { randomUUID } from "node:crypto";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FINGERPRINT_PATTERN = /^[a-f0-9]{64}$/i;
const OUTCOMES = new Set([
  "completed", "quality_rejected", "unknown", "pending_reconciliation",
  "invalid_provider_response", "overrun"
]);

export class BudgetStoreError extends Error {
  constructor(message, code = "budget_store_error") {
    super(message);
    this.name = "BudgetStoreError";
    this.code = code;
  }
}

function assertText(value, label, maxLength = 255) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new BudgetStoreError(`Invalid ${label}`, "invalid_input");
  }
  return value;
}

function asDate(clock) {
  const value = clock();
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new BudgetStoreError("Invalid budget-store clock", "invalid_clock");
  return date;
}

// Round reservations upward to micro-USD so floating-point conversion never under-reserves.
function toMicros(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER / 1_000_000) {
    throw new BudgetStoreError(`Invalid ${label}`, "invalid_input");
  }
  return BigInt(Math.ceil(value * 1_000_000 - 1e-9));
}

function toSafeBigInt(value, label) {
  try {
    const parsed = BigInt(value);
    if (parsed < 0n) throw new Error("negative");
    return parsed;
  } catch {
    throw new BudgetStoreError(`Invalid database value: ${label}`, "invalid_database_value");
  }
}

function periodKey(date) {
  return date.toISOString().slice(0, 7);
}

async function inTransaction(pool, work) {
  if (!pool || typeof pool.connect !== "function") {
    throw new BudgetStoreError("A PostgreSQL-compatible pool is required", "pool_unavailable");
  }
  const client = await pool.connect();
  let began = false;
  try {
    await client.query("BEGIN");
    began = true;
    const result = await work(client);
    await client.query("COMMIT");
    began = false;
    return result;
  } catch (error) {
    if (began) {
      try { await client.query("ROLLBACK"); } catch { /* Preserve the original failure. */ }
    }
    throw error;
  } finally {
    client.release?.();
  }
}

function duplicateReason(existing, fingerprint) {
  return existing.request_fingerprint === fingerprint ? "duplicate_request" : "idempotency_key_reused";
}

export function createPostgresBudgetStore({
  pool,
  clock = () => new Date(),
  uuid = randomUUID,
  reservationTtlMs = 15 * 60 * 1000
} = {}) {
  if (!Number.isSafeInteger(reservationTtlMs) || reservationTtlMs < 60_000 || reservationTtlMs > 86_400_000) {
    throw new BudgetStoreError("Reservation TTL must be between one minute and 24 hours", "invalid_configuration");
  }

  async function reserveBudget({
    principalId, requestId, clientRequestId, requestFingerprint, amountUsd, ceilingUsd
  }) {
    principalId = assertText(principalId, "principal id");
    if (typeof requestId !== "string" || !UUID_PATTERN.test(requestId)) throw new BudgetStoreError("Invalid request id", "invalid_input");
    if (typeof clientRequestId !== "string" || !UUID_PATTERN.test(clientRequestId)) throw new BudgetStoreError("Invalid client request id", "invalid_input");
    if (typeof requestFingerprint !== "string" || !FINGERPRINT_PATTERN.test(requestFingerprint)) throw new BudgetStoreError("Invalid request fingerprint", "invalid_input");

    const amountMicros = toMicros(amountUsd, "reservation amount");
    const ceilingMicros = toMicros(ceilingUsd, "request ceiling");
    if (ceilingMicros <= 0n || amountMicros > ceilingMicros) return { reserved: false, reason: "budget_exceeded" };

    const now = asDate(clock);
    const expiresAt = new Date(now.getTime() + reservationTtlMs);
    const month = periodKey(now);
    const reservationId = uuid();
    if (typeof reservationId !== "string" || !UUID_PATTERN.test(reservationId)) {
      throw new BudgetStoreError("Reservation id generator returned an invalid UUID", "invalid_configuration");
    }

    try {
      return await inTransaction(pool, async client => {
        const prior = await client.query(
          `/* ai_fabric.reserve.find_existing */
           SELECT reservation_id, request_fingerprint
           FROM ai_fabric_budget_reservations
           WHERE principal_id = $1 AND client_request_id = $2`,
          [principalId, clientRequestId]
        );
        if (prior.rows[0]) return { reserved: false, reason: duplicateReason(prior.rows[0], requestFingerprint) };

        const account = await client.query(
          `/* ai_fabric.reserve.lock_account */
           SELECT budget_limit_micros, reserved_micros, spent_micros
           FROM ai_fabric_budget_accounts
           WHERE principal_id = $1 AND period_key = $2
           FOR UPDATE`,
          [principalId, month]
        );
        if (!account.rows[0]) {
          throw new BudgetStoreError("No budget account is configured for this principal and month", "budget_account_not_configured");
        }

        const inserted = await client.query(
          `/* ai_fabric.reserve.insert */
           INSERT INTO ai_fabric_budget_reservations (
             reservation_id, principal_id, period_key, request_id, client_request_id,
             request_fingerprint, reserved_micros, state, last_outcome,
             created_at, updated_at, expires_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'reserved', 'reserved', $8, $8, $9)
           ON CONFLICT (principal_id, client_request_id) DO NOTHING
           RETURNING reservation_id`,
          [reservationId, principalId, month, requestId, clientRequestId, requestFingerprint, amountMicros.toString(), now.toISOString(), expiresAt.toISOString()]
        );

        if (!inserted.rows[0]) {
          const raced = await client.query(
            `/* ai_fabric.reserve.find_existing_after_conflict */
             SELECT reservation_id, request_fingerprint
             FROM ai_fabric_budget_reservations
             WHERE principal_id = $1 AND client_request_id = $2`,
            [principalId, clientRequestId]
          );
          if (!raced.rows[0]) throw new BudgetStoreError("Idempotency conflict could not be resolved", "idempotency_race_unresolved");
          return { reserved: false, reason: duplicateReason(raced.rows[0], requestFingerprint) };
        }

        const updated = await client.query(
          `/* ai_fabric.reserve.increment */
           UPDATE ai_fabric_budget_accounts
           SET reserved_micros = reserved_micros + $3, updated_at = $4
           WHERE principal_id = $1 AND period_key = $2
             AND spent_micros + reserved_micros + $3 <= budget_limit_micros
           RETURNING principal_id`,
          [principalId, month, amountMicros.toString(), now.toISOString()]
        );
        if (!updated.rows[0]) throw new BudgetStoreError("Monthly budget would be exceeded", "budget_exceeded");
        return { reserved: true, reservationId };
      });
    } catch (error) {
      if (error instanceof BudgetStoreError && error.code === "budget_exceeded") {
        return { reserved: false, reason: "budget_exceeded" };
      }
      throw error;
    }
  }

  async function settleBudget({ reservationId, requestId, actualCostUsd, outcome }) {
    if (typeof reservationId !== "string" || !UUID_PATTERN.test(reservationId)) throw new BudgetStoreError("Invalid reservation id", "invalid_input");
    if (typeof requestId !== "string" || !UUID_PATTERN.test(requestId)) throw new BudgetStoreError("Invalid request id", "invalid_input");
    if (!OUTCOMES.has(outcome)) throw new BudgetStoreError("Unsupported settlement outcome", "invalid_input");
    const actualMicros = actualCostUsd === null ? null : toMicros(actualCostUsd, "actual cost");
    const now = asDate(clock).toISOString();

    return inTransaction(pool, async client => {
      const identity = await client.query(
        `/* ai_fabric.settle.find_identity */
         SELECT principal_id, period_key
         FROM ai_fabric_budget_reservations
         WHERE reservation_id = $1`,
        [reservationId]
      );
      if (!identity.rows[0]) throw new BudgetStoreError("Reservation does not exist", "reservation_not_found");

      const { principal_id: principalId, period_key: month } = identity.rows[0];
      const account = await client.query(
        `/* ai_fabric.settle.lock_account */
         SELECT principal_id
         FROM ai_fabric_budget_accounts
         WHERE principal_id = $1 AND period_key = $2
         FOR UPDATE`,
        [principalId, month]
      );
      if (!account.rows[0]) throw new BudgetStoreError("Reservation budget account is missing", "budget_account_missing");

      const selected = await client.query(
        `/* ai_fabric.settle.lock_reservation */
         SELECT reservation_id, request_id, reserved_micros, actual_micros, state
         FROM ai_fabric_budget_reservations
         WHERE reservation_id = $1
         FOR UPDATE`,
        [reservationId]
      );
      const reservation = selected.rows[0];
      if (!reservation) throw new BudgetStoreError("Reservation disappeared during settlement", "reservation_not_found");
      if (reservation.request_id !== requestId) throw new BudgetStoreError("Request id does not match reservation", "reservation_request_mismatch");

      const reservedMicros = toSafeBigInt(reservation.reserved_micros, "reserved_micros");
      if (reservation.state === "settled" || reservation.state === "overrun") {
        if (actualMicros === null || toSafeBigInt(reservation.actual_micros, "actual_micros") !== actualMicros) {
          throw new BudgetStoreError("A terminal settlement cannot be changed", "settlement_conflict");
        }
        return { settled: true, budgetState: reservation.state, alreadySettled: true };
      }
      if (reservation.state !== "reserved" && reservation.state !== "pending_reconciliation") {
        throw new BudgetStoreError("Reservation is not settleable", "invalid_reservation_state");
      }

      if (actualMicros === null) {
        await client.query(
          `/* ai_fabric.settle.mark_pending */
           UPDATE ai_fabric_budget_reservations
           SET state = 'pending_reconciliation', last_outcome = $2, updated_at = $3
           WHERE reservation_id = $1`,
          [reservationId, outcome, now]
        );
        return { settled: true, budgetState: "pending_reconciliation" };
      }

      const moved = await client.query(
        `/* ai_fabric.settle.move_to_spent */
         UPDATE ai_fabric_budget_accounts
         SET reserved_micros = reserved_micros - $3,
             spent_micros = spent_micros + $4,
             updated_at = $5
         WHERE principal_id = $1 AND period_key = $2 AND reserved_micros >= $3
         RETURNING principal_id`,
        [principalId, month, reservedMicros.toString(), actualMicros.toString(), now]
      );
      if (!moved.rows[0]) throw new BudgetStoreError("Reserved balance is inconsistent", "reserved_balance_invariant_failed");

      const state = actualMicros > reservedMicros ? "overrun" : "settled";
      await client.query(
        `/* ai_fabric.settle.mark_terminal */
         UPDATE ai_fabric_budget_reservations
         SET actual_micros = $1, state = $2, last_outcome = $3, updated_at = $4
         WHERE reservation_id = $5`,
        [actualMicros.toString(), state, outcome, now, reservationId]
      );
      return { settled: true, budgetState: state, alreadySettled: false };
    });
  }

  async function markExpiredReservations() {
    const now = asDate(clock).toISOString();
    return inTransaction(pool, async client => {
      const result = await client.query(
        `/* ai_fabric.expire.mark_pending */
         UPDATE ai_fabric_budget_reservations
         SET state = 'pending_reconciliation', last_outcome = 'expired_unknown', updated_at = $1
         WHERE state = 'reserved' AND expires_at <= $1
         RETURNING reservation_id`,
        [now]
      );
      return {
        markedPendingReconciliation: result.rows.length,
        reservationIds: result.rows.map(row => row.reservation_id)
      };
    });
  }

  return Object.freeze({ reserveBudget, settleBudget, markExpiredReservations });
}

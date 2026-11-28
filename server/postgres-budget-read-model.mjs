const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export class BudgetReadModelError extends Error {
  constructor(message, code = "budget_read_model_error") {
    super(message);
    this.name = "BudgetReadModelError";
    this.code = code;
  }
}

function assertPrincipalId(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 255) {
    throw new BudgetReadModelError("Invalid principal id", "invalid_input");
  }
  return value;
}

function asDate(clock) {
  const value = clock();
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new BudgetReadModelError("Invalid budget read-model clock", "invalid_clock");
  }
  return date;
}

function parseMicros(value, label) {
  try {
    const parsed = BigInt(value);
    if (parsed < 0n) throw new Error("negative");
    return parsed;
  } catch {
    throw new BudgetReadModelError(`Invalid database value: ${label}`, "invalid_database_value");
  }
}

function isoDate(value, label) {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new BudgetReadModelError(`Invalid database timestamp: ${label}`, "invalid_database_value");
  }
  return date.toISOString();
}

export function createPostgresBudgetReadModel({ pool, clock = () => new Date() } = {}) {
  if (!pool || typeof pool.query !== "function") {
    throw new BudgetReadModelError("A PostgreSQL-compatible query pool is required", "pool_unavailable");
  }

  async function getAccountSummary({ principalId, periodKey } = {}) {
    principalId = assertPrincipalId(principalId);
    const now = asDate(clock);
    const period = periodKey === undefined ? now.toISOString().slice(0, 7) : periodKey;
    if (typeof period !== "string" || !MONTH_PATTERN.test(period)) {
      throw new BudgetReadModelError("Invalid UTC budget period", "invalid_input");
    }

    const result = await pool.query(
      `/* ai_fabric.read.account_summary */
       SELECT budget_limit_micros::text AS budget_limit_micros,
              reserved_micros::text AS reserved_micros,
              spent_micros::text AS spent_micros,
              updated_at
       FROM ai_fabric_budget_accounts
       WHERE principal_id = $1 AND period_key = $2`,
      [principalId, period]
    );
    const row = result?.rows?.[0];
    if (!row) return null;

    const budget = parseMicros(row.budget_limit_micros, "budget_limit_micros");
    const reserved = parseMicros(row.reserved_micros, "reserved_micros");
    const spent = parseMicros(row.spent_micros, "spent_micros");
    const available = budget - reserved - spent;

    return Object.freeze({
      principalId,
      periodKey: period,
      budgetLimitMicros: budget.toString(),
      reservedMicros: reserved.toString(),
      spentMicros: spent.toString(),
      availableMicros: available.toString(),
      remainingMicros: (available > 0n ? available : 0n).toString(),
      overLimitMicros: (available < 0n ? -available : 0n).toString(),
      updatedAt: isoDate(row.updated_at, "updated_at")
    });
  }

  async function listPendingReconciliations({
    principalId,
    olderThanMs = 0,
    limit = 50
  } = {}) {
    principalId = assertPrincipalId(principalId);
    if (!Number.isSafeInteger(olderThanMs) || olderThanMs < 0 || olderThanMs > 365 * 24 * 60 * 60 * 1000) {
      throw new BudgetReadModelError("olderThanMs must be between zero and 365 days", "invalid_input");
    }
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      throw new BudgetReadModelError("limit must be between 1 and 100", "invalid_input");
    }

    const now = asDate(clock);
    const cutoff = new Date(now.getTime() - olderThanMs);
    const result = await pool.query(
      `/* ai_fabric.read.pending_reconciliations */
       SELECT reservation_id, request_id, period_key,
              reserved_micros::text AS reserved_micros,
              created_at, updated_at, expires_at, last_outcome
       FROM ai_fabric_budget_reservations
       WHERE principal_id = $1
         AND state = 'pending_reconciliation'
         AND updated_at <= $2
       ORDER BY updated_at ASC, reservation_id ASC
       LIMIT $3`,
      [principalId, cutoff.toISOString(), limit]
    );

    return (result?.rows || []).map(row => {
      const updatedAt = isoDate(row.updated_at, "updated_at");
      const createdAt = isoDate(row.created_at, "created_at");
      const expiresAt = isoDate(row.expires_at, "expires_at");
      return Object.freeze({
        reservationId: row.reservation_id,
        requestId: row.request_id,
        periodKey: row.period_key,
        reservedMicros: parseMicros(row.reserved_micros, "reserved_micros").toString(),
        createdAt,
        updatedAt,
        expiresAt,
        ageMs: Math.max(0, now.getTime() - Date.parse(updatedAt)),
        lastOutcome: row.last_outcome
      });
    });
  }

  return Object.freeze({ getAccountSummary, listPendingReconciliations });
}

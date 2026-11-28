-- VILANOVA AI FABRIC — transactional monthly budget ledger.
-- Apply only after an operator has approved the database and retention policy.
-- No user budget rows are seeded by this migration.

CREATE TABLE IF NOT EXISTS ai_fabric_budget_accounts (
  principal_id TEXT NOT NULL,
  period_key CHAR(7) NOT NULL CHECK (period_key ~ '^[0-9]{4}-[0-9]{2}$'),
  budget_limit_micros BIGINT NOT NULL CHECK (budget_limit_micros > 0),
  reserved_micros BIGINT NOT NULL DEFAULT 0 CHECK (reserved_micros >= 0),
  spent_micros BIGINT NOT NULL DEFAULT 0 CHECK (spent_micros >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (principal_id, period_key)
);

CREATE TABLE IF NOT EXISTS ai_fabric_budget_reservations (
  reservation_id UUID PRIMARY KEY,
  principal_id TEXT NOT NULL,
  period_key CHAR(7) NOT NULL,
  request_id UUID NOT NULL,
  client_request_id UUID NOT NULL,
  request_fingerprint CHAR(64) NOT NULL CHECK (request_fingerprint ~ '^[a-f0-9]{64}$'),
  reserved_micros BIGINT NOT NULL CHECK (reserved_micros >= 0),
  actual_micros BIGINT CHECK (actual_micros >= 0),
  state TEXT NOT NULL CHECK (state IN ('reserved', 'pending_reconciliation', 'settled', 'overrun')),
  last_outcome TEXT NOT NULL CHECK (last_outcome IN (
    'reserved', 'completed', 'quality_rejected', 'unknown',
    'pending_reconciliation', 'invalid_provider_response', 'overrun', 'expired_unknown'
  )),
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT ai_fabric_budget_reservations_account_fk
    FOREIGN KEY (principal_id, period_key)
    REFERENCES ai_fabric_budget_accounts (principal_id, period_key),
  CONSTRAINT ai_fabric_budget_reservations_idempotency_uq
    UNIQUE (principal_id, client_request_id)
);

CREATE INDEX IF NOT EXISTS ai_fabric_budget_reservations_expiry_idx
  ON ai_fabric_budget_reservations (expires_at)
  WHERE state = 'reserved';

CREATE INDEX IF NOT EXISTS ai_fabric_budget_reservations_reconciliation_idx
  ON ai_fabric_budget_reservations (updated_at)
  WHERE state = 'pending_reconciliation';

-- Provision monthly limits through a reviewed administrative process.
-- Amounts are integer micro-USD: USD 1.00 = 1,000,000.
-- Never create or increase a budget automatically from a browser request.

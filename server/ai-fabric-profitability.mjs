const PERIOD_PATTERN = /^(\\d{4})-(0[1-9]|1[0-2])$/;
const INTEGER_PATTERN = /^(0|[1-9]\\d*)$/;

export class ProfitabilityError extends Error {
  constructor(message, code = "profitability_error") {
    super(message);
    this.name = "ProfitabilityError";
    this.code = code;
  }
}

function assertPeriod(value) {
  if (typeof value !== "string" || !PERIOD_PATTERN.test(value)) {
    throw new ProfitabilityError("periodKey must use YYYY-MM", "invalid_input");
  }
  return value;
}

function assertTimestamp(value) {
  const date = new Date(value);
  if (typeof value !== "string" || !Number.isFinite(date.getTime())) {
    throw new ProfitabilityError("asOf must be a valid ISO timestamp", "invalid_input");
  }
  return date.toISOString();
}

function parseMicros(value, label) {
  if (typeof value !== "string" || !INTEGER_PATTERN.test(value)) {
    throw new ProfitabilityError(`${label} must be a non-negative integer micro-USD string`, "invalid_input");
  }
  return BigInt(value);
}

function assertSourceRef(value, label) {
  if (typeof value !== "string" || !value.trim() || value.length > 300) {
    throw new ProfitabilityError(`${label} sourceRef is required`, "invalid_input");
  }
  return value.trim();
}

function assertStatus(value, label) {
  if (!value || (value.status !== "verified" && value.status !== "unavailable")) {
    throw new ProfitabilityError(`${label} status must be verified or unavailable`, "invalid_input");
  }
  return value;
}

function ratioBasisPoints(numerator, denominator) {
  if (denominator === 0n) return null;
  return ((numerator * 10_000n) / denominator).toString();
}

function freeze(value) {
  return Object.freeze(value);
}

/**
 * Build a server-side profitability snapshot from explicitly sourced ledger,
 * billing and activity records. Missing sources remain unavailable; they are
 * never converted into zero-valued business results.
 */
export function buildAiFabricProfitabilitySnapshot({
  periodKey,
  asOf,
  ledger,
  revenue,
  activity
} = {}) {
  periodKey = assertPeriod(periodKey);
  asOf = assertTimestamp(asOf);
  ledger = assertStatus(ledger, "ledger");
  revenue = assertStatus(revenue, "revenue");
  activity = assertStatus(activity, "activity");

  let costs = null;
  if (ledger.status === "verified") {
    const budgetLimit = parseMicros(ledger.budgetLimitMicros, "budgetLimitMicros");
    const reserved = parseMicros(ledger.reservedProviderCostMicros, "reservedProviderCostMicros");
    const settled = parseMicros(ledger.settledProviderCostMicros, "settledProviderCostMicros");
    if (budgetLimit === 0n) {
      throw new ProfitabilityError("budgetLimitMicros must be greater than zero", "invalid_input");
    }
    costs = freeze({
      budgetLimitMicros: budgetLimit.toString(),
      reservedProviderCostMicros: reserved.toString(),
      settledProviderCostMicros: settled.toString(),
      committedProviderCostMicros: (reserved + settled).toString(),
      availableBudgetMicros: (budgetLimit - reserved - settled).toString(),
      sourceRef: assertSourceRef(ledger.sourceRef, "ledger")
    });
  }

  let recognizedRevenue = null;
  if (revenue.status === "verified") {
    const gross = parseMicros(revenue.grossRevenueMicros, "grossRevenueMicros");
    const refunds = parseMicros(revenue.refundsMicros, "refundsMicros");
    if (refunds > gross) {
      throw new ProfitabilityError("Refunds cannot exceed gross recognized revenue", "invalid_revenue");
    }
    recognizedRevenue = freeze({
      grossRevenueMicros: gross.toString(),
      refundsMicros: refunds.toString(),
      netRevenueMicros: (gross - refunds).toString(),
      sourceRef: assertSourceRef(revenue.sourceRef, "revenue")
    });
  }

  let verifiedActivity = null;
  if (activity.status === "verified") {
    const completed = activity.completedGenerations;
    const paid = activity.paidGenerations;
    if (!Number.isSafeInteger(completed) || completed < 0 ||
        !Number.isSafeInteger(paid) || paid < 0 || paid > completed) {
      throw new ProfitabilityError("Generation counts must be safe non-negative integers and paid cannot exceed completed", "invalid_activity");
    }
    verifiedActivity = freeze({
      completedGenerations: completed,
      paidGenerations: paid,
      sourceRef: assertSourceRef(activity.sourceRef, "activity")
    });
  }

  let contribution = null;
  if (costs && recognizedRevenue) {
    const netRevenue = BigInt(recognizedRevenue.netRevenueMicros);
    const settledCost = BigInt(costs.settledProviderCostMicros);
    const contributionMicros = netRevenue - settledCost;
    contribution = freeze({
      recognizedNetRevenueMicros: netRevenue.toString(),
      settledProviderCostMicros: settledCost.toString(),
      contributionBeforeOverheadMicros: contributionMicros.toString(),
      contributionMarginBasisPoints: ratioBasisPoints(contributionMicros, netRevenue)
    });
  }

  let unitEconomics = null;
  if (costs && verifiedActivity) {
    const completed = BigInt(verifiedActivity.completedGenerations);
    const paid = BigInt(verifiedActivity.paidGenerations);
    const settledCost = BigInt(costs.settledProviderCostMicros);
    const netRevenue = recognizedRevenue ? BigInt(recognizedRevenue.netRevenueMicros) : null;
    unitEconomics = freeze({
      completedGenerations: verifiedActivity.completedGenerations,
      paidGenerations: verifiedActivity.paidGenerations,
      averageSettledProviderCostPerCompletedGenerationMicros:
        completed > 0n ? (settledCost / completed).toString() : null,
      averageNetRevenuePerPaidGenerationMicros:
        netRevenue !== null && paid > 0n ? (netRevenue / paid).toString() : null,
      averageContributionPerPaidGenerationMicros:
        contribution && paid > 0n
          ? (BigInt(contribution.contributionBeforeOverheadMicros) / paid).toString()
          : null
    });
  }

  const warnings = [
    "Contribution before overhead is not net profit; it excludes labor, payment fees, taxes, hosting, sales costs and other overhead.",
    "Reserved provider amounts are committed exposure, not settled expense, and are excluded from contribution until reconciled.",
    "Averages use only the supplied period totals and verified generation counts; they are not cohort-adjusted."
  ];
  if (!costs) warnings.push("Provider costs are unavailable because no verified ledger snapshot was supplied.");
  if (!recognizedRevenue) warnings.push("Revenue is unavailable because no verified billing source was supplied; unavailable revenue is not treated as zero.");
  if (!verifiedActivity) warnings.push("Generation counts are unavailable because no verified activity source was supplied.");

  return freeze({
    periodKey,
    asOf,
    currency: "USD",
    availability: freeze({
      ledger: ledger.status,
      revenue: revenue.status,
      activity: activity.status
    }),
    costs,
    revenue: recognizedRevenue,
    contribution,
    unitEconomics,
    warnings: Object.freeze(warnings)
  });
}

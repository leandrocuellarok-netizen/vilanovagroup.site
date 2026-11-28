const INTEGER_PATTERN = /^(0|[1-9][0-9]*)$/;
const BASIS_POINTS = 10_000n;

export class PricingModelError extends Error {
  constructor(message, code = "pricing_model_error") {
    super(message);
    this.name = "PricingModelError";
    this.code = code;
  }
}

function parseMicros(value, label, { positive = false } = {}) {
  if (typeof value !== "string" || !INTEGER_PATTERN.test(value)) {
    throw new PricingModelError(`${label} must be a non-negative integer micro-USD string`, "invalid_input");
  }
  const parsed = BigInt(value);
  if (positive && parsed === 0n) {
    throw new PricingModelError(`${label} must be greater than zero`, "invalid_input");
  }
  return parsed;
}

function assertBasisPoints(value, label) {
  if (!Number.isSafeInteger(value) || value < 0 || value >= 10_000) {
    throw new PricingModelError(`${label} must be an integer from 0 to 9,999 basis points`, "invalid_input");
  }
  return BigInt(value);
}

function assertSourceRef(value, label) {
  if (typeof value !== "string" || !value.trim() || value.length > 300) {
    throw new PricingModelError(`${label} source reference is required`, "invalid_input");
  }
  return value.trim();
}

function ceilDiv(numerator, denominator) {
  return (numerator + denominator - 1n) / denominator;
}

function contributionAt(price, providerCost, fixedFee, percentageFeeBps) {
  const percentageFee = ceilDiv(price * percentageFeeBps, BASIS_POINTS);
  const processingFee = percentageFee + fixedFee;
  return {
    percentageFee,
    processingFee,
    contribution: price - providerCost - processingFee
  };
}

/**
 * Calculate the minimum illustrative per-generation price that reaches a
 * requested contribution margin after provider cost and payment processing.
 *
 * This is a pure calculation. It does not set a catalog price, create an
 * invoice, fetch fee schedules, include taxes or claim a market-clearing price.
 */
export function calculateAiFabricPriceFloor({
  providerCostMicros,
  providerCostSourceRef,
  paymentFeeRateBasisPoints,
  paymentFixedFeeMicros,
  paymentFeeSourceRef,
  targetContributionMarginBasisPoints,
  pricingPolicyRef
} = {}) {
  const providerCost = parseMicros(providerCostMicros, "providerCostMicros", { positive: true });
  const fixedFee = parseMicros(paymentFixedFeeMicros, "paymentFixedFeeMicros");
  const feeRate = assertBasisPoints(paymentFeeRateBasisPoints, "paymentFeeRateBasisPoints");
  const targetMargin = assertBasisPoints(targetContributionMarginBasisPoints, "targetContributionMarginBasisPoints");

  const denominator = BASIS_POINTS - feeRate - targetMargin;
  if (denominator <= 0n) {
    throw new PricingModelError(
      "Payment fee rate plus target contribution margin must remain below 10,000 basis points",
      "infeasible_margin"
    );
  }

  const providerRef = assertSourceRef(providerCostSourceRef, "provider cost");
  const paymentRef = assertSourceRef(paymentFeeSourceRef, "payment fee");
  const policyRef = assertSourceRef(pricingPolicyRef, "pricing policy");

  // The +1 micro-USD upper bound absorbs the ceiling applied to percentage fees.
  // Binary search then finds the exact lowest integer price satisfying the margin.
  let low = 1n;
  let high = ceilDiv((providerCost + fixedFee + 1n) * BASIS_POINTS, denominator);
  while (low < high) {
    const middle = (low + high) / 2n;
    const result = contributionAt(middle, providerCost, fixedFee, feeRate);
    if (result.contribution * BASIS_POINTS >= middle * targetMargin) high = middle;
    else low = middle + 1n;
  }

  const price = low;
  const result = contributionAt(price, providerCost, fixedFee, feeRate);
  const marginBps = (result.contribution * BASIS_POINTS) / price;
  const previous = price > 1n
    ? contributionAt(price - 1n, providerCost, fixedFee, feeRate).contribution * BASIS_POINTS >= (price - 1n) * targetMargin
    : false;

  if (previous || marginBps < targetMargin) {
    throw new PricingModelError("Unable to verify the minimum price floor", "calculation_invariant_failed");
  }

  return Object.freeze({
    currency: "USD",
    pricingStatus: "illustrative_floor_not_market_price",
    minimumPriceVerified: true,
    priceFloorMicros: price.toString(),
    providerCostMicros: providerCost.toString(),
    paymentFeeRateBasisPoints: Number(feeRate),
    paymentFixedFeeMicros: fixedFee.toString(),
    percentagePaymentFeeMicros: result.percentageFee.toString(),
    totalPaymentProcessingFeeMicros: result.processingFee.toString(),
    estimatedContributionMicros: result.contribution.toString(),
    targetContributionMarginBasisPoints: Number(targetMargin),
    estimatedContributionMarginBasisPoints: marginBps.toString(),
    sourceRefs: Object.freeze({
      providerCost: providerRef,
      paymentFeeSchedule: paymentRef,
      pricingPolicyAssumption: policyRef
    }),
    exclusions: Object.freeze([
      "Taxes and tax withholding",
      "Refunds, chargebacks and discounts",
      "Labor, support, hosting, storage and other overhead",
      "Foreign-exchange spread and settlement timing",
      "Marketplace or sales commissions not included in the supplied payment fee"
    ])
  });
}

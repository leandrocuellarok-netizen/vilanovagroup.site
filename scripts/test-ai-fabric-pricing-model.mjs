import assert from "node:assert/strict";
import {
  calculateAiFabricPriceFloor,
  PricingModelError
} from "../server/ai-fabric-pricing-model.mjs";

const base = {
  providerCostMicros: "100000",
  providerCostSourceRef: "provider-invoice:synthetic-case-01",
  paymentFeeRateBasisPoints: 300,
  paymentFixedFeeMicros: "30000",
  paymentFeeSourceRef: "processor-fee-schedule:synthetic-case-01",
  targetContributionMarginBasisPoints: 7000,
  pricingPolicyRef: "approved-assumption:synthetic-target-70pct"
};

const result = calculateAiFabricPriceFloor(base);
assert.deepEqual(result, {
  currency: "USD",
  pricingStatus: "illustrative_floor_not_market_price",
  minimumPriceVerified: true,
  priceFloorMicros: "481484",
  providerCostMicros: "100000",
  paymentFeeRateBasisPoints: 300,
  paymentFixedFeeMicros: "30000",
  percentagePaymentFeeMicros: "14445",
  totalPaymentProcessingFeeMicros: "44445",
  estimatedContributionMicros: "337039",
  targetContributionMarginBasisPoints: 7000,
  estimatedContributionMarginBasisPoints: "7000",
  sourceRefs: {
    providerCost: "provider-invoice:synthetic-case-01",
    paymentFeeSchedule: "processor-fee-schedule:synthetic-case-01",
    pricingPolicyAssumption: "approved-assumption:synthetic-target-70pct"
  },
  exclusions: [
    "Taxes and tax withholding",
    "Refunds, chargebacks and discounts",
    "Labor, support, hosting, storage and other overhead",
    "Foreign-exchange spread and settlement timing",
    "Marketplace or sales commissions not included in the supplied payment fee"
  ]
});
assert.equal(Object.isFrozen(result), true);
assert.equal(Object.isFrozen(result.sourceRefs), true);
assert.equal(Object.isFrozen(result.exclusions), true);

// The returned integer micro-USD price is the minimum, not merely a price that passes.
const previousPrice = BigInt(result.priceFloorMicros) - 1n;
const previousPercentFee = (previousPrice * 300n + 9999n) / 10000n;
const previousContribution = previousPrice - 100000n - 30000n - previousPercentFee;
assert.ok(previousContribution * 10000n < previousPrice * 7000n);

// No percentage payment fee: the floor is exact for a 50% target margin.
const noPercentageFee = calculateAiFabricPriceFloor({
  ...base,
  paymentFeeRateBasisPoints: 0,
  paymentFixedFeeMicros: "0",
  targetContributionMarginBasisPoints: 5000
});
assert.equal(noPercentageFee.priceFloorMicros, "200000");
assert.equal(noPercentageFee.estimatedContributionMicros, "100000");

// A 100% target margin is infeasible when provider cost is positive.
assert.throws(
  () => calculateAiFabricPriceFloor({ ...base, targetContributionMarginBasisPoints: 10000 }),
  error => error instanceof PricingModelError && error.code === "invalid_input"
);
assert.throws(
  () => calculateAiFabricPriceFloor({
    ...base,
    paymentFeeRateBasisPoints: 3000,
    targetContributionMarginBasisPoints: 7000
  }),
  error => error instanceof PricingModelError && error.code === "infeasible_margin"
);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, providerCostMicros: "0100" }), PricingModelError);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, providerCostMicros: "-1" }), PricingModelError);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, paymentFixedFeeMicros: "-1" }), PricingModelError);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, paymentFeeRateBasisPoints: 10000 }), PricingModelError);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, targetContributionMarginBasisPoints: -1 }), PricingModelError);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, providerCostSourceRef: " " }), PricingModelError);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, paymentFeeSourceRef: "" }), PricingModelError);
assert.throws(() => calculateAiFabricPriceFloor({ ...base, pricingPolicyRef: null }), PricingModelError);

console.log("AI FABRIC PRICING MODEL TESTS PASSED — exact minimum price, percentage-fee rounding, fixed fees, margin feasibility, provenance and invalid-input rejection.");

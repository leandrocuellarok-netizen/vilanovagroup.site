import assert from "node:assert/strict";
import {
  buildAiFabricProfitabilitySnapshot,
  ProfitabilityError
} from "../server/ai-fabric-profitability.mjs";

const base = {
  periodKey: "2026-11",
  asOf: "2026-11-28T18:00:00.000Z",
  ledger: {
    status: "verified",
    budgetLimitMicros: "2000000",
    reservedProviderCostMicros: "200000",
    settledProviderCostMicros: "400000",
    sourceRef: "budget-ledger:tenant-alpha:2026-11"
  },
  revenue: {
    status: "verified",
    grossRevenueMicros: "2000000",
    refundsMicros: "100000",
    sourceRef: "billing-export:batch-2026-11-28"
  },
  activity: {
    status: "verified",
    completedGenerations: 4,
    paidGenerations: 3,
    sourceRef: "usage-ledger:tenant-alpha:2026-11"
  }
};

const snapshot = buildAiFabricProfitabilitySnapshot(base);
assert.deepEqual(snapshot.costs, {
  budgetLimitMicros: "2000000",
  reservedProviderCostMicros: "200000",
  settledProviderCostMicros: "400000",
  committedProviderCostMicros: "600000",
  availableBudgetMicros: "1400000",
  sourceRef: "budget-ledger:tenant-alpha:2026-11"
});
assert.deepEqual(snapshot.revenue, {
  grossRevenueMicros: "2000000",
  refundsMicros: "100000",
  netRevenueMicros: "1900000",
  sourceRef: "billing-export:batch-2026-11-28"
});
assert.deepEqual(snapshot.contribution, {
  recognizedNetRevenueMicros: "1900000",
  settledProviderCostMicros: "400000",
  contributionBeforeOverheadMicros: "1500000",
  contributionMarginBasisPoints: "7894"
});
assert.deepEqual(snapshot.unitEconomics, {
  completedGenerations: 4,
  paidGenerations: 3,
  averageSettledProviderCostPerCompletedGenerationMicros: "100000",
  averageNetRevenuePerPaidGenerationMicros: "633333",
  averageContributionPerPaidGenerationMicros: "500000"
});
assert.equal(Object.isFrozen(snapshot), true);
assert.equal(Object.isFrozen(snapshot.costs), true);

// Missing billing data must not become an apparently verified zero-revenue month.
const noRevenue = buildAiFabricProfitabilitySnapshot({
  ...base,
  revenue: { status: "unavailable" }
});
assert.equal(noRevenue.revenue, null);
assert.equal(noRevenue.contribution, null);
assert.equal(noRevenue.availability.revenue, "unavailable");
assert.ok(noRevenue.warnings.some(item => item.includes("not treated as zero")));

// Costs remain visible when activity tracking is not connected; unit averages stay unavailable.
const noActivity = buildAiFabricProfitabilitySnapshot({
  ...base,
  activity: { status: "unavailable" }
});
assert.equal(noActivity.costs.settledProviderCostMicros, "400000");
assert.equal(noActivity.unitEconomics, null);

// Missing ledger data must not be fabricated as zero cost.
const noLedger = buildAiFabricProfitabilitySnapshot({
  ...base,
  ledger: { status: "unavailable" }
});
assert.equal(noLedger.costs, null);
assert.equal(noLedger.contribution, null);

// A loss is represented as a signed contribution and negative margin.
const loss = buildAiFabricProfitabilitySnapshot({
  ...base,
  revenue: {
    status: "verified",
    grossRevenueMicros: "500000",
    refundsMicros: "0",
    sourceRef: "billing-export:loss-case"
  },
  ledger: {
    ...base.ledger,
    settledProviderCostMicros: "750000"
  }
});
assert.equal(loss.contribution.contributionBeforeOverheadMicros, "-250000");
assert.equal(loss.contribution.contributionMarginBasisPoints, "-5000");

// Zero net revenue has no mathematically meaningful margin denominator.
const zeroRevenue = buildAiFabricProfitabilitySnapshot({
  ...base,
  revenue: {
    status: "verified",
    grossRevenueMicros: "100000",
    refundsMicros: "100000",
    sourceRef: "billing-export:zero-net"
  }
});
assert.equal(zeroRevenue.contribution.contributionBeforeOverheadMicros, "-400000");
assert.equal(zeroRevenue.contribution.contributionMarginBasisPoints, null);

// Empty activity produces null averages, not division-by-zero output.
const noGenerations = buildAiFabricProfitabilitySnapshot({
  ...base,
  activity: { ...base.activity, completedGenerations: 0, paidGenerations: 0 }
});
assert.equal(noGenerations.unitEconomics.averageSettledProviderCostPerCompletedGenerationMicros, null);
assert.equal(noGenerations.unitEconomics.averageNetRevenuePerPaidGenerationMicros, null);

assert.throws(() => buildAiFabricProfitabilitySnapshot({ ...base, periodKey: "2026-13" }), ProfitabilityError);
assert.throws(() => buildAiFabricProfitabilitySnapshot({ ...base, asOf: "not-a-date" }), ProfitabilityError);
assert.throws(() => buildAiFabricProfitabilitySnapshot({
  ...base,
  revenue: { ...base.revenue, refundsMicros: "2000001" }
}), error => error.code === "invalid_revenue");
assert.throws(() => buildAiFabricProfitabilitySnapshot({
  ...base,
  ledger: { ...base.ledger, budgetLimitMicros: "0" }
}), error => error.code === "invalid_input");
assert.throws(() => buildAiFabricProfitabilitySnapshot({
  ...base,
  ledger: { ...base.ledger, settledProviderCostMicros: "-1" }
}), error => error.code === "invalid_input");
assert.throws(() => buildAiFabricProfitabilitySnapshot({
  ...base,
  activity: { ...base.activity, paidGenerations: 5 }
}), error => error.code === "invalid_activity");
assert.throws(() => buildAiFabricProfitabilitySnapshot({
  ...base,
  revenue: { ...base.revenue, sourceRef: "" }
}), error => error.code === "invalid_input");

console.log("AI FABRIC PROFITABILITY TESTS PASSED — sourced revenue, refunds, exact micro-USD contribution, signed margin, unit economics, unavailable-source handling and validation.");

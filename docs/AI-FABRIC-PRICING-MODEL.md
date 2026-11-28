# AI FABRIC — Illustrative Price-Floor Model

**Status:** Pure calculation module with deterministic synthetic regression fixtures. No provider invoice, payment processor, billing system, catalog price or commercial offer is connected.  
**Review date:** 28 November 2026.

## Purpose

The price-floor model estimates the minimum per-generation USD price required to meet a chosen contribution-margin assumption after two variable costs:

- a verified AI provider cost per generation;
- a payment-processing percentage fee plus an optional fixed fee.

It is a planning calculation, not a recommendation to charge a particular price. It does not publish prices, create invoices, accept payments or contact customers.

## Formula

All monetary inputs are non-negative integer micro-USD strings (USD 1.00 = 1,000,000 micro-USD). Percentage values use basis points (10,000 basis points = 100%).

For a candidate price (P):

- percentage processing fee = ceiling((P × feeRate / 10,000));
- total processing fee = percentage fee + fixed fee;
- contribution = (P - providerCost - totalProcessingFee);
- contribution margin = contribution / (P).

The solver uses integer arithmetic and binary search to find the lowest whole-micro-USD price whose contribution margin meets or exceeds the target after percentage-fee rounding. It verifies that the immediately lower micro-USD price fails the target.

The target margin is a business-policy assumption, not a measured fact. Provider cost and payment fee schedule inputs must each include a source reference. The pricing policy assumption must also be traceable to an approved internal decision.

## Input contract

`calculateAiFabricPriceFloor({ ... })` requires:

- `providerCostMicros` and `providerCostSourceRef`;
- `paymentFeeRateBasisPoints`, `paymentFixedFeeMicros` and `paymentFeeSourceRef`;
- `targetContributionMarginBasisPoints`;
- `pricingPolicyRef`.

The sum of the payment percentage fee and target contribution margin must remain below 10,000 basis points. Inputs with missing provenance, negative amounts, non-integer monetary strings or invalid basis-point ranges are rejected.

## Output and limitations

The output is explicitly labelled `illustrative_floor_not_market_price`. It includes the calculated floor, estimated payment fee, contribution, achieved margin, source references and exclusions.

The model excludes taxes, withholding, refunds, chargebacks, discounts, labor, support, hosting, storage, foreign-exchange costs, settlement timing, marketplace fees and any sales commission not included in the supplied fee schedule. These must be added through separately sourced cost models before a commercial price is approved.

A period-level provider cost divided by a period-level generation count is not automatically a valid per-generation cost for every plan or category. The caller must supply a defensible unit cost from a matching tenant, model, task category and accounting period. Do not use synthetic fixtures as business data.

## Validation

Run `node scripts/test-ai-fabric-pricing-model.mjs`. Tests cover exact minimum-price calculation, percentage-fee ceiling behavior, fixed fees, infeasible margin combinations, provenance requirements and invalid input rejection.

No live billing, payment, tax or provider integration is present. The model does not create a product catalog or determine market willingness to pay.

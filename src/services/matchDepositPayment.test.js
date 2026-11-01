import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { depositRupeesToPaise } from "../utils/matchDepositAmount.js";
import {
  createOrganizerDepositOrderForAmount,
  createMatchCommitmentRazorpayOrder,
  createOrFetchMatchDepositRefund,
  mapProviderRefundStatus,
  verifyOrganizerDepositAtProvider,
} from "./matchDepositPayment.js";

test("organizer deposit of zero bypasses Razorpay completely", async () => {
  let calls = 0;
  const result = await createOrganizerDepositOrderForAmount({
    matchId: "m1", userId: "u1", depositRupees: 0,
    razorpay: { orders: { create: async () => { calls += 1; } } },
  });
  assert.equal(result.zeroDeposit, true);
  assert.equal(result.amount, 0);
  assert.equal(calls, 0);
});

for (const [rupees, expectedPaise] of [[20, 2000], [50, 5000], [100, 10000]]) {
  test(`organizer deposit ₹${rupees} creates exact ${expectedPaise}-paise provider order`, async () => {
    let request;
    const result = await createOrganizerDepositOrderForAmount({
      matchId: "m1", userId: "u1", depositRupees: rupees,
      razorpay: { orders: { create: async (value) => { request = value; return { id: "order-1" }; } } },
    });
    assert.equal(request.amount, expectedPaise);
    assert.equal("expire_by" in request, false);
    assert.equal(result.amount, expectedPaise);
    assert.equal(result.order.id, "order-1");
    assert.equal(request.notes.purpose, "organizer_match_deposit");
  });
}

test("weekly commitment payment remains a separate fixed ₹30 provider order", async () => {
  let request;
  await createMatchCommitmentRazorpayOrder({
    matchId: "m1", userId: "u1",
    razorpay: { orders: { create: async (value) => { request = value; return { id: "commitment-order" }; } } },
  });
  assert.equal(request.amount, 3000);
  assert.equal(request.notes.purpose, "match_commitment_deposit");
});

test("organizer deposit conversion rejects invalid amounts", () => {
  for (const amount of [-1, "", "abc", 10.001, Infinity]) {
    assert.throws(() => depositRupeesToPaise(amount), /INVALID_DEPOSIT_AMOUNT/);
  }
});

test("invalid signature and uncaptured payment never verify", async () => {
  const secret = "test-only-secret";
  const payment = { amount_paise: 5000, currency: "INR" };
  const razorpay = { payments: { fetch: async () => ({
    order_id: "order-1", amount: 5000, currency: "INR", status: "failed",
  }) } };
  await assert.rejects(
    verifyOrganizerDepositAtProvider({ payment, razorpayOrderId: "order-1", razorpayPaymentId: "pay-1", razorpaySignature: "bad", razorpay, secret }),
    /INVALID_SIGNATURE/,
  );
  const signature = crypto.createHmac("sha256", secret).update("order-1|pay-1").digest("hex");
  await assert.rejects(
    verifyOrganizerDepositAtProvider({ payment, razorpayOrderId: "order-1", razorpayPaymentId: "pay-1", razorpaySignature: signature, razorpay, secret }),
    /DEPOSIT_PAYMENT_NOT_CAPTURED_OR_AMOUNT_MISMATCH/,
  );
});

test("refund requests use full captured amount and retries fetch the existing refund", async () => {
  let created = 0;
  let fetched = 0;
  const razorpay = {
    payments: { refund: async (_id, args) => { created += 1; assert.equal(args.amount, 5000); return { id: "refund-1", status: "pending" }; } },
    refunds: { fetch: async (id) => { fetched += 1; return { id, status: "processed" }; } },
  };
  const payment = { match_id: "m1", user_id: "u1", amount_paise: 5000, razorpay_payment_id: "pay-1" };
  const first = await createOrFetchMatchDepositRefund({ razorpay, payment, reason: "organizer_rejection" });
  const retry = await createOrFetchMatchDepositRefund({ razorpay, payment: { ...payment, razorpay_refund_id: first.id }, reason: "organizer_rejection" });
  assert.equal(first.status, "pending");
  assert.equal(retry.status, "processed");
  assert.equal(created, 1);
  assert.equal(fetched, 1);
  assert.equal(mapProviderRefundStatus(retry.status), "refunded");
});

test("weekly commitment refunds use their own recorded ₹30 payment and reuse the provider refund on retry", async () => {
  let created = 0;
  let fetched = 0;
  const razorpay = {
    payments: { refund: async (_id, args) => { created += 1; assert.equal(args.amount, 3000); return { id: "commitment-refund", status: "pending" }; } },
    refunds: { fetch: async (id) => { fetched += 1; return { id, status: "processed" }; } },
  };
  const commitmentPayment = { match_id: "m1", user_id: "u1", amount_paise: 3000, razorpay_payment_id: "commitment-pay" };
  const first = await createOrFetchMatchDepositRefund({ razorpay, payment: commitmentPayment, reason: "organizer_removal" });
  const retry = await createOrFetchMatchDepositRefund({ razorpay, payment: { ...commitmentPayment, razorpay_refund_id: first.id }, reason: "organizer_removal" });
  assert.equal(first.status, "pending");
  assert.equal(mapProviderRefundStatus(retry.status), "refunded");
  assert.equal(created, 1);
  assert.equal(fetched, 1);
});

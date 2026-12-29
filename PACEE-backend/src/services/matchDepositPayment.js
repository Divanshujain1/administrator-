import crypto from "crypto";
import { sql } from "../config/db.js";
import { getRazorpayClient } from "../config/razorpay.js";
import { depositRupeesToPaise } from "../utils/matchDepositAmount.js";

export const createMatchDepositRazorpayOrder = async ({ matchId, userId, amountPaise, razorpay }) => {
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    throw new Error("INVALID_DEPOSIT_AMOUNT");
  }
  return razorpay.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: `match_deposit_${matchId}_${userId}`.slice(0, 40),
    notes: { purpose: "organizer_match_deposit", matchId, userId: String(userId) },
  });
};

export const createOrganizerDepositOrderForAmount = async ({ matchId, userId, depositRupees, razorpay }) => {
  const amountPaise = depositRupeesToPaise(depositRupees);
  if (amountPaise === 0) return { zeroDeposit: true, amount: 0, currency: "INR" };
  const order = await createMatchDepositRazorpayOrder({ matchId, userId, amountPaise, razorpay });
  return { zeroDeposit: false, order, amount: amountPaise, currency: "INR" };
};

export const createMatchCommitmentRazorpayOrder = ({ matchId, userId, razorpay }) =>
  razorpay.orders.create({
    amount: 3000,
    currency: "INR",
    receipt: `match_${matchId}_${userId}`.slice(0, 40),
    notes: { purpose: "match_commitment_deposit", matchId, userId: String(userId) },
  });

const safeCompare = (expected, actual) => {
  const left = Buffer.from(String(expected));
  const right = Buffer.from(String(actual));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

export async function verifyOrganizerDepositAtProvider({
  payment,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  razorpay,
  secret,
}) {
  if (!safeCompare(
    crypto.createHmac("sha256", secret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest("hex"),
    razorpaySignature,
  )) throw new Error("INVALID_SIGNATURE");
  const providerPayment = await razorpay.payments.fetch(razorpayPaymentId);
  if (
    providerPayment.order_id !== razorpayOrderId ||
    Number(providerPayment.amount) !== Number(payment.amount_paise) ||
    providerPayment.currency !== payment.currency ||
    providerPayment.status !== "captured"
  ) throw new Error("DEPOSIT_PAYMENT_NOT_CAPTURED_OR_AMOUNT_MISMATCH");
  return true;
}

export async function createMatchDepositOrder({ matchId, userId }) {
  if (!matchId || !userId) throw new Error("MISSING_MATCH_OR_USER");
  const [match] = await sql`
    SELECT id, creator_id, status, current_players, max_players,
           deposit_amount, visibility, group_id
    FROM matches WHERE id = ${matchId} LIMIT 1
  `;
  if (!match) throw new Error("MATCH_NOT_FOUND");
  if (String(match.creator_id) === String(userId)) throw new Error("CANNOT_JOIN_OWN_MATCH");
  if (match.status !== "open") throw new Error("MATCH_NOT_OPEN");
  if (Number(match.current_players) >= Number(match.max_players)) throw new Error("MATCH_FULL");

  const depositPaise = depositRupeesToPaise(match.deposit_amount);
  if (depositPaise === 0) return { zeroDeposit: true, amount: 0, currency: "INR" };

  const [existingRequest] = await sql`
    SELECT id FROM match_join_requests
    WHERE match_id = ${matchId} AND requester_id = ${userId}
    LIMIT 1
  `;
  if (existingRequest) throw new Error("ALREADY_REQUESTED");
  if (match.visibility === "group_only") {
    const [membership] = await sql`
      SELECT 1 FROM group_members
      WHERE group_id = ${match.group_id} AND user_id = ${userId}::uuid
      LIMIT 1
    `;
    if (!membership) throw new Error("NOT_GROUP_MEMBER");
  }

  const [existing] = await sql`
    SELECT id, amount_paise, currency, razorpay_order_id, payment_status,
           order_expires_at, refund_status
    FROM match_deposit_payments
    WHERE match_id = ${matchId} AND user_id = ${userId}
    LIMIT 1
  `;
  if (existing?.payment_status === "paid") {
    if (Number(existing.amount_paise) !== depositPaise) throw new Error("PAID_DEPOSIT_AMOUNT_CHANGED");
    return { alreadyPaid: true, amount: Number(existing.amount_paise), currency: existing.currency };
  }
  if (existing?.payment_status === "creating") throw new Error("DEPOSIT_ORDER_IN_PROGRESS");
  if (existing?.payment_status === "created") {
    if (Number(existing.amount_paise) !== depositPaise) throw new Error("DEPOSIT_AMOUNT_CHANGED");
    if (existing.order_expires_at && new Date(existing.order_expires_at).getTime() <= Date.now()) {
      const providerOrder = await getRazorpayClient().orders.fetch(existing.razorpay_order_id);
      if (!['expired', 'cancelled'].includes(String(providerOrder.status).toLowerCase())) {
        throw new Error("DEPOSIT_ORDER_STALE");
      }
      await sql`UPDATE match_deposit_payments SET payment_status = 'failed', updated_at = NOW() WHERE id = ${existing.id} AND payment_status = 'created'`;
    } else {
    return {
      alreadyPaid: false,
      orderId: existing.razorpay_order_id,
      amount: Number(existing.amount_paise),
      currency: existing.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    };
    }
  }

  let reservation;
  if (existing) {
    [reservation] = await sql`
      UPDATE match_deposit_payments
      SET amount_paise = ${depositPaise}, payment_status = 'creating', updated_at = NOW()
      WHERE id = ${existing.id} AND payment_status = 'failed'
      RETURNING id
    `;
  } else {
    [reservation] = await sql`
      INSERT INTO match_deposit_payments (match_id, user_id, amount_paise, currency, payment_status)
      VALUES (${matchId}, ${userId}, ${depositPaise}, 'INR', 'creating')
      ON CONFLICT (match_id, user_id) DO NOTHING
      RETURNING id
    `;
  }
  if (!reservation) {
    const [current] = await sql`
      SELECT id, amount_paise, currency, razorpay_order_id, payment_status
      FROM match_deposit_payments WHERE match_id = ${matchId} AND user_id = ${userId} LIMIT 1
    `;
    if (current?.payment_status === "created" && Number(current.amount_paise) === depositPaise) {
      return { alreadyPaid: false, orderId: current.razorpay_order_id, amount: Number(current.amount_paise), currency: current.currency, keyId: process.env.RAZORPAY_KEY_ID };
    }
    if (current?.payment_status === "paid") return { alreadyPaid: true, amount: Number(current.amount_paise), currency: current.currency };
    throw new Error("DEPOSIT_ORDER_IN_PROGRESS");
  }

  let order;
  const orderExpiresAt = new Date(Date.now() + 20 * 60 * 1000);
  try {
    order = await createMatchDepositRazorpayOrder({
      matchId, userId, amountPaise: depositPaise,
      razorpay: getRazorpayClient(),
    });
  } catch (error) {
    await sql`
      UPDATE match_deposit_payments SET payment_status = 'failed', updated_at = NOW()
      WHERE id = ${reservation.id} AND payment_status = 'creating'
    `;
    throw error;
  }

  const [saved] = await sql`
    UPDATE match_deposit_payments
    SET razorpay_order_id = ${order.id}, payment_status = 'created',
        order_expires_at = ${orderExpiresAt.toISOString()}, updated_at = NOW()
    WHERE id = ${reservation.id} AND payment_status = 'creating'
    RETURNING id
  `;
  if (!saved) throw new Error("DEPOSIT_ORDER_SAVE_FAILED");
  return { alreadyPaid: false, orderId: order.id, amount: depositPaise, currency: "INR", keyId: process.env.RAZORPAY_KEY_ID };
}

export async function verifyMatchDepositPayment({ userId, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!userId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw new Error("MISSING_PAYMENT_VERIFICATION_DETAILS");
  }
  const [payment] = await sql`
    SELECT * FROM match_deposit_payments
    WHERE razorpay_order_id = ${razorpayOrderId} AND user_id = ${userId}
    LIMIT 1
  `;
  if (!payment) throw new Error("DEPOSIT_PAYMENT_NOT_FOUND");
  if (payment.payment_status === "paid") return { verified: true, alreadyVerified: true };
  if (payment.payment_status !== "created") throw new Error("DEPOSIT_PAYMENT_NOT_VERIFIABLE");

  const [match] = await sql`
    SELECT deposit_amount FROM matches WHERE id = ${payment.match_id} LIMIT 1
  `;
  if (!match || depositRupeesToPaise(match.deposit_amount) !== Number(payment.amount_paise)) {
    throw new Error("DEPOSIT_AMOUNT_CHANGED");
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new Error("RAZORPAY_NOT_CONFIGURED");
  await verifyOrganizerDepositAtProvider({
    payment,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    razorpay: getRazorpayClient(),
    secret,
  });

  const [updated] = await sql`
    UPDATE match_deposit_payments
    SET razorpay_payment_id = ${razorpayPaymentId}, razorpay_signature = ${razorpaySignature},
        payment_status = 'paid', paid_at = NOW(), updated_at = NOW()
    WHERE id = ${payment.id} AND payment_status = 'created'
    RETURNING id
  `;
  if (updated) return { verified: true, alreadyVerified: false };
  const [current] = await sql`SELECT payment_status FROM match_deposit_payments WHERE id = ${payment.id} LIMIT 1`;
  if (current?.payment_status === "paid") return { verified: true, alreadyVerified: true };
  throw new Error("DEPOSIT_PAYMENT_UPDATE_FAILED");
}

export const mapProviderRefundStatus = (status) => {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "processed") return "refunded";
  if (normalized === "failed") return "failed";
  return "pending";
};

export const createOrFetchMatchDepositRefund = async ({ razorpay, payment, reason }) => {
  if (payment.razorpay_refund_id) {
    return razorpay.refunds.fetch(payment.razorpay_refund_id);
  }
  return razorpay.payments.refund(payment.razorpay_payment_id, {
    amount: Number(payment.amount_paise),
    notes: { reason, matchId: String(payment.match_id), userId: String(payment.user_id) },
  });
};

const refundOrganizerDepositPayment = async ({ payment, razorpay, reason }) => {
  if (payment.refund_status === "refunded") return { status: "refunded", refundId: payment.razorpay_refund_id };
  if (payment.refund_status === "processing" && !payment.razorpay_refund_id) {
    return { status: "pending", message: "Refund request state is being reconciled with the payment provider." };
  }

  if (payment.razorpay_refund_id) {
    const providerRefund = await createOrFetchMatchDepositRefund({ razorpay, payment, reason });
    const status = mapProviderRefundStatus(providerRefund.status);
    await sql`
      UPDATE match_deposit_payments
      SET refund_status = ${status}, updated_at = NOW()
      WHERE id = ${payment.id} AND payment_status = 'paid'
    `;
    if (status !== "failed") return { status, refundId: providerRefund.id };
    const [cleared] = await sql`
      UPDATE match_deposit_payments
      SET refund_status = 'failed', razorpay_refund_id = NULL, updated_at = NOW()
      WHERE id = ${payment.id} AND refund_status = 'failed'
        AND razorpay_refund_id = ${payment.razorpay_refund_id}
      RETURNING id
    `;
    if (!cleared) return { status: "pending" };
  }

  const [reservation] = await sql`
    UPDATE match_deposit_payments
    SET refund_status = 'processing', refund_attempts = refund_attempts + 1, updated_at = NOW()
    WHERE id = ${payment.id} AND payment_status = 'paid'
      AND refund_status IN ('not_requested', 'failed')
    RETURNING *
  `;
  if (!reservation) return { status: "pending" };

  const providerRefund = await createOrFetchMatchDepositRefund({ razorpay, payment: reservation, reason });
  const status = mapProviderRefundStatus(providerRefund.status);
  await sql`
    UPDATE match_deposit_payments
    SET razorpay_refund_id = ${providerRefund.id}, refund_status = ${status}, updated_at = NOW()
    WHERE id = ${payment.id} AND payment_status = 'paid' AND refund_status = 'processing'
  `;
  return { status, refundId: providerRefund.id };
};

const refundCommitmentPayment = async ({ payment, razorpay, reason }) => {
  if (payment.settlement_status === "refunded") return { status: "refunded", refundId: payment.razorpay_refund_id };
  if (payment.settlement_status === "refund_pending" && !payment.razorpay_refund_id) {
    return { status: "pending", message: "Refund request state is being reconciled with the payment provider." };
  }
  if (payment.settlement_status === "forfeited" || payment.settlement_status === "not_applicable") {
    return { status: "not_required" };
  }

  if (payment.razorpay_refund_id) {
    const providerRefund = await createOrFetchMatchDepositRefund({ razorpay, payment, reason });
    const status = mapProviderRefundStatus(providerRefund.status);
    const settlementStatus = status === "refunded" ? "refunded" : status === "failed" ? "refund_failed" : "refund_pending";
    await sql`
      UPDATE match_commitment_payments
      SET settlement_status = ${settlementStatus}, updated_at = NOW()
      WHERE id = ${payment.id} AND payment_status = 'paid'
    `;
    if (status !== "failed") return { status, refundId: providerRefund.id };
    const [cleared] = await sql`
      UPDATE match_commitment_payments
      SET settlement_status = 'refund_failed', razorpay_refund_id = NULL, updated_at = NOW()
      WHERE id = ${payment.id} AND settlement_status = 'refund_failed'
        AND razorpay_refund_id = ${payment.razorpay_refund_id}
      RETURNING id
    `;
    if (!cleared) return { status: "pending" };
  }

  const [reservation] = await sql`
    UPDATE match_commitment_payments
    SET settlement_status = 'refund_pending', refund_attempts = refund_attempts + 1, updated_at = NOW()
    WHERE id = ${payment.id} AND payment_status = 'paid'
      AND settlement_status IN ('pending', 'refund_failed')
    RETURNING *
  `;
  if (!reservation) return { status: "pending" };

  const providerRefund = await createOrFetchMatchDepositRefund({ razorpay, payment: reservation, reason });
  const status = mapProviderRefundStatus(providerRefund.status);
  const settlementStatus = status === "refunded" ? "refunded" : status === "failed" ? "refund_failed" : "refund_pending";
  await sql`
    UPDATE match_commitment_payments
    SET razorpay_refund_id = ${providerRefund.id}, settlement_status = ${settlementStatus}, updated_at = NOW()
    WHERE id = ${payment.id} AND payment_status = 'paid' AND settlement_status = 'refund_pending'
  `;
  return { status, refundId: providerRefund.id };
};

/** Refunds each separate payment attached to the join request; only provider-confirmed refunds are reported as refunded. */
export async function refundMatchDepositForJoinRequest({ joinRequestId, organizerId, reason }) {
  const [organizerPayment] = await sql`
    SELECT payment.* FROM match_deposit_payments payment
    JOIN matches m ON m.id = payment.match_id
    WHERE payment.join_request_id = ${joinRequestId}
      AND payment.payment_status = 'paid' AND m.creator_id = ${organizerId}
    LIMIT 1
  `;
  const [commitmentPayment] = await sql`
    SELECT payment.* FROM match_commitment_payments payment
    JOIN matches m ON m.id = payment.match_id
    WHERE payment.join_request_id = ${joinRequestId}
      AND payment.payment_status = 'paid' AND m.creator_id = ${organizerId}
    LIMIT 1
  `;
  if (!organizerPayment && !commitmentPayment) return { status: "not_required" };

  const razorpay = getRazorpayClient();
  const attemptRefund = async (refundFn, payment) => {
    try {
      return await refundFn({ payment, razorpay, reason });
    } catch {
      console.error("Match payment refund remains unconfirmed; provider state must be reconciled.");
      return { status: "pending" };
    }
  };
  const [organizerDeposit, commitment] = await Promise.all([
    organizerPayment ? attemptRefund(refundOrganizerDepositPayment, organizerPayment) : { status: "not_required" },
    commitmentPayment ? attemptRefund(refundCommitmentPayment, commitmentPayment) : { status: "not_required" },
  ]);
  const statuses = [organizerDeposit.status, commitment.status];
  const status = statuses.includes("failed") ? "failed"
    : statuses.includes("pending") || statuses.includes("processing") ? "pending"
      : statuses.includes("refunded") ? "refunded" : "not_required";
  return { status, organizerDeposit, commitment };
}


import crypto from "crypto";
import { sql } from "../config/db.js";
import { getRazorpayClient } from "../config/razorpay.js";
import { createMatchCommitmentRazorpayOrder } from "./matchDepositPayment.js";

const COMMITMENT_AMOUNT_PAISE = 3000;
const CURRENCY = "INR";

const signPaymentPayload = (orderId, paymentId) =>
  crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

const safeCompare = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));

  return left.length === right.length &&
    crypto.timingSafeEqual(left, right);
};

export async function createMatchCommitmentOrder({ matchId, userId }) {
  if (!matchId || !userId) {
    throw new Error("Missing match or user ID");
  }

  const [match] = await sql`
    SELECT id, status, current_players, max_players, creator_id
    FROM matches
    WHERE id = ${matchId}
    LIMIT 1
  `;

  if (!match) {
    const error = new Error("MATCH_NOT_FOUND");
    error.code = "MATCH_NOT_FOUND";
    throw error;
  }

  if (String(match.creator_id) === String(userId)) {
    throw new Error("Match creator does not need to pay");
  }

  if (match.status !== "open") {
    throw new Error("MATCH_NOT_OPEN");
  }

  const [existing] = await sql`
    SELECT *
    FROM match_commitment_payments
    WHERE match_id = ${matchId}
      AND user_id = ${userId}
    LIMIT 1
  `;

  if (existing?.payment_status === "paid") {
    return {
      alreadyPaid: true,
      payment: existing,
    };
  }

  if (existing?.payment_status === "created") {
    return {
      alreadyPaid: false,
      orderId: existing.razorpay_order_id,
      amount: existing.amount_paise,
      currency: existing.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    };
  }

  if (existing) {
    throw new Error("Existing commitment payment cannot be reused");
  }

  const razorpay = getRazorpayClient();

  const order = await createMatchCommitmentRazorpayOrder({ matchId, userId, razorpay });

  await sql`
    INSERT INTO match_commitment_payments (
      match_id,
      user_id,
      amount_paise,
      currency,
      razorpay_order_id,
      payment_status,
      settlement_status
    )
    VALUES (
      ${matchId},
      ${userId},
      ${COMMITMENT_AMOUNT_PAISE},
      ${CURRENCY},
      ${order.id},
      'created',
      'pending'
    )
  `;

  return {
    alreadyPaid: false,
    orderId: order.id,
    amount: COMMITMENT_AMOUNT_PAISE,
    currency: CURRENCY,
    keyId: process.env.RAZORPAY_KEY_ID,
  };
}

export async function verifyMatchCommitmentPayment({
  userId,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) {
  if (
    !userId ||
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature
  ) {
    throw new Error("Missing payment verification details");
  }

  const [payment] = await sql`
    SELECT *
    FROM match_commitment_payments
    WHERE razorpay_order_id = ${razorpay_order_id}
      AND user_id = ${userId}
    LIMIT 1
  `;

  if (!payment) {
    throw new Error("Commitment payment not found");
  }

  if (payment.payment_status === "paid") {
    return {
      verified: true,
      alreadyVerified: true,
      payment,
    };
  }

  if (payment.payment_status !== "created") {
    throw new Error("This payment cannot be verified");
  }

  const expectedSignature = signPaymentPayload(
    razorpay_order_id,
    razorpay_payment_id
  );

  if (!safeCompare(expectedSignature, razorpay_signature)) {
    throw new Error("Invalid payment signature");
  }

  const razorpay = getRazorpayClient();
  const razorpayPayment = await razorpay.payments.fetch(
    razorpay_payment_id
  );

  if (
    razorpayPayment.order_id !== razorpay_order_id ||
    razorpayPayment.amount !== COMMITMENT_AMOUNT_PAISE ||
    razorpayPayment.currency !== CURRENCY ||
    razorpayPayment.status !== "captured"
  ) {
    throw new Error(
      "Payment is not captured or payment details do not match"
    );
  }

  const [updated] = await sql`
    UPDATE match_commitment_payments
    SET
      razorpay_payment_id = ${razorpay_payment_id},
      razorpay_signature = ${razorpay_signature},
      payment_status = 'paid',
      paid_at = NOW(),
      updated_at = NOW()
    WHERE id = ${payment.id}
      AND payment_status = 'created'
    RETURNING *
  `;

  if (!updated) {
    const [current] = await sql`
      SELECT *
      FROM match_commitment_payments
      WHERE id = ${payment.id}
      LIMIT 1
    `;

    if (current?.payment_status === "paid") {
      return {
        verified: true,
        alreadyVerified: true,
        payment: current,
      };
    }

    throw new Error("Could not update commitment payment");
  }

  return {
    verified: true,
    alreadyVerified: false,
    payment: updated,
  };
}

export async function getMatchCommitmentPayment({ matchId, userId }) {
  const [payment] = await sql`
    SELECT
      id,
      match_id,
      user_id,
      join_request_id,
      amount_paise,
      currency,
      payment_status,
      settlement_status,
      paid_at,
      settled_at
    FROM match_commitment_payments
    WHERE match_id = ${matchId}
      AND user_id = ${userId}
    LIMIT 1
  `;

  return payment || null;
}

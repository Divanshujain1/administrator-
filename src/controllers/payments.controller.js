import {
  createPaymentOrder,
  verifyPayment,
  verifyWebhookSignature,
  markOrderPaidFromWebhook,
  createEventPaymentOrder,
  verifyEventPayment,
} from "../services/payments.service.js";
import { sendUnexpectedError } from "../utils/errorResponse.js";
import { notifyUser } from "../utils/notify.js";
import {
  createMatchCommitmentOrder,
  verifyMatchCommitmentPayment,
} from "../services/matchCommitment.service.js";
import {
  createMatchDepositOrder,
  verifyMatchDepositPayment,
  refundMatchDepositForJoinRequest,
} from "../services/matchDepositPayment.js";
const BOOKING_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EVENT_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const postCreatePaymentOrder = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { id } = req.params;
    if (!BOOKING_ID_RE.test(id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const order = await createPaymentOrder(id, userId);
    return res.status(201).json({ order });
  } catch (err) {
    if (err.message === "BOOKING_NOT_FOUND") {
      return res.status(404).json({ error: "Booking not found" });
    }
    if (err.message === "BOOKING_CANCELLED") {
      return res.status(400).json({ error: "Cannot pay for a cancelled booking" });
    }
    if (err.message === "ALREADY_PAID") {
      return res.status(409).json({ error: "This booking has already been paid for" });
    }
    if (err.message === "Razorpay is not configured") {
      console.error("Create payment order error: Razorpay is not configured");
      return res.status(500).json({ error: "Payment gateway is not configured" });
    }
    return sendUnexpectedError(
      res,
      "Create payment order error",
      err,
      "Failed to create payment order",
    );
  }
};

export const postVerifyPayment = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { id } = req.params;
    if (!BOOKING_ID_RE.test(id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        error: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required",
      });
    }

    const result = await verifyPayment(id, userId, {
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    return res.json({ payment: result });
  } catch (err) {
    if (err.message === "BOOKING_NOT_FOUND") {
      return res.status(404).json({ error: "Booking not found" });
    }
    if (err.message === "PAYMENT_ORDER_NOT_FOUND") {
      return res.status(400).json({ error: "No matching payment order found for this booking" });
    }
    if (err.message === "INVALID_SIGNATURE") {
      return res.status(400).json({ error: "Payment verification failed" });
    }
    if (err.message === "RAZORPAY_NOT_CONFIGURED") {
      console.error("Verify payment error: Razorpay is not configured");
      return res.status(500).json({ error: "Payment gateway is not configured" });
    }
    return sendUnexpectedError(res, "Verify payment error", err, "Failed to verify payment");
  }
};

/**
 * Razorpay webhook: fallback confirmation path for payment.captured, in case
 * the client never calls verify-payment (app closed / network dropped right
 * after a successful checkout). Not user-authenticated — the webhook
 * signature over the raw body is the authentication for this endpoint.
 */
export const postRazorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    if (!signature || !req.rawBody) {
      return res.status(400).json({ error: "Missing webhook signature or body" });
    }

    let isValid;
    try {
      isValid = verifyWebhookSignature(req.rawBody, signature);
    } catch (err) {
      if (err.message === "RAZORPAY_WEBHOOK_NOT_CONFIGURED") {
        console.error("Razorpay webhook error: RAZORPAY_WEBHOOK_SECRET is not configured");
        return res.status(500).json({ error: "Webhook is not configured" });
      }
      throw err;
    }

    if (!isValid) {
      console.warn(
        "Razorpay webhook signature verification failed — possible spoofed webhook call",
      );
      return res.status(400).json({ error: "Invalid webhook signature" });
    }

    const event = req.body?.event;
    if (event !== "payment.captured") {
      // Acknowledge so Razorpay doesn't retry events we don't act on.
      return res.status(200).json({ received: true });
    }

    const paymentEntity = req.body?.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id;
    if (!orderId || !paymentId) {
      return res.status(400).json({ error: "Malformed webhook payload" });
    }

    try {
      const result = await markOrderPaidFromWebhook({
        orderId,
        paymentId,
        amount: paymentEntity.amount,
        currency: paymentEntity.currency,
      });
      if (result.kind === "event" && !result.alreadyProcessed && result.organizerId) {
        try {
          await notifyUser(result.organizerId, {
            type: "event_registration_paid",
            title: "Registration payment received",
            message: `A participant paid for “${result.eventTitle}”.`,
            referenceId: result.eventId,
            referenceType: "event",
          });
        } catch {
          console.error("Event payment notification failed; payment remains recorded.");
        }
      }
    } catch (err) {
      if (err.message === "PAYMENT_ORDER_NOT_FOUND") {
        console.warn(`Webhook payment.captured for unrecognized order: ${orderId}`);
        return res.status(200).json({ received: true });
      }
      throw err;
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    return sendUnexpectedError(res, "Razorpay webhook error", err, "Webhook processing failed");
  }
};

// Create a payment order for an event registration.
export const postCreateEventPaymentOrder = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { eventId } = req.params;
    if (!EVENT_ID_RE.test(eventId)) {
      return res.status(400).json({ error: "Invalid event ID" });
    }

    const order = await createEventPaymentOrder(eventId, userId);
    return res.status(201).json({ order });
  } catch (err) {
    const code = err?.code || err?.message;

    if (code === "REGISTRATION_NOT_FOUND") {
      return res.status(404).json({ error: "Active event registration not found" });
    }
    if (code === "FORBIDDEN") {
      return res.status(403).json({ error: "This event is not authorized for Pacee fee collection" });
    }
    if (code === "PAYMENT_NOT_REQUIRED") {
      return res.status(400).json({ error: "Payment is not required for this registration" });
    }
    if (code === "EVENT_CANCELLED") {
      return res.status(409).json({ error: "This event has been cancelled" });
    }
    if (code === "EVENT_CLOSED") {
      return res.status(409).json({ error: "Registration is closed for this event" });
    }
    if (code === "ALREADY_PAID") {
      return res.status(409).json({ error: "This event registration has already been paid for" });
    }
    if (code === "RAZORPAY_NOT_CONFIGURED" || code === "Razorpay is not configured") {
      return res.status(500).json({ error: "Payment gateway is not configured" });
    }

    return sendUnexpectedError(
      res,
      "Create event payment order error",
      err,
      "Failed to create event payment order",
    );
  }
};

// Verify a payment made for an event registration.
export const postVerifyEventPayment = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { eventId } = req.params;
    if (!EVENT_ID_RE.test(eventId)) {
      return res.status(400).json({ error: "Invalid event ID" });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        error: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required",
      });
    }

    const payment = await verifyEventPayment(eventId, userId, {
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!payment.alreadyProcessed && payment.organizerId) {
      try {
        await notifyUser(payment.organizerId, {
          type: "event_registration_paid",
          title: "Registration payment received",
          message: `A participant paid for “${payment.eventTitle}”.`,
          referenceId: eventId,
          referenceType: "event",
          actorId: userId,
        });
      } catch {
        console.error("Event payment notification failed; payment remains recorded.");
      }
    }

    return res.json({ payment });
  } catch (err) {
    const code = err?.code || err?.message;

    if (code === "REGISTRATION_NOT_FOUND") {
      return res.status(404).json({ error: "Active event registration not found" });
    }
    if (code === "FORBIDDEN") {
      return res.status(403).json({ error: "This event is not authorized for Pacee fee collection" });
    }
    if (code === "PAYMENT_ORDER_NOT_FOUND") {
      return res.status(400).json({ error: "No matching payment order found" });
    }
    if (code === "INVALID_SIGNATURE") {
      return res.status(400).json({ error: "Payment verification failed" });
    }
    if (code === "EVENT_PAYMENT_NOT_CAPTURED_OR_AMOUNT_MISMATCH") {
      return res.status(402).json({ error: "The payment is not captured for the expected amount" });
    }
    if (code === "RAZORPAY_NOT_CONFIGURED") {
      return res.status(500).json({ error: "Payment gateway is not configured" });
    }

    return sendUnexpectedError(
      res,
      "Verify event payment error",
      err,
      "Failed to verify event payment",
    );
  }
  

};

export async function createMatchCommitmentOrderController(req, res) {
  try {
    const { matchId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!BOOKING_ID_RE.test(matchId)) {
      return res.status(400).json({ error: "Invalid match ID" });
    }

    const result = await createMatchCommitmentOrder({ matchId, userId });

    if (result.alreadyPaid) {
      return res.status(200).json({
        success: true,
        alreadyPaid: true,
        payment: result.payment,
      });
    }

    return res.status(201).json({
      success: true,
      alreadyPaid: false,
      order: {
        id: result.orderId,
        amount: result.amount,
        currency: result.currency,
      },
      keyId: result.keyId,
    });
  } catch (error) {
    console.error("Create match commitment order error:", error);

    const code = error?.code || error?.message;

    if (code === "MATCH_NOT_FOUND") {
      return res.status(404).json({ error: "Match not found" });
    }

    if (code === "MATCH_NOT_OPEN") {
      return res.status(400).json({ error: "Match is not open" });
    }

    if (code === "RAZORPAY_NOT_CONFIGURED" ||
        code === "Razorpay is not configured") {
      return res.status(500).json({
        error: "Payment gateway is not configured",
      });
    }

    return sendUnexpectedError(
      res,
      "Create match commitment order error",
      error,
      "Could not create commitment payment order",
    );
  }
}

export async function verifyMatchCommitmentPaymentController(req, res) {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        error: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required",
      });
    }

    const result = await verifyMatchCommitmentPayment({
      userId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Verify match commitment payment error:", error);

    const code = error?.code || error?.message;

    if (code === "PAYMENT_ORDER_NOT_FOUND") {
      return res.status(404).json({ error: "Commitment payment order not found" });
    }

    if (code === "INVALID_SIGNATURE") {
      return res.status(400).json({ error: "Payment verification failed" });
    }

    if (code === "RAZORPAY_NOT_CONFIGURED" || code === "Razorpay is not configured") {
      return res.status(500).json({ error: "Payment gateway is not configured" });
    }

    return sendUnexpectedError(
      res,
      "Verify match commitment payment error",
      error,
      "Payment verification failed",
    );
  }
}

export async function createMatchDepositOrderController(req, res) {
  try {
    const { matchId } = req.params;
    if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
    if (!BOOKING_ID_RE.test(matchId)) return res.status(400).json({ error: "Invalid match ID" });
    const result = await createMatchDepositOrder({ matchId, userId: req.userId });
    if (result.zeroDeposit) {
      return res.json({ success: true, paymentType: "organizer_match_deposit", zeroDeposit: true, amount: 0, currency: "INR" });
    }
    return res.status(result.alreadyPaid ? 200 : 201).json({
      success: true,
      paymentType: "organizer_match_deposit",
      alreadyPaid: Boolean(result.alreadyPaid),
      ...(result.alreadyPaid ? {} : {
        order: { id: result.orderId, amount: result.amount, currency: result.currency },
        keyId: result.keyId,
      }),
    });
  } catch (error) {
    const code = error?.code || error?.message;
    const clientErrors = {
      MATCH_NOT_FOUND: [404, "Match not found"],
      CANNOT_JOIN_OWN_MATCH: [400, "You cannot join your own match"],
      MATCH_NOT_OPEN: [409, "Match is not open for joining"],
      MATCH_FULL: [409, "Match is already full"],
      ALREADY_REQUESTED: [409, "You have already requested to join this match"],
      NOT_GROUP_MEMBER: [403, "Only group members can join this match"],
      INVALID_DEPOSIT_AMOUNT: [400, "The match deposit amount is invalid"],
      DEPOSIT_ORDER_IN_PROGRESS: [409, "A deposit order is already being prepared. Retry shortly."],
      DEPOSIT_AMOUNT_CHANGED: [409, "The match deposit changed. Refresh the match and try again."],
      PAID_DEPOSIT_AMOUNT_CHANGED: [409, "A prior organizer deposit was paid at a different amount. Contact PACEE support before retrying."],
      DEPOSIT_ORDER_STALE: [409, "The earlier deposit order is still being reconciled. Please retry shortly."],
    };
    if (clientErrors[code]) {
      const [status, message] = clientErrors[code];
      return res.status(status).json({ error: message, code });
    }
    return sendUnexpectedError(res, "Create match deposit order error", error, "Could not create match deposit order");
  }
}

export async function verifyMatchDepositPaymentController(req, res) {
  try {
    if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
    const result = await verifyMatchDepositPayment({
      userId: req.userId,
      razorpayOrderId: req.body?.razorpay_order_id,
      razorpayPaymentId: req.body?.razorpay_payment_id,
      razorpaySignature: req.body?.razorpay_signature,
    });
    return res.json({ success: true, paymentType: "organizer_match_deposit", ...result });
  } catch (error) {
    const code = error?.code || error?.message;
    const clientErrors = {
      DEPOSIT_PAYMENT_NOT_FOUND: [404, "Match deposit order not found"],
      DEPOSIT_PAYMENT_NOT_VERIFIABLE: [409, "Match deposit order cannot be verified"],
      INVALID_SIGNATURE: [400, "Payment verification failed"],
      DEPOSIT_PAYMENT_NOT_CAPTURED_OR_AMOUNT_MISMATCH: [402, "Payment is not captured or the amount did not match"],
      MISSING_PAYMENT_VERIFICATION_DETAILS: [400, "Razorpay payment details are required"],
    };
    if (clientErrors[code]) {
      const [status, message] = clientErrors[code];
      return res.status(status).json({ error: message, code });
    }
    return sendUnexpectedError(res, "Verify match deposit payment error", error, "Payment verification failed");
  }
}

export async function retryMatchDepositRefundController(req, res) {
  try {
    if (!req.userId) return res.status(401).json({ error: "Unauthorized" });
    const { requestId } = req.params;
    if (!BOOKING_ID_RE.test(requestId)) return res.status(400).json({ error: "Invalid join request ID" });
    const refund = await refundMatchDepositForJoinRequest({
      joinRequestId: requestId,
      organizerId: req.userId,
      reason: "organizer_refund_retry",
    });
    return res.json({ success: refund.status === "refunded" || refund.status === "not_required", refund });
  } catch (error) {
    return sendUnexpectedError(res, "Retry match deposit refund error", error, "Could not confirm the refund status");
  }
}

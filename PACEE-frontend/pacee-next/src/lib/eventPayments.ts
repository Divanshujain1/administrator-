import { api } from "@/lib/api";
import { openRazorpayCheckout, type RazorpayCheckoutOrder } from "@/lib/razorpay";

export type EventPaymentOrder = RazorpayCheckoutOrder & {
  registrationId?: string;
  eventTitle?: string;
};

/** POST /api/v1/events/:eventId/create-payment-order — registration must already exist. */
export function createEventPaymentOrder(token: string, eventId: string) {
  return api<{ order: EventPaymentOrder }>(
    `/api/v1/events/${encodeURIComponent(eventId)}/create-payment-order`,
    { method: "POST", token, body: {} },
  ).then((data) => data.order);
}

/** POST /api/v1/events/:eventId/verify-payment */
export function verifyEventPayment(
  token: string,
  eventId: string,
  body: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  },
) {
  return api<{ payment: { status: string } }>(
    `/api/v1/events/${encodeURIComponent(eventId)}/verify-payment`,
    { method: "POST", token, body },
  );
}

export async function checkoutEventRegistration(opts: {
  token: string;
  eventId: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  onPaid: () => void | Promise<void>;
  onDismiss?: () => void;
}) {
  const order = await createEventPaymentOrder(opts.token, opts.eventId);
  await openRazorpayCheckout({
    order: {
      orderId: order.orderId,
      amount: order.amount,
      currency: order.currency,
      keyId: order.keyId,
    },
    name: "PACEE",
    description: opts.description || order.eventTitle || "Event registration",
    prefill: opts.prefill,
    onSuccess: async (response) => {
      await verifyEventPayment(opts.token, opts.eventId, {
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      await opts.onPaid();
    },
    onDismiss: opts.onDismiss,
  });
}

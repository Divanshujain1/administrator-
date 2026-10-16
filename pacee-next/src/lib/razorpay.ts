/**
 * Thin Razorpay Checkout helpers for the website.
 * Booking and event flows share this loader; amounts always come from the API.
 */

export type RazorpayCheckoutOrder = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
};

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type OpenCheckoutOptions = {
  order: RazorpayCheckoutOrder;
  name?: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  onSuccess: (response: RazorpaySuccessResponse) => void | Promise<void>;
  onDismiss?: () => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: () => void) => void;
    };
  }
}

let checkoutScriptPromise: Promise<void> | null = null;

export function loadRazorpayCheckout(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay can only load in the browser"));
  }
  if (window.Razorpay) return Promise.resolve();
  if (checkoutScriptPromise) return checkoutScriptPromise;

  checkoutScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-pacee-razorpay="checkout"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Failed to load Razorpay")),
      );
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.paceeRazorpay = "checkout";
    script.onload = () => resolve();
    script.onerror = () => {
      checkoutScriptPromise = null;
      reject(new Error("Failed to load Razorpay"));
    };
    document.body.appendChild(script);
  });

  return checkoutScriptPromise;
}

export async function openRazorpayCheckout(
  options: OpenCheckoutOptions,
): Promise<void> {
  await loadRazorpayCheckout();
  if (!window.Razorpay) {
    throw new Error("Razorpay Checkout is unavailable");
  }
  if (!options.order.keyId) {
    throw new Error("Payment gateway is not configured");
  }

  const rzp = new window.Razorpay({
    key: options.order.keyId,
    amount: options.order.amount,
    currency: options.order.currency || "INR",
    name: options.name || "PACEE",
    description: options.description || "Payment",
    order_id: options.order.orderId,
    prefill: options.prefill || {},
    handler: (response: RazorpaySuccessResponse) => {
      void options.onSuccess(response);
    },
    modal: {
      ondismiss: () => {
        options.onDismiss?.();
      },
    },
  });

  rzp.open();
}

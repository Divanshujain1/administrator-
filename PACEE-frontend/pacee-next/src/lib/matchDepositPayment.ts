import { openRazorpayCheckout } from "@/lib/razorpay";

type ApiRequest = <T = unknown>(path: string, options?: { method?: string; body?: unknown }) => Promise<T>;
type PaymentResponse = {
  success: boolean;
  zeroDeposit?: boolean;
  alreadyPaid?: boolean;
  order?: { id: string; amount: number; currency: string };
  keyId?: string;
};

export async function payMatchOrganizerDeposit({
  matchId,
  api,
  prefill,
}: {
  matchId: string;
  api: ApiRequest;
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<boolean> {
  const result = await api<PaymentResponse>(`/api/v1/matches/${encodeURIComponent(matchId)}/deposit-order`, {
    method: "POST",
  });
  if (result.zeroDeposit || result.alreadyPaid) return true;
  if (!result.order?.id || !Number.isSafeInteger(result.order.amount) || result.order.amount <= 0 || !result.keyId) {
    throw new Error("The organizer deposit order response was incomplete.");
  }

  return new Promise<boolean>((resolve, reject) => {
    const onSuccess = async (response: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      try {
        if (response.razorpay_order_id !== result.order!.id) {
          throw new Error("The payment response did not match the organizer deposit order.");
        }
        const verified = await api<{ success: boolean; verified: boolean }>(
          "/api/v1/matches/deposit/verify",
          {
            method: "POST",
            body: {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
          },
        );
        resolve(Boolean(verified.success && verified.verified));
      } catch (error) {
        reject(error);
      }
    };
    openRazorpayCheckout({
      order: {
        orderId: result.order!.id,
        amount: result.order!.amount,
        currency: result.order!.currency || "INR",
        keyId: result.keyId!,
      },
      name: "PACEE",
      description: "Organizer match deposit",
      prefill,
      onSuccess,
      onDismiss: () => resolve(false),
    }).catch(reject);
  });
}

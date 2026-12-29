
"use client";

import { openRazorpayCheckout } from "@/lib/razorpay";

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type ApiRequest = <T = unknown>(
  path: string,
  options?: {
    method?: string;
    body?: unknown;
  }
) => Promise<T>;

type CommitmentOrderResponse = {
  success: boolean;
  order: {
    id: string;
    amount: number;
    currency: string;
  };
  keyId?: string;
  alreadyPaid?: boolean;
};

type CommitmentVerifyResponse = {
  success: boolean;
  verified: boolean;
};

export async function payMatchCommitmentDeposit({
  matchId,
  api,
  prefill,
}: {
  matchId: string;
  api: ApiRequest;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
}): Promise<boolean> {
  const orderResponse = await api<CommitmentOrderResponse>(
    `/api/v1/matches/${matchId}/commitment-order`,
    { method: "POST" }
  );

  if (orderResponse.alreadyPaid) {
    return true;
  }

  if (!orderResponse.order?.id) {
    throw new Error("Unable to create the commitment deposit order.");
  }

 const keyId = orderResponse.keyId;

if (!keyId) {
  throw new Error("Razorpay key is missing from the payment order.");
}

  return new Promise<boolean>((resolve, reject) => {
    const handleSuccess = async (response: RazorpaySuccessResponse) => {
      try {
        const result = await api<CommitmentVerifyResponse>(
          "/api/v1/matches/commitment/verify",
          {
            method: "POST",
            body: {
              matchId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
          }
        );

        resolve(Boolean(result.success && result.verified));
      } catch (error) {
        reject(error);
      }
    };

    openRazorpayCheckout({
      order: {
        orderId: orderResponse.order.id,
        amount: orderResponse.order.amount,
        currency: orderResponse.order.currency || "INR",
        keyId,
      },
      name: "PACEE",
      description: "Match commitment deposit",
      prefill,
      onSuccess: handleSuccess,
      onDismiss: () => resolve(false),
    }).catch(reject);
  });
}

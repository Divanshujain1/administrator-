import { payMatchCommitmentDeposit } from "@/lib/matchCommitmentPayment";
import { payMatchOrganizerDeposit } from "@/lib/matchDepositPayment";

type JoinError = { status?: number; message?: string };

/** Retry the existing join endpoint only after the matching server-verified payment succeeds. */
export async function requestPlayJoinWithPayments({
  matchId,
  join,
  api,
  prefill,
}: {
  matchId: string;
  join: () => Promise<unknown>;
  api: <T = unknown>(path: string, options?: { method?: string; body?: unknown }) => Promise<T>;
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<boolean> {
  let organizerPaymentAttempted = false;
  let commitmentPaymentAttempted = false;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await join();
      return true;
    } catch (error) {
      const apiError = error as JoinError;
      const message = apiError.message || "";
      if (apiError.status !== 402) throw error;
      if (/organizer-configured match deposit/i.test(message) && !organizerPaymentAttempted) {
        organizerPaymentAttempted = true;
        if (!await payMatchOrganizerDeposit({ matchId, api, prefill })) return false;
        continue;
      }
      if (/₹30 commitment deposit|commitment deposit/i.test(message) && !commitmentPaymentAttempted) {
        commitmentPaymentAttempted = true;
        if (!await payMatchCommitmentDeposit({ matchId, api, prefill })) return false;
        continue;
      }
      throw error;
    }
  }
  throw new Error("The join request could not be completed after payment verification. Check your match requests before retrying.");
}

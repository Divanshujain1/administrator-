"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useVenue } from "@/components/operate/VenueContext";
import AdWalletHeader from "./AdWalletHeader";
import AdWalletBalance from "./AdWalletBalance";
import AdWalletPerformance from "./AdWalletPerformance";
import AdWalletFilters from "./AdWalletFilters";
import AdWalletCampaigns from "./AdWalletCampaigns";
import AdWalletTransactions from "./AdWalletTransactions";
import AdWalletInfo from "./AdWalletInfo";
import AddFundsDrawer, { type PaymentMethod } from "./AddFundsDrawer";
import WalletSpendDrawer, { type SpendActionType } from "./WalletSpendDrawer";
import {
  campaignOptionsFromTxns,
  computeWalletPerformance,
  EMPTY_WALLET_FILTERS,
  filterTransactions,
  formatInr,
  getAdWalletData,
  type AdWalletData,
  type WalletFiltersState,
  type WalletTransaction,
} from "./mockData";

export default function AdWalletView() {
  const router = useRouter();
  const { selectedVenueId, selectedVenue } = useVenue();
  const seed = useMemo(
    () => getAdWalletData(selectedVenueId),
    [selectedVenueId],
  );
  const [wallet, setWallet] = useState<AdWalletData>(seed);
  const [filters, setFilters] =
    useState<WalletFiltersState>(EMPTY_WALLET_FILTERS);
  const [addOpen, setAddOpen] = useState(false);
  const [spendOpen, setSpendOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setWallet(getAdWalletData(selectedVenueId));
    setFilters(EMPTY_WALLET_FILTERS);
    setAddOpen(false);
    setSpendOpen(false);
    setToast(null);
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const performance = useMemo(
    () => computeWalletPerformance(wallet),
    [wallet],
  );

  const campaignOptions = useMemo(
    () => campaignOptionsFromTxns(wallet.transactions),
    [wallet.transactions],
  );

  const visibleTxns = useMemo(
    () => filterTransactions(wallet.transactions, filters),
    [wallet.transactions, filters],
  );

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function nextTxnId(prefix: string) {
    return `${prefix}-${Date.now().toString(36)}`;
  }

  function onAddFunds(amount: number, method: PaymentMethod) {
    setWallet((prev) => {
      const availableBalance = prev.availableBalance + amount;
      const totalAdded = prev.totalAdded + amount;
      const txn: WalletTransaction = {
        id: nextTxnId("add"),
        venueId: prev.venueId,
        date: todayIso(),
        label: `Wallet top-up (${method})`,
        campaign: "Manual top-up",
        type: "Added",
        amount,
        balanceAfter: availableBalance,
        status: "Completed",
      };
      return {
        ...prev,
        availableBalance,
        totalAdded,
        transactions: [txn, ...prev.transactions],
      };
    });
    setAddOpen(false);
    setToast(`Added ${formatInr(amount)} to Ad Wallet`);
  }

  function onSpend(payload: {
    type: SpendActionType;
    amount: number;
    campaign: string;
    note: string;
  }): boolean {
    if (payload.amount > wallet.availableBalance) {
      setToast("Insufficient wallet balance.");
      return false;
    }

    setWallet((prev) => {
      if (payload.amount > prev.availableBalance) return prev;

      const availableBalance = prev.availableBalance - payload.amount;
      let reservedBalance = prev.reservedBalance;
      let spentThisMonth = prev.spentThisMonth;

      if (payload.type === "Reserved") {
        reservedBalance += payload.amount;
      } else {
        spentThisMonth += payload.amount;
      }

      const txn: WalletTransaction = {
        id: nextTxnId(payload.type === "Reserved" ? "rsv" : "spd"),
        venueId: prev.venueId,
        date: todayIso(),
        label:
          payload.note ||
          (payload.type === "Reserved"
            ? "Budget reservation"
            : "Campaign spend"),
        campaign: payload.campaign,
        type: payload.type,
        amount: -payload.amount,
        balanceAfter: availableBalance,
        status: payload.type === "Reserved" ? "Pending" : "Completed",
      };

      let campaignUsage = prev.campaignUsage;
      if (payload.type === "Spent" && payload.campaign !== "Unassigned") {
        const idx = campaignUsage.findIndex(
          (c) => c.campaignName === payload.campaign,
        );
        if (idx >= 0) {
          campaignUsage = campaignUsage.map((c, i) =>
            i === idx ? { ...c, spent: c.spent + payload.amount } : c,
          );
        } else {
          campaignUsage = [
            {
              id: nextTxnId("wu"),
              campaignName: payload.campaign,
              spent: payload.amount,
              revenue: 0,
              bookings: 0,
            },
            ...campaignUsage,
          ];
        }
      }

      return {
        ...prev,
        availableBalance,
        reservedBalance,
        spentThisMonth,
        transactions: [txn, ...prev.transactions],
        campaignUsage,
      };
    });

    setSpendOpen(false);
    setToast(
      payload.type === "Reserved"
        ? `Reserved ${formatInr(payload.amount)}`
        : `Recorded spend of ${formatInr(payload.amount)}`,
    );
    return true;
  }

  return (
    <div>
      <AdWalletHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onAddFunds={() => setAddOpen(true)}
        onViewCampaigns={() => router.push("/campaigns")}
        onReserveSpend={() => setSpendOpen(true)}
      />

      <AdWalletBalance
        available={wallet.availableBalance}
        reserved={wallet.reservedBalance}
        spentThisMonth={wallet.spentThisMonth}
        totalAdded={wallet.totalAdded}
      />

      <AdWalletPerformance
        campaignsUsingWallet={performance.campaignsUsingWallet}
        revenueAttributed={performance.revenueAttributed}
        roas={performance.roas}
      />

      <AdWalletCampaigns
        campaigns={wallet.campaignUsage}
        onViewCampaigns={() => router.push("/campaigns")}
      />

      <AdWalletFilters
        filters={filters}
        campaignOptions={campaignOptions}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_WALLET_FILTERS)}
      />

      <AdWalletTransactions rows={visibleTxns} />
      <AdWalletInfo />

      <AddFundsDrawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={onAddFunds}
      />

      <WalletSpendDrawer
        open={spendOpen}
        available={wallet.availableBalance}
        campaignOptions={campaignOptions}
        onClose={() => setSpendOpen(false)}
        onSubmit={onSpend}
      />

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-lg border border-border bg-dark2 px-4 py-2.5 text-sm font-medium text-cream shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

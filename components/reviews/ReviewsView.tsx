"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useVenue } from "@/components/operate/VenueContext";
import ReviewsHeader from "./ReviewsHeader";
import ReviewMetricsStrip from "./ReviewMetrics";
import RatingSummary from "./RatingSummary";
import ReviewFilters from "./ReviewFilters";
import ReviewList from "./ReviewList";
import ReviewInsights from "./ReviewInsights";
import ReviewDetailDrawer from "./ReviewDetailDrawer";
import ReviewResponseDrawer from "./ReviewResponseDrawer";
import { downloadCsv } from "@/components/shell/exportCsv";
import {
  computeReviewMetrics,
  EMPTY_REVIEW_FILTERS,
  facilityOptionsFromReviews,
  filterReviews,
  getReviewsData,
  type Review,
  type ReviewFiltersState,
  type ReviewInsight,
} from "./mockData";

export default function ReviewsView() {
  const router = useRouter();
  const { selectedVenueId, selectedVenue } = useVenue();
  const seed = useMemo(
    () => getReviewsData(selectedVenueId),
    [selectedVenueId],
  );
  const [reviews, setReviews] = useState<Review[]>(seed.reviews);
  const [insights, setInsights] = useState<ReviewInsight[]>(seed.insights);
  const [filters, setFilters] =
    useState<ReviewFiltersState>(EMPTY_REVIEW_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [respondId, setRespondId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const next = getReviewsData(selectedVenueId);
    setReviews(next.reviews);
    setInsights(next.insights);
    setFilters(EMPTY_REVIEW_FILTERS);
    setSelectedId(null);
    setRespondId(null);
    setToast(null);
  }, [selectedVenueId]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const metrics = useMemo(() => computeReviewMetrics(reviews), [reviews]);
  const facilityOptions = useMemo(
    () => facilityOptionsFromReviews(reviews),
    [reviews],
  );
  const visible = useMemo(
    () => filterReviews(reviews, filters),
    [reviews, filters],
  );

  const selected = reviews.find((r) => r.id === selectedId) ?? null;
  const respondReview = reviews.find((r) => r.id === respondId) ?? null;

  function openRespond(id: string) {
    setRespondId(id);
  }

  function exportVisible() {
    downloadCsv(
      "reviews.csv",
      ["Reviewer", "Rating", "Date", "Facility", "Sentiment", "Response status", "Text", "Response"],
      visible.map((r) => [
        r.reviewerName,
        r.rating,
        r.date,
        r.facilityName,
        r.sentiment,
        r.responseStatus,
        r.text,
        r.response ?? "",
      ]),
    );
    setToast("Reviews exported");
  }

  function applyInsightFilters(next: Partial<ReviewFiltersState>) {
    setFilters({
      ...EMPTY_REVIEW_FILTERS,
      ...next,
    });
    setToast("Showing matching reviews");
  }

  function onSendResponse(reviewId: string, response: string) {
    const today = new Date().toISOString().slice(0, 10);
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              responseStatus: "Responded" as const,
              response,
              responseDate: today,
            }
          : r,
      ),
    );
    setRespondId(null);
    setToast("Review response saved");
  }

  return (
    <div>
      <ReviewsHeader
        venueName={selectedVenue.name}
        venueLocation={selectedVenue.location}
        onExport={exportVisible}
      />

      <ReviewMetricsStrip metrics={metrics} />
      <RatingSummary reviews={reviews} />
      <ReviewInsights
        insights={insights}
        onFacilityLink={() => router.push("/facilities")}
        onApplyFilters={applyInsightFilters}
      />

      <ReviewFilters
        filters={filters}
        facilityOptions={facilityOptions}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_REVIEW_FILTERS)}
      />

      <ReviewList
        reviews={visible}
        onOpen={setSelectedId}
        onRespond={openRespond}
      />

      <ReviewDetailDrawer
        review={selected}
        onClose={() => setSelectedId(null)}
        onRespond={(id) => {
          setSelectedId(null);
          openRespond(id);
        }}
        onViewFacilities={() => router.push("/facilities")}
      />

      <ReviewResponseDrawer
        open={Boolean(respondId)}
        review={respondReview}
        onClose={() => setRespondId(null)}
        onSend={onSendResponse}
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

import ReviewCard from "./ReviewCard";
import type { Review } from "./mockData";

type ReviewListProps = {
  reviews: Review[];
  onOpen: (id: string) => void;
  onRespond: (id: string) => void;
};

export default function ReviewList({
  reviews,
  onOpen,
  onRespond,
}: ReviewListProps) {
  if (reviews.length === 0) {
    return (
      <div className="mb-6 rounded-lg border border-border bg-dark px-4 py-8 text-center text-sm text-cream-dim">
        No reviews match these filters.
      </div>
    );
  }

  return (
    <section className="mb-6">
      <div className="mb-3">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl font-extrabold text-cream">
          Reviews
        </h2>
        <p className="mt-1 text-sm text-cream-dim">
          {reviews.length} shown · filters apply to this list only
        </p>
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {reviews.map((r) => (
          <ReviewCard
            key={r.id}
            review={r}
            onOpen={onOpen}
            onRespond={onRespond}
          />
        ))}
      </div>
    </section>
  );
}

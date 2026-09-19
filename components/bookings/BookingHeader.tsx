type BookingHeaderProps = {
  venueName: string;
  venueLocation: string;
  onExport: () => void;
  onNewBooking: () => void;
};

const ghostBtn =
  "rounded-[3px] border border-border bg-dark px-3.5 py-2 text-xs font-semibold tracking-wide text-cream uppercase transition-colors hover:border-orange/40 hover:text-orange";

export default function BookingHeader({
  venueName,
  venueLocation,
  onExport,
  onNewBooking,
}: BookingHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-orange uppercase">Operate</p>
        <h1 className="mt-2 font-[family-name:var(--font-syne)] text-3xl font-extrabold tracking-tight text-cream md:text-4xl">
          Bookings
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-cream-dim">
          Manage reservations, customers, payments and booking status for{" "}
          <span className="font-medium text-cream">{venueName}</span>
          {venueLocation ? ` · ${venueLocation}` : ""}.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onExport} className={ghostBtn}>
          Export
        </button>
        <button
          type="button"
          onClick={onNewBooking}
          className="rounded-[3px] bg-orange px-3.5 py-2 font-[family-name:var(--font-syne)] text-xs font-bold tracking-wide text-black uppercase transition-colors hover:bg-[#ff5500]"
        >
          New Booking
        </button>
      </div>
    </div>
  );
}

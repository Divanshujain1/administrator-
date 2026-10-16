import Link from "next/link";

export default function EventNotFound() {
  return (
    <main className="events-page">
      <section className="section">
        <div className="container">
          <div className="empty-state events-empty">
            <Link className="page-back-link" href="/events">
              ← Back to Events
            </Link>
            <h3>Event not found</h3>
            <p>That event doesn’t exist in the demo catalog, or the link may be outdated.</p>
          </div>
        </div>
      </section>
    </main>
  );
}

import Link from "next/link";

export default function EventNotFound() {
  return (
    <main className="events-page">
      <section className="section">
        <div className="container">
          <div className="empty-state events-empty">
            <h3>Event not found</h3>
            <p>That event doesn’t exist in the demo catalog, or the link may be outdated.</p>
            <Link className="btn btn-primary" href="/events">
              Back to Events
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

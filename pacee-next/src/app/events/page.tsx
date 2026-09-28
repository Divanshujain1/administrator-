import type { Metadata } from "next";
import Link from "next/link";
import FilterBar from "@/components/FilterBar";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Events — PACEE",
  description: "Discover PACEE events and the featured Padel Mixer.",
};

export default function EventsPage() {
  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <div className="eyebrow">PACEE Events</div>
          <h1>Something worth showing up for.</h1>
          <p className="subhead">
            Tournaments, mixers and community events — presented with the information you actually need before you commit.
          </p>
          <FilterBar labels={["All", "Featured", "Socials", "Tournaments", "Beginner"]} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          <div className="event-grid">
            <Link className="event-large with-image" href="/padel-mixer" aria-label="Open Padel Mixer event details">
              <div className="fill">16 PLAYERS</div>
              <img className="event-cover" src="/assets/padel-mixer-current.png" alt="PACEE Padel Mixer" />
              <div className="event-content">
                <div className="event-meta">
                  <span>SUN 21 SEP 2026</span>
                  <span>DEUCE&SMASH · BANER</span>
                  <span>PADEL</span>
                </div>
                <h3>Padel Mixer</h3>
                <div className="event-meta">
                  <span>5:00 PM – 8:00 PM</span>
                  <span>REFRESHMENTS PROVIDED</span>
                  <span>PLAY · MEET · CONNECT</span>
                </div>
              </div>
            </Link>
            <div className="event-small">
              <article className="event-mini orange">
                <span className="demo-badge">DEMO</span>
                <span className="visual-tag">SOCIAL</span>
                <div style={{ position: "absolute", bottom: 22 }}>
                  <h3>Sunday Badminton Mixer</h3>
                  <div className="event-meta">
                    <span>Demo event</span>
                    <span>Beginner friendly</span>
                  </div>
                </div>
              </article>
              <article className="event-mini">
                <span className="demo-badge">DEMO</span>
                <span className="visual-tag">OPEN DAY</span>
                <div style={{ position: "absolute", bottom: 22 }}>
                  <h3>Pickleball Discovery Day</h3>
                  <div className="event-meta">
                    <span>Demo event</span>
                    <span>Wakad</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="live-head">
            <div>
              <div className="eyebrow">Featured event</div>
              <h2 className="section-title">Padel Mixer · Play. Meet. Connect.</h2>
              <p className="subhead">
                Click the featured event to open the full event-detail experience: overview, schedule, rules, scoring, venue map, organiser, payment/QR area and registration information.
              </p>
            </div>
            <Link className="btn btn-primary" href="/padel-mixer">
              View full event →
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">More events</div>
          <h2 className="section-title">Preview experiences.</h2>
          <div className="listing-grid">
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#173E32" }}>
                <span className="visual-tag">COMMUNITY</span>
                <div className="field-lines"></div>
              </div>
              <div className="body">
                <h3>Evening Social</h3>
                <div className="info">Demo event · Baner · Multi-sport</div>
                <div className="bottom">
                  <span>Preview only</span>
                  <a className="btn btn-dark" href="#">
                    View →
                  </a>
                </div>
              </div>
            </Reveal>
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#171715" }}>
                <span className="visual-tag">TOURNAMENT</span>
                <div className="field-lines"></div>
              </div>
              <div className="body">
                <h3>Pune Community Cup</h3>
                <div className="info">Demo event · Multi-sport</div>
                <div className="bottom">
                  <span>Preview only</span>
                  <a className="btn btn-dark" href="#">
                    View →
                  </a>
                </div>
              </div>
            </Reveal>
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#FA4402" }}>
                <span className="visual-tag">BEGINNER</span>
                <div className="field-lines"></div>
              </div>
              <div className="body">
                <h3>First Game Friday</h3>
                <div className="info">Demo event · Hinjewadi</div>
                <div className="bottom">
                  <span>Preview only</span>
                  <a className="btn btn-dark" href="#">
                    View →
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </main>
  );
}

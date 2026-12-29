import type { Metadata } from "next";
import Link from "next/link";
import EventMapClient from "@/components/EventMapClient";

export const metadata: Metadata = {
  title: "Padel Mixer — PACEE",
  description:
    "PACEE Padel Mixer — a social padel evening at Deuce & Smash, Baner on Sunday, 21 September 2026.",
};

export default function PadelMixerPage() {
  return (
    <main>
      <section className="event-detail-hero">
        <div className="container">
          <Link className="page-back-link event-back" href="/events">
            ← Back to Events
          </Link>
          <div className="event-detail-layout">
            <div className="event-detail-main">
              <div className="event-detail-poster">
                <img
                  src="/assets/padel-mixer-current.png"
                  alt="PACEE Padel Mixer — Sunday 21 September 2026, 5 PM to 8 PM, Deuce & Smash Baner"
                />
              </div>

              <div className="event-detail-card" id="about">
                <div className="eyebrow">About the event</div>
                <h2>Padel Mixer · Play. Meet. Connect.</h2>
                <p>
                  PACEE Padel Mixer is a limited-capacity social padel evening built around good games, new connections and a smooth hosted experience. Sixteen players are organised into eight teams across two courts, with short group matches, cross-group play and a compact finals sequence. The format keeps everyone active while leaving room for conversation, refreshments and community between rounds.
                </p>
                <div className="event-section-nav">
                  <a href="#highlights">Highlights</a>
                  <a href="#guide">Things to know</a>
                  <a href="#format">Format</a>
                  <a href="#schedule">Schedule</a>
                  <a href="#venue">Venue</a>
                </div>
              </div>

              <div className="event-detail-card" id="highlights">
                <h2>What to expect</h2>
                <div className="event-highlights">
                  <div className="event-highlight">
                    <strong>Small by design</strong>
                    <p>Only 16 players, keeping the event easy to host, social and high quality.</p>
                  </div>
                  <div className="event-highlight">
                    <strong>Fast-match format</strong>
                    <p>Short Americano-style matches across two courts keep the energy moving.</p>
                  </div>
                  <div className="event-highlight">
                    <strong>More than a game</strong>
                    <p>Refreshments, music, break time, photos and winner moments are part of the experience.</p>
                  </div>
                </div>
              </div>

              <div className="event-detail-card" id="guide">
                <h2>Things to know</h2>
                <div className="event-guide-grid">
                  <div className="event-guide-item">
                    <b>Date</b>
                    <span>Sunday, 21 September 2026</span>
                  </div>
                  <div className="event-guide-item">
                    <b>Time</b>
                    <span>5:00 PM – 8:00 PM</span>
                  </div>
                  <div className="event-guide-item">
                    <b>Capacity</b>
                    <span>Limited to 16 players</span>
                  </div>
                  <div className="event-guide-item">
                    <b>Courts</b>
                    <span>2 padel courts</span>
                  </div>
                  <div className="event-guide-item">
                    <b>Refreshments</b>
                    <span>Provided during the event</span>
                  </div>
                  <div className="event-guide-item">
                    <b>Format</b>
                    <span>Social tournament + finals</span>
                  </div>
                </div>
              </div>

              <div className="event-detail-card" id="format">
                <h2>Format & rules</h2>
                <div className="event-dashboard">
                  <div>
                    <div className="event-stats">
                      <div className="event-stat">
                        <b>16</b>
                        <span>Players</span>
                      </div>
                      <div className="event-stat">
                        <b>8</b>
                        <span>Teams</span>
                      </div>
                      <div className="event-stat">
                        <b>2</b>
                        <span>Courts</span>
                      </div>
                      <div className="event-stat">
                        <b>3h</b>
                        <span>Event window</span>
                      </div>
                    </div>
                    <div className="event-panel">
                      <h3>Competition format</h3>
                      <ul className="event-list">
                        <li>8 teams of 2 players each.</li>
                        <li>Each team plays 6 league matches: 3 within group + 3 cross-group.</li>
                        <li>24-point Americano scoring format.</li>
                        <li>Top 4 teams by cumulative points qualify for semifinals.</li>
                        <li>Semifinal losers play for 3rd place.</li>
                        <li>League points remain cumulative across matches.</li>
                      </ul>
                    </div>
                  </div>
                  <div className="event-side-stack">
                    <div className="event-panel">
                      <h3>Scoring</h3>
                      <ul className="event-list">
                        <li>First to 24 points; no win-by-two requirement.</li>
                        <li>Points are recorded per team, not as traditional sets.</li>
                        <li>Ties: head-to-head → point difference → coin toss.</li>
                      </ul>
                    </div>
                    <div className="event-panel">
                      <h3>Prize split</h3>
                      <ul className="event-list">
                        <li>1st place · 50%</li>
                        <li>2nd place · 30%</li>
                        <li>3rd place · 20%</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="event-detail-card" id="schedule">
                <h2>Event schedule</h2>
                <div className="event-panel" style={{ padding: 0, border: 0 }}>
                  <table className="schedule-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Court 1</th>
                        <th>Court 2</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="schedule-phase">
                        <td colSpan={3}>Phase 1 · Group Play</td>
                      </tr>
                      <tr>
                        <td>5:00–5:10</td>
                        <td colSpan={2}>Arrival, briefing & warm-up</td>
                      </tr>
                      <tr>
                        <td>5:10–5:20</td>
                        <td>A vs B</td>
                        <td>F vs G</td>
                      </tr>
                      <tr>
                        <td>5:22–5:32</td>
                        <td>C vs D</td>
                        <td>E vs H</td>
                      </tr>
                      <tr>
                        <td>5:34–5:44</td>
                        <td>A vs C</td>
                        <td>F vs E</td>
                      </tr>
                      <tr>
                        <td>5:46–5:56</td>
                        <td>B vs D</td>
                        <td>G vs H</td>
                      </tr>
                      <tr>
                        <td>5:58–6:08</td>
                        <td>A vs D</td>
                        <td>F vs H</td>
                      </tr>
                      <tr>
                        <td>6:10–6:20</td>
                        <td>B vs C</td>
                        <td>G vs E</td>
                      </tr>
                      <tr className="schedule-phase">
                        <td>6:20–6:30</td>
                        <td colSpan={2}>Break · refreshments, music & social time</td>
                      </tr>
                      <tr className="schedule-phase">
                        <td colSpan={3}>Phase 2 · Cross Group Play</td>
                      </tr>
                      <tr>
                        <td>6:30–6:40</td>
                        <td>A vs E</td>
                        <td>B vs F</td>
                      </tr>
                      <tr>
                        <td>6:42–6:52</td>
                        <td>C vs G</td>
                        <td>D vs H</td>
                      </tr>
                      <tr>
                        <td>6:54–7:04</td>
                        <td>A vs F</td>
                        <td>B vs E</td>
                      </tr>
                      <tr>
                        <td>7:06–7:16</td>
                        <td>C vs H</td>
                        <td>D vs G</td>
                      </tr>
                      <tr>
                        <td>7:18–7:28</td>
                        <td>A vs G</td>
                        <td>B vs H</td>
                      </tr>
                      <tr>
                        <td>7:30–7:40</td>
                        <td>C vs E</td>
                        <td>D vs F</td>
                      </tr>
                      <tr>
                        <td>7:40–7:45</td>
                        <td colSpan={2}>Leaderboard update & semifinals briefing</td>
                      </tr>
                      <tr className="schedule-phase">
                        <td colSpan={3}>Finals</td>
                      </tr>
                      <tr>
                        <td>7:45–7:53</td>
                        <td>Semi Final 1 · #1 vs #4</td>
                        <td>Semi Final 2 · #2 vs #3</td>
                      </tr>
                      <tr>
                        <td>7:53–8:00</td>
                        <td>Final · Winner SF1 vs Winner SF2</td>
                        <td>3rd Place · Loser SF1 vs Loser SF2</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="event-detail-card" id="venue">
                <h2>Venue</h2>
                <div className="event-map-wrap">
                  <EventMapClient />
                </div>
                <div className="event-venue-row">
                  <div>
                    <strong>Deuce & Smash · Baner</strong>
                    <span>DP Road, Ward No. 8, Someshwarwadi, Pashan, Pune, Maharashtra</span>
                  </div>
                  <a
                    className="btn btn-dark"
                    href="https://www.google.com/maps/search/?api=1&query=18.5493564,73.8014045"
                    target="_blank"
                    rel="noopener"
                  >
                    Get directions ↗
                  </a>
                </div>
              </div>

              <div className="event-detail-card">
                <h2>Organised by</h2>
                <div className="event-organizer">
                  <div className="event-organizer-logo">
                    <img src="/assets/pacee-mark.png" alt="PACEE" />
                  </div>
                  <div>
                    <strong>PACEE</strong>
                    <div className="small">
                      Pacee Arena Private Limited · Building the social infrastructure for recreational sport.
                    </div>
                  </div>
                </div>
              </div>

              <div className="event-detail-card">
                <h2>Terms & event notes</h2>
                <div className="event-terms">
                  Event participation is limited to confirmed registrations. Final payment, cancellation and participation terms will be shown before registration is opened. PACEE may adjust the match order or timings if required for smooth event operations while keeping the published tournament format intact.
                </div>
              </div>
            </div>

            <aside className="event-detail-sidebar" id="register">
              <div className="event-book-card">
                <div className="eyebrow">Featured PACEE event</div>
                <h1>Padel Mixer</h1>
                <div className="event-book-meta">
                  <div>
                    <span>◷</span>
                    <div>
                      <strong>Sunday, 21 Sep 2026</strong>
                      <span>5:00 PM – 8:00 PM</span>
                    </div>
                  </div>
                  <div>
                    <span>⌖</span>
                    <div>
                      <strong>Deuce & Smash · Baner</strong>
                      <span>Pune, Maharashtra</span>
                    </div>
                  </div>
                  <div>
                    <span>◉</span>
                    <div>
                      <strong>16 players</strong>
                      <span>8 teams · 2 courts</span>
                    </div>
                  </div>
                  <div>
                    <span>✦</span>
                    <div>
                      <strong>Refreshments provided</strong>
                      <span>Music, break and community time included</span>
                    </div>
                  </div>
                </div>
                <div className="event-price-row">
                  <div>
                    <span>Registration fee</span>
                    <strong>To be announced</strong>
                  </div>
                </div>
                <div className="event-qr-box">
                  <div className="event-qr-placeholder">
                    PAYMENT QR
                    <br />
                    COMING SOON
                  </div>
                  <div className="event-qr-copy">
                    <strong>QR / UPI payment</strong>
                    <span>
                      The final payment QR, UPI ID and registration fee have not been supplied yet. This area is ready for the real payment details.
                    </span>
                  </div>
                </div>
                <div className="event-book-actions">
                  <button className="btn btn-primary" type="button" disabled style={{ opacity: 0.55, cursor: "not-allowed" }}>
                    Registration opens soon
                  </button>
                  <Link className="btn btn-ghost" href="/events">
                    Explore other events
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}

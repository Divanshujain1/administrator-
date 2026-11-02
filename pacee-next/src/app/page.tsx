import type { Metadata } from "next";
import Link from "next/link";
import ActivityTabs from "@/components/ActivityTabs";
import CityPulse from "@/components/CityPulse";
import FindGameLink from "@/components/FindGameLink";
import HeroNote from "@/components/HeroNote";
import HeroStage from "@/components/HeroStage";
import HomeEventsGrid from "@/components/HomeEventsGrid";
import HomeVenueList from "@/components/HomeVenueList";
import Reveal from "@/components/Reveal";
import RevealLink from "@/components/RevealLink";
import Ticker from "@/components/Ticker";
import WelcomeReveal from "@/components/WelcomeReveal";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "PACEE — Never Play Alone Again",
  description: "Find players, games, venues and sports communities around you with PACEE.",
};

export default function HomePage() {
  return (
    <main className={styles.landing}>
      <WelcomeReveal />
      <section className="hero">
        <div className="container">
          <div className="hero-grid">
            <div>
              <Reveal className="eyebrow">The social layer for sport</Reveal>
              <Reveal as="h1" className="display">
                Never play <span className="accent">alone</span>.
              </Reveal>
              <Reveal as="p" className="hero-copy">
                Your level. Your people. Your next game.
              </Reveal>
              <Reveal className="hero-actions">
                <FindGameLink className="btn btn-primary">Find a game</FindGameLink>
                <a className="btn btn-ghost" href="#how">
                  See how PACEE works
                </a>
              </Reveal>
              <Reveal>
                <HeroNote />
              </Reveal>
            </div>
            <Reveal>
              <HeroStage />
            </Reveal>
          </div>
        </div>
      </section>

      <Ticker />

      <section className="section" id="live">
        <div className="container">
          <ActivityTabs>
            <div>
              <Reveal className="eyebrow">Community pulse</Reveal>
              <Reveal as="h2" className="section-title" id="liveTitle">
                Happening around you.
              </Reveal>
            </div>
          </ActivityTabs>
        </div>
      </section>

      <section className="section problem">
        <div className="container problem-grid">
          <div>
            <Reveal className="eyebrow" style={{ ["--orange" as string]: "#fff" }}>
              The problem we fix
            </Reveal>
            <Reveal as="h2" className="section-title">
              Playing shouldn&apos;t depend on your existing friend circle.
            </Reveal>
          </div>
          <div className="pain-list">
            <Reveal as="article" className="pain">
              <div className="num">01</div>
              <h3>Friends cancelled?</h3>
              <span>Find reliable players nearby.</span>
            </Reveal>
            <Reveal as="article" className="pain">
              <div className="num">02</div>
              <h3>Short one player?</h3>
              <span>Fill the spot before kickoff.</span>
            </Reveal>
            <Reveal as="article" className="pain">
              <div className="num">03</div>
              <h3>New to the city?</h3>
              <span>Find your sports circle faster.</span>
            </Reveal>
            <Reveal as="article" className="pain">
              <div className="num">04</div>
              <h3>WhatsApp group dead?</h3>
              <span>Turn a game into a squad that repeats.</span>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="container">
          <div className="journey-head">
            <div>
              <Reveal className="eyebrow">How PACEE becomes a habit</Reveal>
              <Reveal as="h2" className="section-title">
                From strangers to a real sports community.
              </Reveal>
            </div>
            <Reveal as="p" className="subhead">
              The product is designed around one loop: discover the right people, play together, build trust, form a squad, and keep showing up.
            </Reveal>
          </div>
          <div className="journey">
            <Reveal as="article" className="journey-step">
              <span className="n">01</span>
              <h3>Discover</h3>
              <p>Find games and people matched by sport, skill, distance and availability.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">02</span>
              <h3>Join</h3>
              <p>See exactly who, where, when and how reliable the game is.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">03</span>
              <h3>Trust</h3>
              <p>Attendance, ratings and verification make strangers easier to play with.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">04</span>
              <h3>Squad</h3>
              <p>Great games turn into persistent groups instead of disappearing chats.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">05</span>
              <h3>Repeat</h3>
              <p>PACEE recommends the next game, slot and venue before momentum dies.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section identity">
        <div className="container identity-grid">
          <div>
            <Reveal className="eyebrow">Your sports identity</Reveal>
            <Reveal as="h2" className="section-title">
              More than a username. A reputation people can play with.
            </Reveal>
            <Reveal as="p" className="subhead">
              Your PACEE profile shows what you play, when you play, who you&apos;ve played with, and whether people can count on you.
            </Reveal>
            <Reveal className="hero-actions">
              <Link className="btn btn-primary" href="/play">
                Explore players
              </Link>
              <Link className="btn btn-white" href="/communities">
                Explore squads
              </Link>
            </Reveal>
          </div>
          <Reveal className="profile-card">
            <div className="profile-top">
              <div className="profile-pic">
                <span className="verify">✓</span>
              </div>
              <div>
                <div className="profile-name">Aarav Mehta</div>
                <div className="profile-meta">Football · Badminton · Pune</div>
              </div>
            </div>
            <div className="profile-stats">
              <div className="stat">
                <strong>28</strong>
                <span>Games</span>
              </div>
              <div className="stat">
                <strong>94%</strong>
                <span>Reliability</span>
              </div>
              <div className="stat">
                <strong>4.8</strong>
                <span>Rating</span>
              </div>
              <div className="stat">
                <strong>3</strong>
                <span>Squads</span>
              </div>
            </div>
            <div className="profile-panel">
              <strong>Usually plays</strong>
              <div className="small">Tue / Thu evenings · Weekend mornings</div>
            </div>
            <div className="profile-panel">
              <div className="profile-trust-row">
                <strong>Reliability</strong>
                <strong>94%</strong>
              </div>
              <div className="small">On time for 16 of last 18 games</div>
              <div className="profile-trust-chips">
                <span className="profile-trust-chip">Low cancellations</span>
                <span className="profile-trust-chip">Verified</span>
                <span className="profile-trust-chip">3 squads</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <CityPulse />
      </section>

      <section className="section">
        <div className="container trust-grid">
          <div>
            <Reveal className="eyebrow">Trust makes spontaneous sport possible</Reveal>
            <Reveal as="h2" className="section-title">
              Know who you&apos;re playing with.
            </Reveal>
            <Reveal as="p" className="subhead">
              PACEE makes reliability visible without making community feel clinical.
            </Reveal>
            <div className="trust-cards">
              <Reveal as="article" className="trust-card">
                <div className="icon-circle">✓</div>
                <h3>Verified profiles</h3>
                <p>Identity and account verification where needed.</p>
              </Reveal>
              <Reveal as="article" className="trust-card">
                <div className="icon-circle">94</div>
                <h3>Reliability score</h3>
                <p>Attendance, late cancellations and no-show history.</p>
              </Reveal>
              <Reveal as="article" className="trust-card">
                <div className="icon-circle">
                  <svg aria-hidden="true" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                    <path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4M9 17h6M12 14v3M8 21h8" />
                  </svg>
                </div>
                <h3>Sports &amp; skill levels</h3>
                <p>See which sports a player participates in and their skill levels.</p>
              </Reveal>
              <Reveal as="article" className="trust-card">
                <div className="icon-circle">
                  <svg aria-hidden="true" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="8" r="3" />
                    <path d="M3.5 20v-1a5.5 5.5 0 0 1 11 0v1M16 15.5a4.5 4.5 0 0 1 4.5 4.5" />
                    <circle cx="17" cy="8.5" r="2.5" />
                  </svg>
                </div>
                <h3>Player connections</h3>
                <p>Discover who a player is connected with and build a trusted sports network.</p>
              </Reveal>
            </div>
          </div>
          <Reveal as="aside" className="trust-quote">
            <blockquote>“I moved to Pune and had a football group before I had a favourite café.”</blockquote>
            <footer>Rahul · 7 games · 12 new teammates · 1 squad</footer>
          </Reveal>
        </div>
      </section>

      <section className="section events">
        <div className="container">
          <div className="live-head">
            <div>
              <Reveal className="eyebrow">Events worth showing up for</Reveal>
              <Reveal as="h2" className="section-title">
                Not another listings page.
              </Reveal>
            </div>
            <RevealLink className="btn btn-dark" href="/events">
              Explore events
            </RevealLink>
          </div>
          <HomeEventsGrid />
        </div>
      </section>

<section className="section">
  <div className="container venues-grid">
    <div>
      <Reveal className="eyebrow">
        Places that keep communities moving
      </Reveal>

      <Reveal as="h2" className="section-title">
        Find the people. Find the place.
      </Reveal>

      <Reveal as="p" className="subhead">
        Browse venues around the same way you browse games — by sport,
        distance, availability and real player activity.
      </Reveal>

      <HomeVenueList />
    </div>

    <Reveal className="venue-feature">
      <div className="eyebrow">For venue owners</div>

      <h2 className="section-title">
        Something new is coming for sports venues.
      </h2>

      <p style={{ maxWidth: 520, color: "rgba(255,255,255,.62)" }}>
        PACEE is building a business experience for venue partners. Early
        access conversations are open.
      </p>

      <Link className="btn btn-primary" href="/business">
        For Business →
      </Link>

      {/* Dashboard content retained; green overlay removed */}
      <div className="venue-teaser-content">
        <div className="screen-top">
          <span>VENUEOS · ARENA 45</span>
          <span className="venue-live">
  <span className="venue-live-dot" />
  LIVE NOW
</span>
        </div>

        <div className="screen-kpis">
          <div className="screen-kpi">
            <b>78%</b>
            <span>OCCUPANCY</span>
          </div>

          <div className="screen-kpi">
            <b>₹84K</b>
            <span>WEEK REVENUE</span>
          </div>

          <div className="screen-kpi">
            <b>31</b>
            <span>PACEE MATCHES</span>
          </div>
        </div>
      </div>
    </Reveal>
  </div>
</section>


      <section className="final-cta" id="download">
        <div className="container wrap">
          <div>
            <div className="eyebrow" style={{ ["--orange" as string]: "#fff" }}>
              Your next game is already happening
            </div>
            <h2>Go play.</h2>
          </div>
          <div className="actions">
            <FindGameLink className="btn btn-white">
              Find a game →
            </FindGameLink>
            <a className="btn btn-dark" href="#">
              Get the PACEE app ↗
            </a>
          </div>
        </div>
      </section>
      </main>
  );
}

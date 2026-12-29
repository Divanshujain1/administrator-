import type { Metadata } from "next";
import Link from "next/link";
import ActivityTabs from "@/components/ActivityTabs";
import CityPulse from "@/components/CityPulse";
import FindGameLink from "@/components/FindGameLink";
import HeroNote from "@/components/HeroNote";
import HeroStage from "@/components/HeroStage";
import HomeEventsGrid from "@/components/HomeEventsGrid";
import HomeVenueList from "@/components/HomeVenueList";
import PublicVenueDirectory from "@/components/PublicVenueDirectory";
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
                  How it works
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
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 24 }}>
            <div>
              <Reveal className="eyebrow" style={{ ["--orange" as string]: "#fff" }}>
                The problem we fix
              </Reveal>
              <Reveal as="h2" className="section-title">
                Playing shouldn&apos;t depend on your existing friend circle.
              </Reveal>
              <Reveal as="p" style={{ color: "rgba(255,255,255,.86)", fontSize: 17, maxWidth: 440, lineHeight: 1.55 }}>
                Your usual crew bailed? Jump into a real, verified match near you in seconds.
              </Reveal>
            </div>
            <Reveal className="hero-actions">
              <FindGameLink className="btn btn-white">Find a game today →</FindGameLink>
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
              <Reveal className="eyebrow">How it works</Reveal>
              <Reveal as="h2" className="section-title">
                Show up. Play. Repeat.
              </Reveal>
            </div>
            <Reveal as="p" className="subhead">
              Pick a game, check who&apos;s playing, and get on the court in minutes.
            </Reveal>
          </div>
          <div className="journey">
            <Reveal as="article" className="journey-step">
              <span className="n">01</span>
              <h3>Discover</h3>
              <p>Pick your sport, skill level, and neighbourhood.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">02</span>
              <h3>Join</h3>
              <p>Check the venue, slot time, and who&apos;s already in.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">03</span>
              <h3>Trust</h3>
              <p>Verified profiles and show-up scores keep games reliable.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">04</span>
              <h3>Squad</h3>
              <p>Turn good matches into regular weekly squads.</p>
            </Reveal>
            <Reveal as="article" className="journey-step">
              <span className="n">05</span>
              <h3>Repeat</h3>
              <p>Book the next slot together in a couple of taps.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section identity">
        <div className="container identity-grid">
          <div>
            <Reveal className="eyebrow">Your sports identity</Reveal>
            <Reveal as="h2" className="section-title">
              Built for the court, not the feed.
            </Reveal>
            <Reveal as="p" className="subhead">
              Your sports, skill levels, availability, and show-up record — all in one profile players actually trust.
            </Reveal>
            <Reveal className="hero-actions">
              <Link className="btn btn-primary" href="/discover">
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
                <img src="/assets/sports/padel.jpg" alt="PACEE player card preview" />
                <span className="verify" aria-hidden="true">
                  <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 5 5L20 7" />
                  </svg>
                </span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="profile-name">Your Player Card</div>
                <div className="profile-meta">Sports, skill level &amp; availability</div>
              </div>
              <span className="profile-pill">Verified</span>
            </div>
            <div className="profile-pillars">
              <div className="profile-pillar">
                <strong>Sports &amp; level</strong>
                <span>Tag what you play</span>
              </div>
              <div className="profile-pillar">
                <strong>Show-up record</strong>
                <span>Earned on the court</span>
              </div>
              <div className="profile-pillar">
                <strong>Availability</strong>
                <span>Share free windows</span>
              </div>
              <div className="profile-pillar">
                <strong>Play Calls</strong>
                <span>1-tap game invites</span>
              </div>
            </div>
            <div className="profile-panel">
              <strong>Sports you can rep</strong>
              <div className="profile-trust-chips">
                <span className="profile-trust-chip">Football</span>
                <span className="profile-trust-chip">Padel</span>
                <span className="profile-trust-chip">Badminton</span>
                <span className="profile-trust-chip">Pickleball</span>
                <span className="profile-trust-chip">Cricket</span>
              </div>
            </div>
            <div className="profile-panel profile-panel-cta">
              <div>
                <strong>Make it yours</strong>
                <div className="small">Set your sports, city, and bio in under a minute.</div>
              </div>
              <Link className="btn btn-dark btn-sm" href="/profile">
                Open profile →
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <CityPulse />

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
                <div className="icon-circle" aria-hidden="true">
                  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3Z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </div>
                <h3>Verified profiles</h3>
                <p>Real players, verified before you share the court.</p>
              </Reveal>
              <Reveal as="article" className="trust-card">
                <div className="icon-circle" aria-hidden="true">
                  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </div>
                <h3>Reliability score</h3>
                <p>Track show-ups, late cancellations, and no-show history.</p>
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
          <Reveal as="aside" className="trust-quote trust-quote-photo">
            <div className="trust-quote-inner">
              <div className="eyebrow" style={{ ["--orange" as string]: "#FA4402", color: "#fff" }}>
                Discover players
              </div>
              <h3>Meet before you play.</h3>
              <p>Check sports, skill level, and reliability — then send a Play Call in one tap.</p>
              <Link className="btn btn-primary" href="/discover">
                Explore players →
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section events">
        <div className="container">
          <div className="live-head">
            <div>
              <Reveal className="eyebrow">Events worth showing up for</Reveal>
              <Reveal as="h2" className="section-title">
                Tournaments, mixers, and open sessions.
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
        Browse nearby turfs and courts by sport, distance, and open slots.
      </Reveal>

      <HomeVenueList />
      <PublicVenueDirectory />
    </div>

    <Reveal className="venue-feature venue-feature-photo">
      <div className="eyebrow" style={{ color: "#fff" }}>For venue owners</div>

      <h2 className="section-title">
        Fill every court. Every day.
      </h2>

      <p style={{ maxWidth: 520, color: "rgba(255,255,255,.82)", fontSize: 16, lineHeight: 1.55 }}>
        List your turf or courts on PACEE to manage hourly slots, track bookings, and bring active local squads to your venue.
      </p>

      <Link className="btn btn-primary" href="/business">
        Partner with us →
      </Link>

    </Reveal>
  </div>
</section>


      <section className="final-cta" id="download">
        <div className="container wrap">
          <div>
            <div className="eyebrow" style={{ ["--orange" as string]: "#fff" }}>
              Find your next game
            </div>
            <h2>Go play.</h2>
          </div>
          <div className="actions">
            <FindGameLink className="btn btn-white">
              Find a game →
            </FindGameLink>
            <Link className="btn btn-dark" href="/events">Browse events ↗</Link>
          </div>
        </div>
      </section>
      </main>
  );
}

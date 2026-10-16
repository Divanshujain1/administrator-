import type { Metadata } from "next";
import Link from "next/link";
import ActivityTabs from "@/components/ActivityTabs";
import FindGameLink from "@/components/FindGameLink";
import HomeMapClient from "@/components/HomeMapClient";
import Reveal from "@/components/Reveal";
import RevealLink from "@/components/RevealLink";
import Ticker from "@/components/Ticker";
import WelcomeReveal from "@/components/WelcomeReveal";

export const metadata: Metadata = {
  title: "PACEE — Never Play Alone Again",
  description: "Find players, games, venues and sports communities around you with PACEE.",
};

export default function HomePage() {
  return (
    <main>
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
                <FindGameLink className="btn btn-primary">
                  Find a game <span className="arrow">→</span>
                </FindGameLink>
                <a className="btn btn-ghost" href="#how">
                  See how PACEE works
                </a>
              </Reveal>
              <Reveal className="hero-note">
                <div className="dots">
                  <i className="dot"></i>
                  <i className="dot"></i>
                  <i className="dot"></i>
                </div>
                <span>Built for people who want to keep playing — even when friends are busy.</span>
              </Reveal>
            </div>
            <Reveal className="hero-stage">
              <div className="court-lines"></div>
              <div className="stage-label">
                <span className="pulse"></span>Live in Pune
              </div>
              <div className="floating-badge">DEMO · 43 players looking tonight</div>
              <div className="floating-badge two">DEMO · 3 games just confirmed</div>
              <article className="match-card a">
                <span className="demo-badge">DEMO</span>
                <div className="card-top">
                  <span className="sport-chip">FOOTBALL</span>
                  <span className="small">2.4 km</span>
                </div>
                <h3 className="match-title">Friday 5v5 · Hinjewadi</h3>
                <div className="match-meta">Tonight · 8:00 PM · Intermediate</div>
                <div className="join-row">
                  <div className="avatars">
                    <i className="avatar"></i>
                    <i className="avatar"></i>
                    <i className="avatar"></i>
                    <i className="avatar more">+7</i>
                  </div>
                  <span className="mini-btn">2 spots left →</span>
                </div>
              </article>
              <article className="match-card b">
                <span className="demo-badge">DEMO</span>
                <div className="card-top">
                  <span className="sport-chip">BADMINTON</span>
                  <span className="small">4.8★ venue</span>
                </div>
                <h3 className="match-title">Evening Social · Baner</h3>
                <div className="match-meta">Tomorrow · 7:00 PM · Beginner friendly</div>
                <div className="join-row">
                  <div className="avatars">
                    <i className="avatar"></i>
                    <i className="avatar"></i>
                    <i className="avatar more">+4</i>
                  </div>
                  <span className="mini-btn">Join →</span>
                </div>
              </article>
              <Link aria-label="View Padel Mixer event details" className="match-card c" href="/padel-mixer">
                <div className="card-top">
                  <span className="sport-chip">PADEL MIXER</span>
                </div>
                <h3 className="match-title">Sunday · Deuce&SmasH, Baner</h3>
                <div className="match-meta">21 Sep · 5:00–8:00 PM · 16 players</div>
                <div className="join-row">
                  <span>Refreshments included</span>
                  <span className="mini-btn">View event →</span>
                </div>
              </Link>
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
                Explore players →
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
        <div className="container city-grid">
          <div>
            <Reveal className="eyebrow">Local by design</Reveal>
            <Reveal as="h2" className="section-title">
              See your city playing.
            </Reveal>
            <Reveal as="p" className="subhead">
              PACEE turns a city into a live sports map — games, people, communities, venues and events in one place.
            </Reveal>
            <Reveal className="city-list">
              <div className="city-item">
                <b>Hinjewadi</b>
                <span>14 games tonight</span>
              </div>
              <div className="city-item">
                <b>Baner</b>
                <span>9 games · 3 events</span>
              </div>
              <div className="city-item">
                <b>Wakad</b>
                <span>11 games · 82 active players</span>
              </div>
              <div className="city-item">
                <b>Kothrud</b>
                <span>7 games · 6 venues</span>
              </div>
            </Reveal>
          </div>
          <HomeMapClient />
        </div>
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
              <Reveal as="article" className="trust-card is-coming">
                <div className="blurred-content">
                  <div className="icon-circle">♀</div>
                  <h3>Women-first controls</h3>
                  <p>Women-only games, privacy and Guardian features.</p>
                </div>
                <div className="coming-label">
                  <span>Coming soon</span>
                </div>
              </Reveal>
              <Reveal as="article" className="trust-card is-coming">
                <div className="blurred-content">
                  <div className="icon-circle">↗</div>
                  <h3>Mutual context</h3>
                  <p>See mutual players, squads, hosts and past games.</p>
                </div>
                <div className="coming-label">
                  <span>Coming soon</span>
                </div>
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
              Explore events →
            </RevealLink>
          </div>
          <div className="event-grid">
            <RevealLink aria-label="Open Padel Mixer event details" className="event-large with-image" href="/padel-mixer">
              <img alt="PACEE Padel Mixer" className="event-cover" src="/assets/padel-mixer-current.png" />
              <div className="fill">16 players</div>
              <div className="event-content">
                <div className="event-meta">
                  <span>SUN 21 SEP 2026</span>
                  <span>DEUCE&SMASH · BANER</span>
                  <span>PADEL</span>
                </div>
                <h3>Padel Mixer</h3>
                <div className="event-meta">
                  <span>5:00 PM – 8:00 PM</span>
                  <span>Refreshments provided</span>
                  <span>Play · Meet · Connect</span>
                </div>
              </div>
            </RevealLink>
            <div className="event-small">
              <Reveal as="article" className="event-mini orange">
                <span className="visual-tag">SOCIAL</span>
                <div style={{ position: "absolute", bottom: 22 }}>
                  <h3>Sunday Badminton Mixer</h3>
                  <div className="event-meta">
                    <span>48 players</span>
                    <span>Beginner friendly</span>
                  </div>
                </div>
                <span className="demo-badge">DEMO</span>
              </Reveal>
              <Reveal as="article" className="event-mini">
                <span className="visual-tag">OPEN DAY</span>
                <div style={{ position: "absolute", bottom: 22 }}>
                  <h3>Pickleball Discovery Day</h3>
                  <div className="event-meta">
                    <span>Free entry</span>
                    <span>Wakad</span>
                  </div>
                </div>
                <span className="demo-badge">DEMO</span>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container venues-grid">
          <div>
            <Reveal className="eyebrow">Places that keep communities moving</Reveal>
            <Reveal as="h2" className="section-title">
              Find the people. Find the place.
            </Reveal>
            <Reveal as="p" className="subhead">
              Browse venues around the same way you browse games — by sport, distance, availability and real player activity.
            </Reveal>
            <Reveal className="venue-list">
              <article className="venue-row">
                <span className="demo-badge">DEMO</span>
                <div className="venue-thumb"></div>
                <div>
                  <h3>Arena 45</h3>
                  <p>Football · Box Cricket · Hinjewadi · 4.8★</p>
                </div>
                <span className="price">₹900/hr</span>
              </article>
              <article className="venue-row">
                <span className="demo-badge">DEMO</span>
                <div className="venue-thumb" style={{ background: "linear-gradient(135deg,#FA4402,#ff9568)" }}></div>
                <div>
                  <h3>Shuttle House</h3>
                  <p>6 badminton courts · Baner · Available tonight</p>
                </div>
                <span className="price">₹450/hr</span>
              </article>
              <article className="venue-row">
                <span className="demo-badge">DEMO</span>
                <div className="venue-thumb" style={{ background: "linear-gradient(135deg,#173E32,#5f9d80)" }}></div>
                <div>
                  <h3>Pickle District</h3>
                  <p>Pickleball · Café · Parking · Wakad</p>
                </div>
                <span className="price">₹600/hr</span>
              </article>
            </Reveal>
          </div>
          <Reveal className="venue-feature">
            <div className="eyebrow">For venue owners</div>
            <h2 className="section-title">
              Something new is coming for sports venues.
            </h2>
            <p style={{ maxWidth: 520, color: "rgba(255,255,255,.62)" }}>
              PACEE is building a business experience for venue partners. Early access conversations are open.
            </p>
            <Link className="btn btn-primary" href="/business">
              For Business →
            </Link>
            <div className="screen venue-teaser-screen">
              <div className="screen-top">
                <span>VENUEOS · ARENA 45</span>
                <span>LIVE</span>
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
              <div className="screen-chart"></div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section stories">
        <div className="container">
          <Reveal className="eyebrow">Proof should look like behaviour</Reveal>
          <Reveal as="h2" className="section-title">
            Community stories, not generic testimonials.
          </Reveal>
          <div className="story-grid">
            <Reveal as="article" className="story">
              <span className="demo-badge">DEMO</span>
              <div className="quote">“Moved to Pune. Played three days later.”</div>
              <div className="result">
                <div>
                  <strong>7</strong>
                  <span>Games</span>
                </div>
                <div>
                  <strong>12</strong>
                  <span>Teammates</span>
                </div>
                <div>
                  <strong>1</strong>
                  <span>Squad</span>
                </div>
              </div>
              <div className="who">Rahul · Football</div>
            </Reveal>
            <Reveal as="article" className="story">
              <span className="demo-badge">DEMO</span>
              <div className="quote">“Our Friday football stopped getting cancelled.”</div>
              <div className="result">
                <div>
                  <strong>31</strong>
                  <span>Matches</span>
                </div>
                <div>
                  <strong>88%</strong>
                  <span>Attendance</span>
                </div>
              </div>
              <div className="who">Weekend Ballers · Hinjewadi</div>
            </Reveal>
            <Reveal as="article" className="story">
              <span className="demo-badge">DEMO</span>
              <div className="quote">“One game turned into a regular group.”</div>
              <div className="result">
                <div>
                  <strong>16</strong>
                  <span>Players</span>
                </div>
                <div>
                  <strong>3</strong>
                  <span>Repeat sessions</span>
                </div>
              </div>
              <div className="who">PACEE Community · DEMO</div>
            </Reveal>
          </div>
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

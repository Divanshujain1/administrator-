
import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import GroupMergerUI from "./GroupMergerUI";

export const metadata: Metadata = {
  title: "Community — PACEE",
  description: "Explore sports communities, venues, and group merger opportunities on PACEE.",
};

export default function CommunitiesPage() {
  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <div className="community-hero">
            <div style={{ position: "relative", zIndex: 1 }}>
              <div className="eyebrow">Community is the product</div>
              <h1>
                Find your sports people — and where they play.
              </h1>
              <p
                className="subhead"
                style={{ color: "rgba(255,255,255,.65)" }}
              >
                Squads, local groups, recurring games and the venues that help
                those communities keep moving — under one roof.
              </p>
              <div className="community-subnav">
                <a href="#communities">Communities</a>
                <a href="#group-merger-title">Group Merger</a>
                <a href="#venues">Venues</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Group Merger UI — client-side preview, ready for API integration */}
      <GroupMergerUI />

      <section className="section" id="communities">
        <div className="container">
          <div className="live-head">
            <div>
              <div className="eyebrow">Explore communities</div>
              <h2 className="section-title">
                People who keep showing up.
              </h2>
              <p className="subhead">
                The communities below are sample previews. Public community
                discovery and membership are not connected to a live API yet.
              </p>
            </div>
          </div>

          <div className="listing-grid">
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#171715" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">FOOTBALL</span>
              </div>
              <div className="body">
                <h3>Weekend Ballers</h3>
                <div className="info">Hinjewadi · 22 members</div>
                <div className="bottom">
                  <span>31 matches together</span>
                  <span className="btn btn-dark" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#FA4402" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">BADMINTON</span>
              </div>
              <div className="body">
                <h3>Pune Shuttle Club</h3>
                <div className="info">Baner · 64 members</div>
                <div className="bottom">
                  <span>4 games this week</span>
                  <span className="btn btn-dark" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#173E32" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">COMMUNITY</span>
              </div>
              <div className="body">
                <h3>She Plays Pune</h3>
                <div className="info">Multi-sport · 128 members</div>
                <div className="bottom">
                  <span>Preview community</span>
                  <span className="btn btn-dark" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#dad8cf" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">BEGINNER</span>
              </div>
              <div className="body">
                <h3>First Serve</h3>
                <div className="info">Pickleball · Wakad</div>
                <div className="bottom">
                  <span>2 sessions this week</span>
                  <span className="btn btn-dark" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#222" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">RUNNING</span>
              </div>
              <div className="body">
                <h3>Sunrise Miles</h3>
                <div className="info">Aundh · 91 members</div>
                <div className="bottom">
                  <span>Sun 6 AM weekly</span>
                  <span className="btn btn-dark" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#FA4402" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">CORPORATE</span>
              </div>
              <div className="body">
                <h3>Pune Tech League</h3>
                <div className="info">8 companies</div>
                <div className="bottom">
                  <span>Preview only</span>
                  <span className="btn btn-dark" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section
        className="section"
        id="venues"
        style={{ background: "#fff" }}
      >
        <div className="container">
          <div className="live-head">
            <div>
              <div className="eyebrow">Venue discovery</div>
              <h2 className="section-title">
                Where your community plays.
              </h2>
              <p className="subhead">
                The cards below are sample previews, not live venue results.
                Browse PACEE&apos;s venue listings to search, check availability,
                and book.
              </p>
              <Link className="btn btn-primary" href="/venues">
                Browse live venues →
              </Link>
            </div>
          </div>

          <div className="listing-grid">
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#171715" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">VERIFIED</span>
              </div>
              <div className="body">
                <h3>Arena 45</h3>
                <div className="info">
                  Hinjewadi · Football · Box Cricket
                </div>
                <div className="bottom">
                  <span>
                    <b>₹900/hr</b>
                    <br />
                    <small>4.8★ · 214 plays</small>
                  </span>
                  <span className="btn btn-primary" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#FA4402" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">AVAILABLE NOW</span>
              </div>
              <div className="body">
                <h3>Shuttle House</h3>
                <div className="info">Baner · 6 badminton courts</div>
                <div className="bottom">
                  <span>
                    <b>₹450/hr</b>
                    <br />
                    <small>4.8★ · 382 plays</small>
                  </span>
                  <span className="btn btn-primary" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#173E32" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">NEW</span>
              </div>
              <div className="body">
                <h3>Pickle District</h3>
                <div className="info">Wakad · Pickleball · Café</div>
                <div className="bottom">
                  <span>
                    <b>₹600/hr</b>
                    <br />
                    <small>4.9★ · 96 plays</small>
                  </span>
                  <span className="btn btn-primary" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#dad8cf" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">TOP RATED</span>
              </div>
              <div className="body">
                <h3>Court 7</h3>
                <div className="info">Kothrud · Badminton · TT</div>
                <div className="bottom">
                  <span>
                    <b>₹380/hr</b>
                    <br />
                    <small>4.9★ · 441 plays</small>
                  </span>
                  <span className="btn btn-primary" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#222" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">INDOOR</span>
              </div>
              <div className="body">
                <h3>The Cage</h3>
                <div className="info">Viman Nagar · Football</div>
                <div className="bottom">
                  <span>
                    <b>₹1,200/hr</b>
                    <br />
                    <small>4.7★ · 173 plays</small>
                  </span>
                  <span className="btn btn-primary" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#FA4402" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">PACEE PARTNER</span>
              </div>
              <div className="body">
                <h3>North Star Arena</h3>
                <div className="info">Aundh · Multi-sport</div>
                <div className="bottom">
                  <span>
                    <b>₹700/hr</b>
                    <br />
                    <small>4.8★ · 302 plays</small>
                  </span>
                  <span className="btn btn-primary" aria-disabled="true">
                    Sample only
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </main>
  );
}

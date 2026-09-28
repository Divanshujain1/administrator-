import type { Metadata } from "next";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = {
  title: "For Business — PACEE",
  description: "PACEE for venues, organisers and people building sport.",
};

export default function BusinessPage() {
  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <div className="business-hero">
            <div className="business-grid">
              <div>
                <div className="eyebrow">PACEE for business</div>
                <h1 style={{ fontSize: "clamp(58px,8vw,116px)", margin: "20px 0", lineHeight: 0.86, letterSpacing: "-.07em" }}>
                  Build sport with us.
                </h1>
                <p className="subhead" style={{ color: "rgba(255,255,255,.63)" }}>
                  For venues, organisers and people who want to help build better sports communities. We’re opening early conversations before the full business platform launches.
                </p>
                <div className="hero-actions">
                  <a className="btn btn-primary" href="#contact">
                    Partner with PACEE →
                  </a>
                  <a className="btn btn-white" href="#organizers">
                    Power Organisers
                  </a>
                </div>
              </div>
              <div className="business-visual">
                <div className="screen venue-teaser-screen">
                  <div className="screen-top">
                    <span>PACEE BUSINESS</span>
                    <span>EARLY ACCESS</span>
                  </div>
                  <div className="screen-kpis">
                    <div className="screen-kpi">
                      <b>VENUE</b>
                      <span>PARTNERS</span>
                    </div>
                    <div className="screen-kpi">
                      <b>PO</b>
                      <span>ORGANISERS</span>
                    </div>
                    <div className="screen-kpi">
                      <b>TEAM</b>
                      <span>JOIN US</span>
                    </div>
                  </div>
                  <div className="screen-chart"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="venueos">
        <div className="container">
          <div className="eyebrow">Coming for venue partners</div>
          <h2 className="section-title">A better way to run and grow a sports venue.</h2>
          <p className="subhead">
            VenueOS is coming. We’re keeping the public story simple for now: better operations, stronger community connection and a more useful relationship between venues and players.
          </p>
          <div className="numbers">
            <Reveal as="article" className="number-card">
              <strong>01</strong>
              <h3>Venue Partners</h3>
              <p>Join PACEE early and help shape the venue-side experience before launch.</p>
            </Reveal>
            <Reveal as="article" className="number-card">
              <strong>02</strong>
              <h3>Early Access</h3>
              <p>Get updates and be considered for pilot launches and venue collaborations.</p>
            </Reveal>
            <Reveal as="article" className="number-card">
              <strong>03</strong>
              <h3>Community-led Growth</h3>
              <p>Connect the places people play with the people and events that keep them active.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section" id="organizers" style={{ background: "#FA4402", color: "#fff" }}>
        <div className="container">
          <div className="problem-grid">
            <div>
              <div className="eyebrow">Power Organisers</div>
              <h2 className="section-title">Host games. Build communities.</h2>
            </div>
            <div>
              <p style={{ fontSize: 28, lineHeight: 1.15, maxWidth: 560 }}>
                Power Organisers are hosts, captains, team leaders and event organisers who bring people together. PACEE plans to support great organisers with better visibility, coordination tools and an incentive model as the ecosystem grows.
              </p>
              <a className="btn btn-white" href="#contact">
                Register interest →
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="join">
        <div className="container">
          <div className="eyebrow">Join our startup</div>
          <h2 className="section-title">Want to build PACEE with us?</h2>
          <p className="subhead">
            We’re interested in people who care about sport, product, design, community and operations. If that sounds like you, start a conversation with the team.
          </p>
          <a className="btn btn-dark" href="#contact">
            I’m interested →
          </a>
        </div>
      </section>

      <section className="section identity" id="contact">
        <div className="container">
          <div className="eyebrow">Contact PACEE</div>
          <h2 className="section-title">Venue partner, organiser or future teammate?</h2>
          <p className="subhead">
            Use PACEE’s official contact details here for venue partnerships, Power Organiser interest, hiring and general business conversations.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#">
              Business enquiry →
            </a>
            <a className="btn btn-white" href="#">
              Join PACEE →
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

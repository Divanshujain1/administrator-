import type { Metadata } from "next";
import FilterBar from "@/components/FilterBar";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Play — PACEE",
  description: "Find games and players nearby.",
};

export default function PlayPage() {
  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <div className="eyebrow">Play on PACEE</div>
          <h1>Find something to play.</h1>
          <p className="subhead">Games that match your sport, skill, place and time — with people you can actually count on.</p>
          <FilterBar labels={["All sports", "Football", "Badminton", "Cricket", "Pickleball", "Basketball"]} />
        </div>
      </section>
      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          <div className="listing-grid">
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#171715" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">TONIGHT</span>
              </div>
              <div className="body">
                <h3>Friday 5v5 · Hinjewadi</h3>
                <div className="info">8:00 PM · Intermediate · ₹220</div>
                <div className="bottom">
                  <span>
                    <b>2 spots left</b>
                    <br />
                    <small>Host 96% reliable</small>
                  </span>
                  <a className="btn btn-primary" href="#">
                    Join →
                  </a>
                </div>
              </div>
            </Reveal>
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "linear-gradient(135deg,#FA4402,#ff7e47)" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">TOMORROW</span>
              </div>
              <div className="body">
                <h3>Badminton Social · Baner</h3>
                <div className="info">7:00 PM · Beginner friendly · ₹180</div>
                <div className="bottom">
                  <span>
                    <b>6 / 8 joined</b>
                    <br />
                    <small>Venue 4.8★</small>
                  </span>
                  <a className="btn btn-primary" href="#">
                    Join →
                  </a>
                </div>
              </div>
            </Reveal>
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#173E32" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">WEEKEND</span>
              </div>
              <div className="body">
                <h3>Pickleball Mix-in · Wakad</h3>
                <div className="info">Sat 9:30 AM · All levels · ₹250</div>
                <div className="bottom">
                  <span>
                    <b>4 spots left</b>
                    <br />
                    <small>Verified host</small>
                  </span>
                  <a className="btn btn-primary" href="#">
                    Join →
                  </a>
                </div>
              </div>
            </Reveal>
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#dad8cf" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">TONIGHT</span>
              </div>
              <div className="body">
                <h3>Box Cricket · Kothrud</h3>
                <div className="info">9:00 PM · Competitive · ₹300</div>
                <div className="bottom">
                  <span>
                    <b>7 / 10 joined</b>
                    <br />
                    <small>2 mutual players</small>
                  </span>
                  <a className="btn btn-primary" href="#">
                    Join →
                  </a>
                </div>
              </div>
            </Reveal>
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "#222" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">WOMEN ONLY</span>
              </div>
              <div className="body">
                <h3>She Plays Badminton</h3>
                <div className="info">Thu 8:00 PM · Baner · ₹160</div>
                <div className="bottom">
                  <span>
                    <b>3 spots left</b>
                    <br />
                    <small>Guardian enabled</small>
                  </span>
                  <a className="btn btn-primary" href="#">
                    Join →
                  </a>
                </div>
              </div>
            </Reveal>
            <Reveal as="article" className="listing-card">
              <span className="demo-badge">DEMO</span>
              <div className="visual" style={{ background: "linear-gradient(135deg,#ffb38f,#FA4402)" }}>
                <div className="field-lines"></div>
                <span className="visual-tag">OPEN GAME</span>
              </div>
              <div className="body">
                <h3>Sunday Basketball Run</h3>
                <div className="info">Sun 6:30 PM · Aundh · ₹150</div>
                <div className="bottom">
                  <span>
                    <b>8 / 12 joined</b>
                    <br />
                    <small>All levels</small>
                  </span>
                  <a className="btn btn-primary" href="#">
                    Join →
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

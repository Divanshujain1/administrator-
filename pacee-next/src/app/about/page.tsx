import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About — PACEE",
  description: "About PACEE and its mission.",
};

export default function AboutPage() {
  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <div className="eyebrow">About PACEE</div>
          <h1>We&apos;re building the social infrastructure for recreational sport.</h1>
          <p className="subhead">
            Millions of people want to play, but participation still depends on the right people, the right place and the right moment. PACEE is designed to bring those pieces together.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="eyebrow">What PACEE is here to make easier</div>
          <h2 className="section-title">Find a game. Find your people. Keep playing.</h2>
          <div className="numbers">
            <article className="number-card">
              <strong>Discovery</strong>
              <span>Find the right game, people and place.</span>
            </article>
            <article className="number-card">
              <strong>Trust</strong>
              <span>Know who you&apos;re playing with.</span>
            </article>
            <article className="number-card">
              <strong>Community</strong>
              <span>Turn a good match into something that repeats.</span>
            </article>
          </div>
        </div>
      </section>
      <section className="section identity">
        <div className="container">
          <div className="eyebrow">The PACEE idea</div>
          <h2 className="section-title">Sport should be easier to start — and easier to keep.</h2>
          <p className="subhead">
            That means reducing the friction between wanting to play and actually showing up: finding the right people, building trust, discovering the right place and creating a reason to play again.
          </p>
        </div>
      </section>
    </main>
  );
}

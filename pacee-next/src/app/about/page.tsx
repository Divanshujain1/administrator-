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
          <h1>Play more. Coordinate less.</h1>
          <p className="subhead">
            PACEE helps you find players, join games, and book courts near you.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="eyebrow">How we help</div>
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
            No flaky chats, no endless calls — just real matches, trusted players, and courts ready to book.
          </p>
        </div>
      </section>
    </main>
  );
}

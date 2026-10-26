import type { Metadata } from "next";
import Link from "next/link";
import CommunityGroupsUI from "./CommunityGroupsUI";

export const metadata: Metadata = {
  title: "Community — PACEE",
  description:
    "Discover sports groups and propose admin-approved group-to-group mergers on PACEE.",
};

export default function CommunitiesPage() {
  return (
    <main>
      <style>{`
        .community-hero .community-subnav {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 20px;
        }

        .community-hero .community-subnav a {
          display: inline-flex;
          align-items: center;
          padding: 9px 16px;
          border-radius: 999px;
          background: #ffffff;
          color: #171715;
          border: 2px solid #ffffff;
          font-size: 13px;
          font-weight: 750;
          text-decoration: none;
        }

        .community-hero .community-subnav a:hover {
          background: #fff0e9;
          border-color: #fa4402;
        }

        .community-hero .community-subnav a:focus-visible {
          outline: 3px solid #fa4402;
          outline-offset: 3px;
        }
      `}</style>

      <section className="page-hero">
        <div className="container">
          <div className="community-hero">
            <div style={{ position: "relative", zIndex: 1 }}>
              <div className="eyebrow">Community is the product</div>

              <h1>Find your sports people — and grow together.</h1>

              <p
                className="subhead"
                style={{ color: "rgba(255,255,255,.65)" }}
              >
                Discover real sports groups, connect communities, and let both
                groups’ admins decide when a merger makes sense.
              </p>

              <nav
                className="community-subnav"
                aria-label="Community sections"
              >
                <a href="#communities">Discover groups</a>
                <a href="#community-merger-title">Group merger</a>
                <Link href="/venues">Venues</Link>
              </nav>
            </div>
          </div>
        </div>
      </section>

      <div id="communities">
        <CommunityGroupsUI />
      </div>
    </main>
  );
}
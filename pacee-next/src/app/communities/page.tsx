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
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 18,
                }}
              >
                <div className="eyebrow">Community is the product</div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "9px 16px",
                    borderRadius: 999,
                    background: "#fff0cc",
                    border: "1px solid #e8bd68",
                    color: "#805000",
                    fontSize: 12,
                    fontWeight: 900,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    boxShadow: "0 4px 14px rgba(138, 87, 0, 0.16)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      background: "#d89520",
                      boxShadow: "0 0 0 3px rgba(216, 149, 32, 0.18)",
                    }}
                  />
                  Coming Soon
                </span>
              </div>

              <h1 style={{ marginTop: 0 }}>
                Find your sports people — and grow together.
              </h1>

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

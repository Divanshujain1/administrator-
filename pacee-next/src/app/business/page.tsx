import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import VenueOsHeroDemo from "@/app/business/VenueOsHeroDemo";
import {
  venueOsCapabilities,
  venueOsEnquire,
  venueOsSections,
} from "@/data/venueos";

export const metadata: Metadata = {
  title: "VenueOS — For Business",
  description:
    "VenueOS is the beta operations workspace for sports venues — bookings, memberships, events, staff, and more. Enquire about early access.",
};

const featured = venueOsCapabilities.filter((c) => c.featured);
const rest = venueOsCapabilities.filter((c) => !c.featured);

export default function BusinessPage() {
  return (
    <main className="venueos-page">
      <section className="page-hero venueos-hero">
        <div className="container">
          <div className="venueos-hero-grid">
            <div>
              <div className="venueos-badge-row">
                <span className="eyebrow">VenueOS</span>
                <span className="venueos-beta">Beta</span>
              </div>
              <h1>Your venue. Every operation. One system.</h1>
              <p className="venueos-hero-copy">
                From bookings and facilities to memberships, academies, events, and staff
                permissions, VenueOS brings your sports business together in one workspace.
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary" href={`#${venueOsSections.capabilities}`}>
                  Explore VenueOS
                </a>
                <a className="btn btn-dark" href={venueOsEnquire.href}>
                  {venueOsEnquire.label}
                </a>
              </div>
              <p className="venueos-enquire-note">{venueOsEnquire.note}</p>
            </div>

            <VenueOsHeroDemo />
          </div>
        </div>
      </section>

      <section className="section venueos-capabilities" id={venueOsSections.capabilities}>
        <div className="container">
          <div className="venueos-section-head">
            <div className="eyebrow">Capabilities</div>
            <h2 className="section-title">What VenueOS covers today</h2>
            <p className="subhead">
              Built for turf and court operators, multi-sport clubs, academies, and organisations
              running one or many venues — with honest scope on what is ready versus still growing.
            </p>
          </div>

          <div className="venueos-feature-strip">
            {featured.map((item) => (
              <Reveal as="article" key={item.id} className="venueos-feature">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </Reveal>
            ))}
          </div>

          <div className="venueos-cap-list">
            {rest.map((item, index) => (
              <Reveal as="article" key={item.id} className="venueos-cap-row">
                <span className="venueos-cap-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section venueos-multi" id={venueOsSections.multiVenue}>
        <div className="container venueos-multi-grid">
          <div>
            <div className="eyebrow">Multi-venue</div>
            <h2 className="section-title">One organisation. Many venues. Clear access.</h2>
            <p className="subhead">
              Manage your organisation&apos;s venues while giving every team member access
              appropriate to their responsibilities. Staff invitations specify a venue and role;
              active assignments determine what they can see and do.
            </p>
          </div>
          <figure className="venueos-tree-figure">
            <figcaption className="venueos-diagram-label">
              Access model diagram — organisation → venues → roles
            </figcaption>
            <div
              className="venueos-tree venueos-diagram"
              role="img"
              aria-label="Diagram: one organisation contains multiple venues; staff roles such as owner, manager, staff, and finance team are assigned per venue."
            >
              <div className="venueos-tree-node root">Organisation</div>
              <div className="venueos-tree-connector" aria-hidden="true" />
              <div className="venueos-tree-branches">
                <div className="venueos-tree-node">Venue A</div>
                <div className="venueos-tree-node">Venue B</div>
                <div className="venueos-tree-node">Venue C</div>
              </div>
              <div className="venueos-tree-connector short" aria-hidden="true" />
              <div className="venueos-tree-staff">
                <span>Owner</span>
                <span>Manager</span>
                <span>Staff</span>
                <span>Finance team</span>
              </div>
            </div>
          </figure>
        </div>
      </section>

      <section className="section venueos-pacee" id={venueOsSections.pacee}>
        <div className="container venueos-pacee-grid">
          <div>
            <div className="eyebrow">PACEE + VenueOS</div>
            <h2 className="section-title">Players on PACEE. Operations on VenueOS.</h2>
            <p className="subhead">
              PACEE is the player-facing experience for finding games and community. VenueOS is the
              operational workspace for the business running the venue. Together they connect the
              places people play with the people who run them.
            </p>
            <Link className="btn btn-white" href="/">
              Explore PACEE for players
            </Link>
          </div>
        </div>
      </section>

      <section className="section venueos-enquire" id={venueOsSections.enquire}>
        <div className="container venueos-enquire-wrap">
          <div>
            <div className="eyebrow">Early access</div>
            <h2 className="section-title">Bring your venue operations together.</h2>
            <p className="subhead">
              Discover how VenueOS can help you manage your sports business from one workspace.
              We&apos;re in beta and taking early conversations with venue owners and operators.
            </p>
          </div>
          <div className="venueos-enquire-actions">
            <a className="btn btn-primary" href={venueOsEnquire.href}>
              {venueOsEnquire.label}
            </a>
            <p className="venueos-enquire-note">{venueOsEnquire.note}</p>
          </div>
        </div>
      </section>
    </main>
  );
}

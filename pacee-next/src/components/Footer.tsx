import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="brand" href="/">
              <img src="/assets/pacee-mark.png" alt="PACEE" />
              <span>PACEE</span>
            </Link>
            <p>Building the social infrastructure for recreational sport. Never Play Alone Again.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link href="/play">Play</Link>
            <Link href="/communities">Community</Link>
            <Link href="/events">Events</Link>
          </div>
          <div>
            <h4>For business</h4>
            <Link href="/business">VenueOS</Link>
            <Link href="/business#capabilities">Capabilities</Link>
            <Link href="/business#enquire">Enquire</Link>
          </div>
          <div>
            <h4>PACEE</h4>
            <Link href="/about">About</Link>
            <a href="#">Safety</a>
            <a href="mailto:hello@pacee.in?subject=PACEE%20careers">Careers</a>
            <a href="mailto:hello@pacee.in">Contact</a>
          </div>
          <div>
            <h4>Legal</h4>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/delete-account">Delete Account</Link>
            <a href="#">Community Guidelines</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Pacee Arena Private Limited</span>
          <span>pacee.in · Never Play Alone Again.</span>
        </div>
      </div>
    </footer>
  );
}

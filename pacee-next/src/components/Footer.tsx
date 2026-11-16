
import Link from "next/link";

const footerConfig = {
  brand: {
    name: "PACEE",
    logo: "/assets/pacee-mark.png",
    description:
      "Building the social infrastructure for recreational sport. Never Play Alone Again.",
  },
  sections: [
    {
      title: "Explore",
      links: [
        { label: "Play", href: "/play" },
        { label: "Community", href: "/communities" },
        { label: "Events", href: "/events" },
      ],
    },
    {
      title: "For business",
      links: [
        { label: "VenueOS", href: "/business" },
        { label: "Capabilities", href: "/business#capabilities" },
        { label: "Enquire", href: "/business#enquire" },
      ],
    },
    {
      title: "PACEE",
      links: [
        { label: "About", href: "/about" },
        { label: "Safety", href: "/terms#sports" },
        {
          label: "Careers",
          href: "mailto:hello@pacee.in?subject=PACEE%20careers",
          external: true,
        },
        {
          label: "Contact",
          href: "mailto:info@pacee.in",
          external: true,
        },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy", href: "/privacy" },
        { label: "Terms", href: "/terms" },
        { label: "Delete Account", href: "/delete-account" },
        { label: "Community Guidelines", href: "/terms#acceptable-use" },
      ],
    },
  ],
  company: "Pacee Arena Private Limited",
  website: "pacee.in",
  tagline: "Never Play Alone Again.",
};

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="brand" href="/">
              <img src={footerConfig.brand.logo} alt={footerConfig.brand.name} />
              <span>{footerConfig.brand.name}</span>
            </Link>

            <p>{footerConfig.brand.description}</p>
          </div>

          {footerConfig.sections.map((section) => (
            <div className="footer-column" key={section.title}>
              <h4>{section.title}</h4>

              {section.links.map((link) =>
                link.external ? (
                  <a href={link.href} key={link.label}>
                    {link.label}
                  </a>
                ) : (
                  <Link href={link.href} key={link.label}>
                    {link.label}
                  </Link>
                )
              )}
            </div>
          ))}
        </div>

        <div className="footer-bottom">
          <span>
            © {currentYear} {footerConfig.company}
          </span>

          <span>
            <a className="footer-bottom-link" href="https://pacee.in">
              {footerConfig.website}
            </a>{" "}· {footerConfig.tagline}
          </span>
        </div>
      </div>
    </footer>
  );
}

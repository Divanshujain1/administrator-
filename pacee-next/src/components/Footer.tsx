const groups = [
  { title: "Explore", links: [["Play", "https://pacee.in/play"], ["Community", "https://pacee.in/communities"], ["Events", "https://pacee.in/events"]] },
  { title: "For business", links: [["VenueOS", "https://pacee.in/business"], ["Capabilities", "https://pacee.in/business#capabilities"], ["Enquire", "https://pacee.in/business#enquire"]] },
  { title: "PACEE", links: [["About", "https://pacee.in/about"], ["Safety", "https://pacee.in/terms#sports"], ["Careers", "mailto:hello@pacee.in?subject=PACEE%20careers"], ["Contact", "mailto:info@pacee.in"]] },
  { title: "Legal", links: [["Privacy", "https://pacee.in/privacy"], ["Terms", "https://pacee.in/terms"], ["Delete Account", "https://pacee.in/delete-account"], ["Community Guidelines", "https://pacee.in/terms#acceptable-use"]] },
] as const;

export default function Footer() {
  return <footer className="footer"><div className="container"><div className="footer-grid">
    <div className="footer-brand"><a className="brand" href="https://pacee.in/"><img src="https://pacee.in/assets/pacee-mark.png" alt="PACEE"/><span>PACEE</span></a><p>Building the social infrastructure for recreational sport. Never Play Alone Again.</p></div>
    {groups.map((group) => <div className="footer-column" key={group.title}><h4>{group.title}</h4>{group.links.map(([label, href]) => <a href={href} key={label}>{label}</a>)}</div>)}
  </div><div className="footer-bottom"><span>© {new Date().getFullYear()} Pacee Arena Private Limited</span><span><a className="footer-bottom-link" href="https://pacee.in/">pacee.in</a> · Never Play Alone Again.</span></div></div></footer>;
}

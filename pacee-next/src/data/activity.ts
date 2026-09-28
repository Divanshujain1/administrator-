export type ActivityItem = {
  demo?: boolean;
  tone: "" | "orange" | "green" | "light";
  tag: string;
  title: string;
  meta: string;
  foot: string;
  action: string;
  href?: string;
};

export const activityData: Record<"games" | "communities" | "events" | "venues", ActivityItem[]> = {
  games: [
    { demo: true, tone: "orange", tag: "Tonight", title: "5v5 Football · Hinjewadi", meta: "8:00 PM · Intermediate · 2.4 km", foot: "10 / 12 joined", action: "Join game" },
    { demo: true, tone: "green", tag: "Tomorrow", title: "Badminton Social · Baner", meta: "7:00 PM · Beginner friendly", foot: "6 / 8 joined", action: "View game" },
    { demo: true, tone: "light", tag: "Weekend", title: "Pickleball Mix-in · Wakad", meta: "Sat 9:30 AM · All levels", foot: "4 spots left", action: "Join game" },
    { demo: true, tone: "", tag: "Tonight", title: "Box Cricket · Kothrud", meta: "9:00 PM · Competitive", foot: "7 / 10 joined", action: "View game" },
  ],
  communities: [
    { demo: true, tone: "", tag: "Squad", title: "Weekend Ballers", meta: "Football · Hinjewadi · 22 members", foot: "31 matches played", action: "View squad" },
    { demo: true, tone: "orange", tag: "Community", title: "Pune Shuttle Club", meta: "Badminton · 64 members", foot: "4 games this week", action: "Explore" },
    { demo: true, tone: "green", tag: "Community", title: "She Plays Pune", meta: "Multi-sport · Curated hosts", foot: "128 members", action: "Explore" },
    { demo: true, tone: "light", tag: "Beginner", title: "Pickleball First Serve", meta: "Wakad · 38 members", foot: "2 events this week", action: "Explore" },
  ],
  events: [
    { tone: "orange", tag: "Featured", title: "Padel Mixer", meta: "Sun 21 Sep · Deuce&SmasH, Baner · 5–8 PM", foot: "Limited to 16 players", action: "View event", href: "/padel-mixer" },
    { demo: true, tone: "", tag: "Social", title: "Sunday Badminton Mixer", meta: "Demo event · Baner", foot: "Preview only", action: "Explore" },
    { demo: true, tone: "green", tag: "Open day", title: "Pickleball Discovery Day", meta: "Demo event · Wakad", foot: "Preview only", action: "Explore" },
    { demo: true, tone: "light", tag: "Tournament", title: "Pune Community Cup", meta: "Demo event · Multi-sport", foot: "Preview only", action: "Explore" },
  ],
  venues: [
    { demo: true, tone: "green", tag: "Verified", title: "Arena 45 · Hinjewadi", meta: "Football · Box Cricket · 2.1 km", foot: "From ₹900/hr", action: "View venue" },
    { demo: true, tone: "", tag: "Available now", title: "Shuttle House · Baner", meta: "6 badminton courts · 4.8★", foot: "From ₹450/hr", action: "Book" },
    { demo: true, tone: "orange", tag: "New", title: "Pickle District · Wakad", meta: "Pickleball · Café · Parking", foot: "From ₹600/hr", action: "View venue" },
    { demo: true, tone: "light", tag: "Top rated", title: "Court 7 · Kothrud", meta: "Badminton · TT · 4.9★", foot: "From ₹380/hr", action: "Book" },
  ],
};

import type { VenueId } from "@/components/operate/VenueContext";

export type ReviewSentiment = "Positive" | "Neutral" | "Negative";
export type ResponseStatus = "Needs Response" | "Responded";
export type IssueCategory =
  | "Facility condition"
  | "Staff experience"
  | "Booking issue"
  | "Cleanliness"
  | "Pricing"
  | "Other";

export type Review = {
  id: string;
  venueId: VenueId;
  reviewerName: string;
  rating: number;
  date: string;
  facilityId: string;
  facilityName: string;
  text: string;
  sentiment: ReviewSentiment;
  responseStatus: ResponseStatus;
  response: string | null;
  responseDate: string | null;
  issueCategory?: IssueCategory;
};

export type ReviewFiltersState = {
  search: string;
  rating: "" | "5" | "4" | "3" | "2" | "1";
  response: "" | ResponseStatus;
  facilityId: string;
  datePreset: "" | "week" | "month" | "custom";
  customFrom: string;
  customTo: string;
  sentiment: "" | ReviewSentiment;
  maxRating: "" | "2" | "3";
};

export type ReviewInsight = {
  id: string;
  text: string;
  facilityId?: string;
  linkFacilities?: boolean;
  applyFilters?: Partial<ReviewFiltersState>;
};

export const EMPTY_REVIEW_FILTERS: ReviewFiltersState = {
  search: "",
  rating: "",
  response: "",
  facilityId: "",
  datePreset: "",
  customFrom: "",
  customTo: "",
  sentiment: "",
  maxRating: "",
};

export const DEFAULT_RESPONSE_SUGGESTION =
  "Thank you for your feedback. We're glad you enjoyed your session and hope to see you again.";

export type ReviewMetrics = {
  averageRating: number;
  totalReviews: number;
  newThisMonth: number;
  responseRate: number;
  needsResponse: number;
};

export function computeReviewMetrics(
  reviews: Review[],
  now = new Date(),
): ReviewMetrics {
  const total = reviews.length;
  if (total === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      newThisMonth: 0,
      responseRate: 0,
      needsResponse: 0,
    };
  }
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const avg =
    Math.round(
      (reviews.reduce((s, r) => s + r.rating, 0) / total) * 10,
    ) / 10;
  const responded = reviews.filter((r) => r.responseStatus === "Responded")
    .length;
  const needs = reviews.filter((r) => r.responseStatus === "Needs Response")
    .length;
  const newThisMonth = reviews.filter((r) => r.date >= monthStart).length;
  return {
    averageRating: avg,
    totalReviews: total,
    newThisMonth,
    responseRate: Math.round((responded / total) * 100),
    needsResponse: needs,
  };
}

export function ratingBreakdown(reviews: Review[]): Record<1 | 2 | 3 | 4 | 5, number> {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(r.rating))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    counts[star] += 1;
  }
  return counts;
}

function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? 6 : day - 1;
  x.setDate(x.getDate() - diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function filtersAreActive(f: ReviewFiltersState): boolean {
  return Boolean(
    f.search.trim() ||
      f.rating ||
      f.response ||
      f.facilityId ||
      f.datePreset ||
      f.sentiment ||
      f.maxRating ||
      f.customFrom ||
      f.customTo,
  );
}

export function filterReviews(
  reviews: Review[],
  filters: ReviewFiltersState,
  now = new Date(),
): Review[] {
  const q = filters.search.trim().toLowerCase();
  const weekStart = startOfWeek(now).toISOString().slice(0, 10);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  return reviews.filter((r) => {
    if (q) {
      const hay =
        `${r.reviewerName} ${r.text} ${r.facilityName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.rating) {
      const star = Math.round(r.rating);
      if (String(star) !== filters.rating) return false;
    }
    if (filters.response && r.responseStatus !== filters.response) return false;
    if (filters.facilityId && r.facilityId !== filters.facilityId) return false;
    if (filters.sentiment && r.sentiment !== filters.sentiment) return false;
    if (filters.maxRating && r.rating > Number(filters.maxRating)) return false;
    if (filters.datePreset === "week" && r.date < weekStart) return false;
    if (filters.datePreset === "month" && r.date < monthStart) return false;
    if (filters.datePreset === "custom") {
      if (filters.customFrom && r.date < filters.customFrom) return false;
      if (filters.customTo && r.date > filters.customTo) return false;
    }
    return true;
  });
}

export function facilityOptionsFromReviews(
  reviews: Review[],
): { id: string; name: string }[] {
  const map = new Map<string, string>();
  for (const r of reviews) map.set(r.facilityId, r.facilityName);
  return Array.from(map.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function formatReviewDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function starsLabel(rating: number): string {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(Math.max(0, 5 - full));
}

type SeedBundle = {
  reviews: Review[];
  insights: ReviewInsight[];
};

const REVIEWS_BY_VENUE: Record<VenueId, SeedBundle> = {
  "arena-45": {
    insights: [
      {
        id: "a45-i1",
        text: "3 recent reviews mention court lighting.",
        facilityId: "a45-f4",
        linkFacilities: true,
        applyFilters: { facilityId: "a45-f4", datePreset: "month" },
      },
      {
        id: "a45-i2",
        text: "2 reviews mention delayed check-in.",
        linkFacilities: false,
        applyFilters: { search: "check-in", response: "Needs Response" },
      },
      {
        id: "a45-i3",
        text: "Badminton Court 2 has the highest review volume.",
        facilityId: "a45-f4",
        linkFacilities: true,
        applyFilters: { facilityId: "a45-f4" },
      },
    ],
    reviews: [
      {
        id: "a45-r1",
        venueId: "arena-45",
        reviewerName: "Aarav Shah",
        rating: 5,
        date: "2026-09-21",
        facilityId: "a45-f4",
        facilityName: "Badminton Court 2",
        text: "Great court quality and the staff was very helpful. Booking was smooth.",
        sentiment: "Positive",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
      },
      {
        id: "a45-r2",
        venueId: "arena-45",
        reviewerName: "Meera Iyer",
        rating: 4,
        date: "2026-09-20",
        facilityId: "a45-f1",
        facilityName: "Full Football Turf",
        text: "Turf was in good shape. Lighting near the far corner could be brighter for evening games.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response:
          "Thanks Meera — we're reviewing evening lighting levels on the full turf this week.",
        responseDate: "2026-09-20",
        issueCategory: "Facility condition",
      },
      {
        id: "a45-r3",
        venueId: "arena-45",
        reviewerName: "Rohan Mehta",
        rating: 2,
        date: "2026-09-19",
        facilityId: "a45-f3",
        facilityName: "Badminton Court 1",
        text: "Check-in took almost 15 minutes. Court itself was fine once we got in.",
        sentiment: "Negative",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Booking issue",
      },
      {
        id: "a45-r4",
        venueId: "arena-45",
        reviewerName: "Priya Sharma",
        rating: 5,
        date: "2026-09-18",
        facilityId: "a45-f4",
        facilityName: "Badminton Court 2",
        text: "Loved the session. Clean floors and friendly desk staff.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Delighted to hear that, Priya. See you on Court 2 again!",
        responseDate: "2026-09-18",
      },
      {
        id: "a45-r5",
        venueId: "arena-45",
        reviewerName: "Vikram Singh",
        rating: 3,
        date: "2026-09-17",
        facilityId: "a45-f2",
        facilityName: "Half Turf A",
        text: "Average experience. AC was uneven and one light flickered throughout.",
        sentiment: "Neutral",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Facility condition",
      },
      {
        id: "a45-r6",
        venueId: "arena-45",
        reviewerName: "Ananya Kulkarni",
        rating: 5,
        date: "2026-09-16",
        facilityId: "a45-f5",
        facilityName: "Table Tennis Hall",
        text: "Tables are excellent. Easy booking on the venue app.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Ananya — glad the tables played well.",
        responseDate: "2026-09-16",
      },
      {
        id: "a45-r7",
        venueId: "arena-45",
        reviewerName: "Kabir Joshi",
        rating: 1,
        date: "2026-09-15",
        facilityId: "a45-f4",
        facilityName: "Badminton Court 2",
        text: "Court was dusty and the nets looked worn. Not what I expected for the price.",
        sentiment: "Negative",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Cleanliness",
      },
      {
        id: "a45-r8",
        venueId: "arena-45",
        reviewerName: "Sneha Reddy",
        rating: 4,
        date: "2026-09-14",
        facilityId: "a45-f6",
        facilityName: "Cricket Nets",
        text: "Solid nets session. Staff helped with equipment promptly.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Appreciate the kind words, Sneha!",
        responseDate: "2026-09-14",
      },
      {
        id: "a45-r9",
        venueId: "arena-45",
        reviewerName: "Arjun Nair",
        rating: 4,
        date: "2026-09-12",
        facilityId: "a45-f1",
        facilityName: "Full Football Turf",
        text: "Great match. Only issue was delayed check-in at the desk.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response:
          "Sorry about the wait, Arjun — we've added an extra desk person for peak hours.",
        responseDate: "2026-09-13",
        issueCategory: "Staff experience",
      },
      {
        id: "a45-r10",
        venueId: "arena-45",
        reviewerName: "Divya Menon",
        rating: 5,
        date: "2026-09-11",
        facilityId: "a45-f7",
        facilityName: "Pickleball Court",
        text: "Fun and well organised. Will book again.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Divya — pickleball evenings are filling up fast!",
        responseDate: "2026-09-11",
      },
      {
        id: "a45-r11",
        venueId: "arena-45",
        reviewerName: "Harsh Patel",
        rating: 3,
        date: "2026-09-09",
        facilityId: "a45-f4",
        facilityName: "Badminton Court 2",
        text: "Okay court. Lighting felt dim after 8pm.",
        sentiment: "Neutral",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Facility condition",
      },
      {
        id: "a45-r12",
        venueId: "arena-45",
        reviewerName: "Isha Kapoor",
        rating: 5,
        date: "2026-09-08",
        facilityId: "a45-f3",
        facilityName: "Badminton Court 1",
        text: "Perfect evening slot. Clean and professional.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Glad it worked out, Isha!",
        responseDate: "2026-09-08",
      },
      {
        id: "a45-r13",
        venueId: "arena-45",
        reviewerName: "Nikhil Rao",
        rating: 2,
        date: "2026-09-06",
        facilityId: "a45-f2",
        facilityName: "Half Turf A",
        text: "Peak pricing felt steep for a weekday evening.",
        sentiment: "Negative",
        responseStatus: "Responded",
        response:
          "Thanks for the note, Nikhil — we're reviewing weekday peak pricing.",
        responseDate: "2026-09-07",
        issueCategory: "Pricing",
      },
      {
        id: "a45-r14",
        venueId: "arena-45",
        reviewerName: "Pooja Desai",
        rating: 4,
        date: "2026-09-04",
        facilityId: "a45-f5",
        facilityName: "Table Tennis Hall",
        text: "Good tables, quiet environment. Would recommend.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thank you, Pooja!",
        responseDate: "2026-09-04",
      },
      {
        id: "a45-r15",
        venueId: "arena-45",
        reviewerName: "Rahul Verma",
        rating: 5,
        date: "2026-09-02",
        facilityId: "a45-f4",
        facilityName: "Badminton Court 2",
        text: "Best badminton court in the area. Booking UX is simple.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Means a lot, Rahul — see you soon.",
        responseDate: "2026-09-02",
      },
      {
        id: "a45-r16",
        venueId: "arena-45",
        reviewerName: "Tanvi Bose",
        rating: 3,
        date: "2026-08-28",
        facilityId: "a45-f1",
        facilityName: "Full Football Turf",
        text: "Decent turf. Changing rooms could be cleaner.",
        sentiment: "Neutral",
        responseStatus: "Responded",
        response: "We're stepping up locker-room cleaning checks. Thanks Tanvi.",
        responseDate: "2026-08-29",
        issueCategory: "Cleanliness",
      },
      {
        id: "a45-r17",
        venueId: "arena-45",
        reviewerName: "Yash Malhotra",
        rating: 4,
        date: "2026-08-25",
        facilityId: "a45-f6",
        facilityName: "Cricket Nets",
        text: "Good workout. Staff set up cones quickly.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Yash!",
        responseDate: "2026-08-25",
      },
      {
        id: "a45-r18",
        venueId: "arena-45",
        reviewerName: "Leah Fernandes",
        rating: 5,
        date: "2026-08-20",
        facilityId: "a45-f7",
        facilityName: "Pickleball Court",
        text: "Super fun intro session. Clear markings and good nets.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Welcome to pickleball, Leah!",
        responseDate: "2026-08-20",
      },
    ],
  },
  "apex-sports-pune": {
    insights: [
      {
        id: "pune-i1",
        text: "2 reviews mention squash court humidity.",
        facilityId: "pune-f2",
        linkFacilities: true,
        applyFilters: { facilityId: "pune-f2", sentiment: "Negative" },
      },
      {
        id: "pune-i2",
        text: "Box Cricket Cage leads review volume this month.",
        facilityId: "pune-f1",
        linkFacilities: true,
        applyFilters: { facilityId: "pune-f1", datePreset: "month" },
      },
      {
        id: "pune-i3",
        text: "1 review flags parking confusion at peak hours.",
        linkFacilities: false,
        applyFilters: { search: "parking" },
      },
    ],
    reviews: [
      {
        id: "pune-r1",
        venueId: "apex-sports-pune",
        reviewerName: "Siddharth Kulkarni",
        rating: 5,
        date: "2026-09-21",
        facilityId: "pune-f1",
        facilityName: "Box Cricket Cage",
        text: "High energy cage, great for office leagues.",
        sentiment: "Positive",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
      },
      {
        id: "pune-r2",
        venueId: "apex-sports-pune",
        reviewerName: "Neha Joshi",
        rating: 4,
        date: "2026-09-20",
        facilityId: "pune-f2",
        facilityName: "Squash Court",
        text: "Good court but felt humid after 30 minutes.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "We're adjusting ventilation schedules. Thanks Neha.",
        responseDate: "2026-09-20",
        issueCategory: "Facility condition",
      },
      {
        id: "pune-r3",
        venueId: "apex-sports-pune",
        reviewerName: "Amit Pawar",
        rating: 2,
        date: "2026-09-19",
        facilityId: "pune-f4",
        facilityName: "Badminton Court A",
        text: "Booking showed confirmed but court was double-booked for 10 minutes.",
        sentiment: "Negative",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Booking issue",
      },
      {
        id: "pune-r4",
        venueId: "apex-sports-pune",
        reviewerName: "Rutuja Deshmukh",
        rating: 5,
        date: "2026-09-18",
        facilityId: "pune-f5",
        facilityName: "Badminton Court B",
        text: "Clean, bright, and well managed.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Rutuja!",
        responseDate: "2026-09-18",
      },
      {
        id: "pune-r5",
        venueId: "apex-sports-pune",
        reviewerName: "Omkar Shinde",
        rating: 3,
        date: "2026-09-16",
        facilityId: "pune-f3",
        facilityName: "Multi-purpose Hall",
        text: "Okay space. Signage for parking could be clearer.",
        sentiment: "Neutral",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Other",
      },
      {
        id: "pune-r6",
        venueId: "apex-sports-pune",
        reviewerName: "Shreya Patil",
        rating: 5,
        date: "2026-09-15",
        facilityId: "pune-f1",
        facilityName: "Box Cricket Cage",
        text: "Loved the evening slot. Staff were proactive.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Glad the team helped, Shreya!",
        responseDate: "2026-09-15",
      },
      {
        id: "pune-r7",
        venueId: "apex-sports-pune",
        reviewerName: "Karan Bhosale",
        rating: 1,
        date: "2026-09-13",
        facilityId: "pune-f2",
        facilityName: "Squash Court",
        text: "Floor was sticky and humidity made it hard to play.",
        sentiment: "Negative",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Cleanliness",
      },
      {
        id: "pune-r8",
        venueId: "apex-sports-pune",
        reviewerName: "Aditi Ghate",
        rating: 4,
        date: "2026-09-12",
        facilityId: "pune-f6",
        facilityName: "Tennis Court 1",
        text: "Surface is good. Wish peak prices were a bit lower.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Noted on pricing feedback — thanks Aditi.",
        responseDate: "2026-09-12",
        issueCategory: "Pricing",
      },
      {
        id: "pune-r9",
        venueId: "apex-sports-pune",
        reviewerName: "Varun Salvi",
        rating: 5,
        date: "2026-09-10",
        facilityId: "pune-f7",
        facilityName: "Basketball Court",
        text: "Hoops and flooring are excellent.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Appreciate it, Varun!",
        responseDate: "2026-09-10",
      },
      {
        id: "pune-r10",
        venueId: "apex-sports-pune",
        reviewerName: "Prajakta More",
        rating: 4,
        date: "2026-09-08",
        facilityId: "pune-f4",
        facilityName: "Badminton Court A",
        text: "Smooth booking and friendly reception.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thank you, Prajakta!",
        responseDate: "2026-09-08",
      },
      {
        id: "pune-r11",
        venueId: "apex-sports-pune",
        reviewerName: "Tejas Naik",
        rating: 3,
        date: "2026-09-06",
        facilityId: "pune-f1",
        facilityName: "Box Cricket Cage",
        text: "Fun game. Drinking water station was empty.",
        sentiment: "Neutral",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Facility condition",
      },
      {
        id: "pune-r12",
        venueId: "apex-sports-pune",
        reviewerName: "Manasi Kadam",
        rating: 5,
        date: "2026-09-04",
        facilityId: "pune-f5",
        facilityName: "Badminton Court B",
        text: "Consistently good courts. Keep it up.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Manasi!",
        responseDate: "2026-09-04",
      },
      {
        id: "pune-r13",
        venueId: "apex-sports-pune",
        reviewerName: "Gaurav Ingle",
        rating: 2,
        date: "2026-09-02",
        facilityId: "pune-f3",
        facilityName: "Multi-purpose Hall",
        text: "Staff seemed rushed and didn't explain house rules.",
        sentiment: "Negative",
        responseStatus: "Responded",
        response:
          "Sorry about that experience — we're coaching the floor team.",
        responseDate: "2026-09-03",
        issueCategory: "Staff experience",
      },
      {
        id: "pune-r14",
        venueId: "apex-sports-pune",
        reviewerName: "Sonal Rane",
        rating: 4,
        date: "2026-08-28",
        facilityId: "pune-f6",
        facilityName: "Tennis Court 1",
        text: "Nice evening session. Nets were properly tensioned.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Glad the court played well, Sonal.",
        responseDate: "2026-08-28",
      },
      {
        id: "pune-r15",
        venueId: "apex-sports-pune",
        reviewerName: "Devansh Bhatt",
        rating: 5,
        date: "2026-08-22",
        facilityId: "pune-f1",
        facilityName: "Box Cricket Cage",
        text: "Perfect for our weekend league.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Devansh — see you next weekend!",
        responseDate: "2026-08-22",
      },
      {
        id: "pune-r16",
        venueId: "apex-sports-pune",
        reviewerName: "Ira Joshi",
        rating: 4,
        date: "2026-08-18",
        facilityId: "pune-f7",
        facilityName: "Basketball Court",
        text: "Good floor grip. Locker area was tidy.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thank you, Ira!",
        responseDate: "2026-08-18",
      },
    ],
  },
  "urban-play-mumbai": {
    insights: [
      {
        id: "mum-i1",
        text: "3 reviews praise rooftop padél views; 1 mentions wind.",
        facilityId: "mum-f1",
        linkFacilities: true,
        applyFilters: { facilityId: "mum-f1" },
      },
      {
        id: "mum-i2",
        text: "Futsal court has the most unanswered reviews.",
        facilityId: "mum-f3",
        linkFacilities: true,
        applyFilters: { facilityId: "mum-f3", response: "Needs Response" },
      },
      {
        id: "mum-i3",
        text: "2 reviews mention elevator wait times at peak.",
        linkFacilities: false,
        applyFilters: { search: "elevator" },
      },
    ],
    reviews: [
      {
        id: "mum-r1",
        venueId: "urban-play-mumbai",
        reviewerName: "Zara Khan",
        rating: 5,
        date: "2026-09-21",
        facilityId: "mum-f1",
        facilityName: "Rooftop Padél 1",
        text: "Stunning view and solid court. Staff were welcoming.",
        sentiment: "Positive",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
      },
      {
        id: "mum-r2",
        venueId: "urban-play-mumbai",
        reviewerName: "Farhan Ali",
        rating: 4,
        date: "2026-09-20",
        facilityId: "mum-f2",
        facilityName: "Rooftop Padél 2",
        text: "Great session. A bit windy after sunset.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Farhan — evening wind is common; we note it in tips.",
        responseDate: "2026-09-20",
        issueCategory: "Facility condition",
      },
      {
        id: "mum-r3",
        venueId: "urban-play-mumbai",
        reviewerName: "Anika Mehta",
        rating: 2,
        date: "2026-09-19",
        facilityId: "mum-f3",
        facilityName: "Indoor Futsal",
        text: "Elevator wait was long and we lost 10 minutes of our slot.",
        sentiment: "Negative",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Booking issue",
      },
      {
        id: "mum-r4",
        venueId: "urban-play-mumbai",
        reviewerName: "Rohit Shetty",
        rating: 5,
        date: "2026-09-18",
        facilityId: "mum-f3",
        facilityName: "Indoor Futsal",
        text: "Excellent indoor pitch. Perfect for midweek games.",
        sentiment: "Positive",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
      },
      {
        id: "mum-r5",
        venueId: "urban-play-mumbai",
        reviewerName: "Sara D'Souza",
        rating: 3,
        date: "2026-09-17",
        facilityId: "mum-f4",
        facilityName: "TT Lounge",
        text: "Tables are fine. Music was a little loud for focus play.",
        sentiment: "Neutral",
        responseStatus: "Responded",
        response: "We'll tone down lounge music during focus hours. Thanks Sara.",
        responseDate: "2026-09-17",
        issueCategory: "Other",
      },
      {
        id: "mum-r6",
        venueId: "urban-play-mumbai",
        reviewerName: "Imran Qureshi",
        rating: 5,
        date: "2026-09-15",
        facilityId: "mum-f1",
        facilityName: "Rooftop Padél 1",
        text: "Best padél experience in the city.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Wow — thank you Imran!",
        responseDate: "2026-09-15",
      },
      {
        id: "mum-r7",
        venueId: "urban-play-mumbai",
        reviewerName: "Nisha Banerjee",
        rating: 1,
        date: "2026-09-14",
        facilityId: "mum-f5",
        facilityName: "Recovery Studio",
        text: "Studio wasn't cleaned between sessions.",
        sentiment: "Negative",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Cleanliness",
      },
      {
        id: "mum-r8",
        venueId: "urban-play-mumbai",
        reviewerName: "Jay Mehta",
        rating: 4,
        date: "2026-09-12",
        facilityId: "mum-f6",
        facilityName: "Basketball Half-Court",
        text: "Good half-court. Staff helped with ball pressure.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Jay!",
        responseDate: "2026-09-12",
      },
      {
        id: "mum-r9",
        venueId: "urban-play-mumbai",
        reviewerName: "Ayesha Rizvi",
        rating: 4,
        date: "2026-09-10",
        facilityId: "mum-f2",
        facilityName: "Rooftop Padél 2",
        text: "Smooth booking. Price is fair for Mumbai.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Glad it felt fair, Ayesha.",
        responseDate: "2026-09-10",
      },
      {
        id: "mum-r10",
        venueId: "urban-play-mumbai",
        reviewerName: "Kunal Shah",
        rating: 3,
        date: "2026-09-08",
        facilityId: "mum-f3",
        facilityName: "Indoor Futsal",
        text: "Pitch is good. Elevator again slowed us down.",
        sentiment: "Neutral",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Other",
      },
      {
        id: "mum-r11",
        venueId: "urban-play-mumbai",
        reviewerName: "Michelle Pinto",
        rating: 5,
        date: "2026-09-06",
        facilityId: "mum-f4",
        facilityName: "TT Lounge",
        text: "Chill vibe and quality bats provided.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Michelle!",
        responseDate: "2026-09-06",
      },
      {
        id: "mum-r12",
        venueId: "urban-play-mumbai",
        reviewerName: "Rehan Merchant",
        rating: 2,
        date: "2026-09-04",
        facilityId: "mum-f1",
        facilityName: "Rooftop Padél 1",
        text: "Staff seemed unsure about court assignment.",
        sentiment: "Negative",
        responseStatus: "Responded",
        response:
          "Sorry Rehan — we've refreshed the desk briefing on padél courts.",
        responseDate: "2026-09-05",
        issueCategory: "Staff experience",
      },
      {
        id: "mum-r13",
        venueId: "urban-play-mumbai",
        reviewerName: "Diya Kapoor",
        rating: 5,
        date: "2026-09-02",
        facilityId: "mum-f5",
        facilityName: "Recovery Studio",
        text: "Calm space after a heavy padél session.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Perfect combo — thanks Diya!",
        responseDate: "2026-09-02",
      },
      {
        id: "mum-r14",
        venueId: "urban-play-mumbai",
        reviewerName: "Sameer Thakur",
        rating: 4,
        date: "2026-08-28",
        facilityId: "mum-f6",
        facilityName: "Basketball Half-Court",
        text: "Solid half-court for 3v3.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Thanks Sameer!",
        responseDate: "2026-08-28",
      },
      {
        id: "mum-r15",
        venueId: "urban-play-mumbai",
        reviewerName: "Lavanya Iyer",
        rating: 5,
        date: "2026-08-24",
        facilityId: "mum-f1",
        facilityName: "Rooftop Padél 1",
        text: "Memorable sunset game. Will bring friends.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Can't wait to host your friends, Lavanya!",
        responseDate: "2026-08-24",
      },
      {
        id: "mum-r16",
        venueId: "urban-play-mumbai",
        reviewerName: "Vivek Nair",
        rating: 3,
        date: "2026-08-20",
        facilityId: "mum-f3",
        facilityName: "Indoor Futsal",
        text: "Average. Peak pricing felt high for a weekday.",
        sentiment: "Neutral",
        responseStatus: "Needs Response",
        response: null,
        responseDate: null,
        issueCategory: "Pricing",
      },
      {
        id: "mum-r17",
        venueId: "urban-play-mumbai",
        reviewerName: "Heena Merchant",
        rating: 4,
        date: "2026-08-15",
        facilityId: "mum-f2",
        facilityName: "Rooftop Padél 2",
        text: "Clean courts and helpful coaching tips from staff.",
        sentiment: "Positive",
        responseStatus: "Responded",
        response: "Our coaches will be thrilled — thanks Heena!",
        responseDate: "2026-08-15",
      },
    ],
  },
};

export function getReviewsData(venueId: VenueId): SeedBundle {
  const seed = REVIEWS_BY_VENUE[venueId];
  return {
    reviews: seed.reviews.map((r) => ({ ...r })),
    insights: seed.insights.map((i) => ({ ...i })),
  };
}

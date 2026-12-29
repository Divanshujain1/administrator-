export type PlayMatchEditForm = {
  title: string;
  sportName: string;
  matchType: string;
  matchDate: string;
  startTime: string;
  endTime: string;
  timeFlexible: boolean;
  skillLevel: string;
  visibility: string;
  locationText: string;
  city: string;
  depositAmount: string;
  maxPlayers: string;
};

export type EditablePlayMatch = {
  status: string;
  matchDate: string;
  startTime: string | null;
  timeFlexible: boolean;
};

export const toPlayMatchEditForm = (match: {
  title: string;
  sport: string;
  matchType: string;
  matchDate: string;
  startTime: string | null;
  endTime: string | null;
  timeFlexible: boolean;
  skillLevel: string;
  visibility: string;
  locationText: string | null;
  city: string | null;
  depositAmount: number;
  maxPlayers: number;
}): PlayMatchEditForm => ({
  title: match.title ?? "",
  sportName: match.sport ?? "",
  matchType: match.matchType ?? "casual",
  matchDate: String(match.matchDate ?? "").slice(0, 10),
  startTime: String(match.startTime ?? "").slice(0, 5),
  endTime: String(match.endTime ?? "").slice(0, 5),
  timeFlexible: Boolean(match.timeFlexible),
  skillLevel: match.skillLevel ?? "intermediate",
  visibility: match.visibility ?? "public",
  locationText: match.locationText ?? "",
  city: match.city ?? "",
  depositAmount: String(match.depositAmount ?? 0),
  maxPlayers: String(match.maxPlayers ?? ""),
});

const getKolkataParts = (now: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
};

export const canEditPlayMatch = (match: EditablePlayMatch, now = new Date()) => {
  const status = String(match.status ?? "").toLowerCase();
  if (status !== "open" && status !== "full") return false;

  const today = getKolkataParts(now);
  const todayDate = `${today.year}-${today.month}-${today.day}`;
  const matchDate = String(match.matchDate ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) return false;
  if (matchDate < todayDate) return false;
  if (matchDate > todayDate) return true;
  if (match.timeFlexible) return false;

  const currentTime = `${today.hour}:${today.minute}`;
  return String(match.startTime ?? "").slice(0, 5) > currentTime;
};

export const validatePlayMatchEdit = (
  form: PlayMatchEditForm,
  currentPlayers: number,
  availableSports: string[],
  now = new Date(),
) => {
  const title = form.title.trim();
  if (!title || title.length > 120) return "Title must contain 1–120 characters.";
  if (!availableSports.includes(form.sportName)) return "Choose an available sport.";
  if (!["public", "group_only", "private"].includes(form.visibility)) return "Choose a valid match visibility.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.matchDate)) return "Choose a valid match date.";
  const parsedDate = new Date(`${form.matchDate}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== form.matchDate) return "Choose a valid match date.";
  if (!/^\d{2}:\d{2}$/.test(form.startTime)) return "Choose a valid start time.";
  if (form.endTime && !/^\d{2}:\d{2}$/.test(form.endTime)) return "Choose a valid end time.";
  if (form.endTime && form.endTime <= form.startTime) return "End time must be after start time.";
  if (!canEditPlayMatch({ status: "open", matchDate: form.matchDate, startTime: form.startTime, timeFlexible: form.timeFlexible }, now)) return "Choose a future date and start time.";
  if (!form.city.trim() || form.city.trim().length > 100) return "City is required and must be 100 characters or fewer.";
  if (form.locationText.trim().length > 250) return "Location must be 250 characters or fewer.";
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(form.depositAmount) || !Number.isFinite(Number(form.depositAmount))) {
    return "Deposit must be a non-negative amount with up to 2 decimal places.";
  }
  const capacity = Number(form.maxPlayers);
  if (!Number.isSafeInteger(capacity) || capacity < 1) return "Capacity must be a positive whole number.";
  if (capacity < currentPlayers) return `Capacity cannot be below the ${currentPlayers} confirmed players.`;
  return "";
};

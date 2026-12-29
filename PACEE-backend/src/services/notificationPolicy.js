export const QUIET_HOURS = Object.freeze({ timezone: "Asia/Kolkata", startHour: 22, endHour: 7 });
export const isQuietHours = (date) => {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: QUIET_HOURS.timezone, hour: "2-digit", hourCycle: "h23" }).format(date));
  return hour >= QUIET_HOURS.startHour || hour < QUIET_HOURS.endHour;
};

export const canBundleNotification = ({ type, createdCount, matchStartsAt, now }) => {
  if (["group_merge_offer", "panic_acknowledged", "refund_failed"].includes(type)) return false;
  if (createdCount <= 2 || !matchStartsAt) return false;
  const start = new Date(matchStartsAt).getTime();
  const current = new Date(now).getTime();
  return start > current && start - current < 24 * 60 * 60 * 1000;
};

export const notificationExpired = (expiresAt, now = new Date()) => Boolean(expiresAt && new Date(expiresAt).getTime() <= new Date(now).getTime());

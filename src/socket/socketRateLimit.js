const eventBuckets = new Map();
let checksSinceCleanup = 0;

/** In-process fixed-window limiter keyed by authenticated user and event. */
export const allowSocketEvent = (key, limit, windowMs, now = Date.now()) => {
  let bucket = eventBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    eventBuckets.set(key, bucket);
  }

  checksSinceCleanup += 1;
  if (checksSinceCleanup >= 512) {
    checksSinceCleanup = 0;
    for (const [bucketKey, value] of eventBuckets) {
      if (now >= value.resetAt) eventBuckets.delete(bucketKey);
    }
  }

  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
};

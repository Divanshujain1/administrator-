import { ApiError } from "@/lib/api";

/** Turn transport/API failures into short instructions people can act on. */
export function userFacingError(error: unknown, item: string): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return `Your sign-in may have expired. Sign in again, then retry loading ${item}.`;
    }
    if (error.status === 503 || error.status === 408 || error.status >= 500) {
      return `PACEE could not load ${item} right now. Please try again in a moment.`;
    }
    if (error.status === 0) {
      return `PACEE could not be reached. Check your connection and try loading ${item} again.`;
    }
    return error.message;
  }

  if (error instanceof Error && /fetch|network|timed out|connection/i.test(error.message)) {
    return `PACEE could not be reached. Check your connection and try loading ${item} again.`;
  }

  return `Something went wrong while loading ${item}. Please try again.`;
}

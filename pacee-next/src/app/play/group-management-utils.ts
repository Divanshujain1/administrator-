
export type RequestFilter =
  | "all"
  | "pending"
  | "accepted"
  | "rejected";

export type RequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "other";

export type SortableMergeRequest = {
  id: string | number;
  status?: string | null;
  createdAt?: string | Date | null;
  created_at?: string | Date | null;
  updatedAt?: string | Date | null;
  updated_at?: string | Date | null;
};

export type SortableMatchRequestCard<
  T extends SortableMergeRequest = SortableMergeRequest,
> = {
  match: { id: string | number };
  requests: T[];
  visibleRequests?: T[];
  hasAccepted?: boolean;
  lastActivity?: number | string | Date | null;
  [key: string]: unknown;
};

export function normalizeRequestStatus(
  status: string | null | undefined,
): RequestStatus {
  const normalized = (status ?? "").toLowerCase().trim();

  if (["accepted", "approved", "accept"].includes(normalized)) {
    return "accepted";
  }

  if (["rejected", "declined", "denied", "reject"].includes(normalized)) {
    return "rejected";
  }

  if (["pending", "requested", "awaiting"].includes(normalized)) {
    return "pending";
  }

  return "other";
}

function getRequestTimestamp(request: SortableMergeRequest): number {
  const value =
    request.updatedAt ??
    request.updated_at ??
    request.createdAt ??
    request.created_at;

  if (!value) return 0;

  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function getCardTimestamp(card: SortableMatchRequestCard): number {
  if (card.lastActivity != null) {
    const timestamp =
      typeof card.lastActivity === "number"
        ? card.lastActivity
        : new Date(card.lastActivity).getTime();

    if (Number.isFinite(timestamp)) return timestamp;
  }

  return Math.max(0, ...card.requests.map(getRequestTimestamp));
}

function hasAcceptedRequest(card: SortableMatchRequestCard): boolean {
  return (
    card.hasAccepted === true ||
    card.requests.some(
      (request) => normalizeRequestStatus(request.status) === "accepted",
    )
  );
}

export function sortMatchRequestCards<
  T extends SortableMatchRequestCard,
>(cards: T[]): T[] {
  return cards
    .map((card) => ({
      ...card,
      requests: [...card.requests].sort((a, b) => {
        const aAccepted = normalizeRequestStatus(a.status) === "accepted";
        const bAccepted = normalizeRequestStatus(b.status) === "accepted";

        if (aAccepted !== bAccepted) {
          return aAccepted ? -1 : 1;
        }

        return getRequestTimestamp(b) - getRequestTimestamp(a);
      }),
    }))
    .sort((a, b) => {
      const aAccepted = hasAcceptedRequest(a);
      const bAccepted = hasAcceptedRequest(b);

      if (aAccepted !== bAccepted) {
        return aAccepted ? -1 : 1;
      }

      return getCardTimestamp(b) - getCardTimestamp(a);
    }) as T[];
}


export function filterMatchRequests<
  T extends SortableMatchRequestCard,
>(
  cards: T[],
  filter: RequestFilter,
): Array<Omit<T, "visibleRequests"> & { visibleRequests: T["requests"][number][] }> {
  return cards
    .map((card) => {
      const visibleRequests =
        filter === "all"
          ? [...card.requests]
          : card.requests.filter(
              (request) =>
                normalizeRequestStatus(request.status) === filter,
            );

      return {
        ...card,
        visibleRequests,
      };
    })
    .filter((card) => card.visibleRequests.length > 0);
}


export function countRequests<
  T extends SortableMatchRequestCard,
>(cards: T[], filter: RequestFilter): number {
  return cards.reduce((total, card) => {
    if (filter === "all") {
      return total + card.requests.length;
    }

    return (
      total +
      card.requests.filter(
        (request) => normalizeRequestStatus(request.status) === filter,
      ).length
    );
  }, 0);
}

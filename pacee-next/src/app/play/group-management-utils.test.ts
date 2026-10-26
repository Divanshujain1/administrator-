
import { describe, expect, it } from "vitest";
import {
  countRequests,
  filterMatchRequests,
  normalizeRequestStatus,
  sortMatchRequestCards,
} from "./group-management-utils";

const cards = [
  {
    match: { id: "match-1" },
    lastActivity: new Date("2026-10-20T10:00:00Z").getTime(),
    hasAccepted: false,
    requests: [
      {
        id: "pending-old",
        status: "pending",
        createdAt: "2026-10-20T08:00:00Z",
      },
      {
        id: "accepted",
        status: "accepted",
        createdAt: "2026-10-20T07:00:00Z",
      },
      {
        id: "pending-new",
        status: "pending",
        createdAt: "2026-10-20T09:00:00Z",
      },
    ],
  },
  {
    match: { id: "match-2" },
    lastActivity: new Date("2026-10-23T10:00:00Z").getTime(),
    hasAccepted: true,
    requests: [
      {
        id: "rejected",
        status: "rejected",
        createdAt: "2026-10-23T10:00:00Z",
      },
    ],
  },
];

describe("normalizeRequestStatus", () => {
  it("normalizes accepted and declined aliases", () => {
    expect(normalizeRequestStatus("APPROVED")).toBe("accepted");
    expect(normalizeRequestStatus("declined")).toBe("rejected");
    expect(normalizeRequestStatus("pending")).toBe("pending");
    expect(normalizeRequestStatus("cancelled")).toBe("other");
  });
});

describe("sortMatchRequestCards", () => {
  it("pins matches with accepted requests above other matches", () => {
    const sorted = sortMatchRequestCards(cards);

    expect(sorted[0].match.id).toBe("match-2");
    expect(sorted[1].match.id).toBe("match-1");
  });

  it("places accepted requests first and then sorts by newest activity", () => {
    const sorted = sortMatchRequestCards(cards);
    const requests = sorted.find((card) => card.match.id === "match-1")!.requests;

    expect(requests.map((request) => request.id)).toEqual([
      "accepted",
      "pending-new",
      "pending-old",
    ]);
  });

  it("does not mutate the original card or request arrays", () => {
    const original = structuredClone(cards);
    sortMatchRequestCards(cards);

    expect(cards).toEqual(original);
  });
});

describe("filterMatchRequests", () => {
  it("returns only matches with accepted requests for the accepted filter", () => {
    const filtered = filterMatchRequests(cards, "accepted");

    expect(filtered).toHaveLength(1);
    expect(filtered[0].match.id).toBe("match-1");
    expect(filtered[0].visibleRequests.map((request) => request.id)).toEqual([
      "accepted",
    ]);
  });

  it("excludes matches without pending requests", () => {
    const filtered = filterMatchRequests(cards, "pending");

    expect(filtered).toHaveLength(1);
    expect(filtered[0].match.id).toBe("match-1");
    expect(filtered[0].visibleRequests).toHaveLength(2);
  });

  it("returns all requests when the all filter is selected", () => {
    const filtered = filterMatchRequests(cards, "all");

    expect(filtered).toHaveLength(2);
    expect(filtered.reduce((sum, card) => sum + card.visibleRequests.length, 0))
      .toBe(4);
  });
});

describe("countRequests", () => {
  it("counts requests by normalized status", () => {
    expect(countRequests(cards, "all")).toBe(4);
    expect(countRequests(cards, "pending")).toBe(2);
    expect(countRequests(cards, "accepted")).toBe(1);
    expect(countRequests(cards, "rejected")).toBe(1);
  });
});

// import { describe, expect, it } from "vitest";
// import {
//   filterMatchCards,
//   sortMatchCards,
//   type MatchCardData,
// } from "./group-management-utils";

// const sampleCards: MatchCardData[] = [
//   {
//     matchId: "older",
//     title: "Older match",
//     sport: "Tennis",
//     maxPlayers: 4,
//     currentPlayers: 2,
//     requests: [
//       {
//         id: "r1",
//         matchId: "older",
//         status: "pending",
//         createdAt: "2026-01-01T10:00:00Z",
//         groupName: "Tennis squad",
//         groupMemberCount: 2,
//       },
//     ],
//   },
//   {
//     matchId: "accepted",
//     title: "Accepted match",
//     sport: "Football",
//     maxPlayers: 10,
//     currentPlayers: 4,
//     requests: [
//       {
//         id: "r2",
//         matchId: "accepted",
//         status: "accepted",
//         createdAt: "2026-01-01T08:00:00Z",
//         updatedAt: "2026-01-02T10:00:00Z",
//         groupName: "Football squad",
//         groupMemberCount: 3,
//       },
//     ],
//   },
//   {
//     matchId: "newer",
//     title: "Newer match",
//     sport: "Cricket",
//     maxPlayers: 12,
//     currentPlayers: 5,
//     requests: [
//       {
//         id: "r3",
//         matchId: "newer",
//         status: "pending",
//         createdAt: "2026-01-03T10:00:00Z",
//         groupName: "Cricket squad",
//         groupMemberCount: 4,
//       },
//     ],
//   },
// ];

// describe("group management utilities", () => {
//   it("pins matches with accepted requests first", () => {
//     expect(
//       sortMatchCards(sampleCards).map((card) => card.matchId),
//     ).toEqual(["accepted", "newer", "older"]);
//   });

//   it("filters matches by request status", () => {
//     expect(
//       filterMatchCards(sampleCards, "pending").map(
//         (card) => card.matchId,
//       ),
//     ).toEqual(["older", "newer"]);

//     expect(filterMatchCards(sampleCards, "rejected")).toEqual([]);
//   });

//   it("does not mutate the original array", () => {
//     const originalOrder = sampleCards.map((card) => card.matchId);

//     sortMatchCards(sampleCards);

//     expect(sampleCards.map((card) => card.matchId)).toEqual(
//       originalOrder,
//     );
//   });
// });

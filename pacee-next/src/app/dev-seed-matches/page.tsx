"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { waitForAuthUser } from "@/lib/auth";

type Sport = {
  id: string;
  name: string;
};

type SportsResponse = {
  sports: Sport[];
};

type CreatedMatch = {
  title: string;
  sportName: string;
  status: string;
};

function getFutureDate(daysAhead: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function DevSeedMatchesPage() {
  const [sports, setSports] = useState<Sport[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [created, setCreated] = useState<CreatedMatch[]>([]);
  const [loadingSports, setLoadingSports] = useState(false);
  const [creating, setCreating] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState("");

  async function loadSports() {
    setLoadingSports(true);
    setError("");
    setMessages([]);

    try {
      const user = await waitForAuthUser();

      if (!user) {
        throw new Error("Please sign in to PACEE first.");
      }

      const token = await user.getIdToken();

      const response = await api<SportsResponse>("/api/v1/sports", {
        token,
      });

      if (!response.sports?.length) {
        throw new Error("No sports were returned by the backend.");
      }

      setSports(response.sports);
      setMessages(
        response.sports.map((sport) => `Available sport: ${sport.name}`)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sports.");
    } finally {
      setLoadingSports(false);
    }
  }

  async function createSampleMatches() {
    if (attempted || creating) return;

    setAttempted(true);
    setCreating(true);
    setError("");
    setMessages([]);
    setCreated([]);

    try {
      const user = await waitForAuthUser();

      if (!user) {
        throw new Error("Please sign in to PACEE first.");
      }

      const token = await user.getIdToken();

      // Always use the actual sport names returned by the backend.
      const sportsResponse = await api<SportsResponse>("/api/v1/sports", {
        token,
      });

      const availableSports = sportsResponse.sports;

      if (!availableSports?.length) {
        throw new Error("No sports are configured in the backend.");
      }

      const samples = Array.from({ length: 5 }, (_, index) => {
        const sport = availableSports[index % availableSports.length];

        return {
          sportName: sport.name,
          title: `${sport.name} Community Match ${index + 1}`,
          matchType: index % 2 === 0 ? "casual" : "competitive",
          matchDate: getFutureDate(index + 2),
          startTime: "17:00",
          endTime: "18:30",
          timeFlexible: false,
          maxPlayers: 4,
          skillLevel: "beginner",
          depositAmount: 0,
          visibility: "public",
          locationText: `Community Sports Court ${index + 1}`,
        };
      });

      const successful: CreatedMatch[] = [];
      const failed: string[] = [];

      // Create sequentially so each response can be recorded separately.
      for (const sample of samples) {
        try {
          await api("/api/v1/matches", {
            method: "POST",
            token,
            body: sample,
          });

          successful.push({
            title: sample.title,
            sportName: sample.sportName,
            status: "Created",
          });
        } catch (err) {
          failed.push(
            `${sample.title}: ${
              err instanceof Error ? err.message : "Creation failed"
            }`
          );
        }
      }

      setCreated(successful);
      setMessages(
        successful.map(
          (match) => `Created: ${match.title} (${match.sportName})`
        )
      );

      if (failed.length) {
        setError(
          `${successful.length} match(es) created; ${failed.length} failed:\n${failed.join("\n")}`
        );
      } else {
        setMessages((previous) => [
          ...previous,
          "All five sample-match requests succeeded.",
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create matches.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Temporary Match Seeder</h1>
        <p className="mt-2 text-sm text-gray-600">
          Development utility for adding sample matches through the existing
          PACEE API. Sign in to PACEE before using it.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={loadSports}
          disabled={loadingSports || creating}
          className="rounded-lg border px-4 py-2 disabled:opacity-50"
        >
          {loadingSports ? "Loading sports..." : "Load available sports"}
        </button>

        <button
          type="button"
          onClick={createSampleMatches}
          disabled={creating || attempted || loadingSports}
          className="rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {creating ? "Creating matches..." : "Create 5 sample matches"}
        </button>
      </div>

      {sports.length > 0 && (
        <section className="rounded-lg border p-4">
          <h2 className="font-semibold">Sports returned by backend</h2>
          <ul className="mt-2 list-inside list-disc">
            {sports.map((sport) => (
              <li key={sport.id}>{sport.name}</li>
            ))}
          </ul>
        </section>
      )}

      {created.length > 0 && (
        <section className="rounded-lg border p-4">
          <h2 className="font-semibold">
            Successfully created: {created.length}
          </h2>
          <ul className="mt-2 space-y-2">
            {created.map((match) => (
              <li key={match.title}>
                {match.title} — {match.sportName}
              </li>
            ))}
          </ul>
        </section>
      )}

      {messages.length > 0 && (
        <section className="rounded-lg border p-4">
          <h2 className="font-semibold">Activity</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {messages.map((message, index) => (
              <li key={`${index}-${message}`}>{message}</li>
            ))}
          </ul>
        </section>
      )}

      {error && (
        <pre className="whitespace-pre-wrap rounded-lg border border-red-300 p-4 text-sm text-red-700">
          {error}
        </pre>
      )}

      <p className="text-sm text-gray-500">
        Each click creates real records. The create button can only be used
        once per page load to reduce accidental duplicates. Remove this
        temporary page after testing.
      </p>
    </main>
  );
}
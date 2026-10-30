"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Loader from "@/components/ui/Loader";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import GroupManagement from "@/app/play/GroupManagement";
import "./Groups.css";
type Match = {
  id: string;
  title: string;
  sport: string;
  status: string;
  maxPlayers: number;
  currentPlayers: number;
};

type MatchesResponse = {
  matches?: Match[];
  pagination?: {
    hasMore?: boolean;
  };
};

type PropsState = {
  matches: Match[];
  createdMatches: Match[];
};

export default function GroupsClient() {
  const [data, setData] = useState<PropsState>({
    matches: [],
    createdMatches: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAuthToken();

      if (!token) {
        setError("Please sign in to manage your groups.");
        return;
      }

      const [feed, created] = await Promise.all([
        api<MatchesResponse>(
          "/api/v1/matches/feed?page=1&limit=100",
          { token }
        ),
        api<MatchesResponse>(
          "/api/v1/matches/my/created",
          { token }
        ),
      ]);

      setData({
        matches: Array.isArray(feed.matches) ? feed.matches : [],
        createdMatches: Array.isArray(created.matches)
          ? created.matches
          : [],
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load group management data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <main className="groups-page">
      <header className="groups-page__header">
        <Link href="/play" className="groups-page__back">
          ← Back to Play
        </Link>

        <div className="groups-page__eyebrow">
          PACEE COMMUNITY
        </div>

        <h1>Groups & Merge Requests</h1>

        <p>
          Bring your teammates together, request to join matches
          as a group, and manage incoming requests for your games.
        </p>
      </header>

      <div className="groups-page__content">
        {loading ? (
  <div className="groups-page__state">
    <Loader
      variant="section"
      label="Loading your groups and matches..."
    />
  </div>
) : error ? (
          <div className="groups-page__state groups-page__state--error">
            <p role="alert">{error}</p>

            <button
              type="button"
              className="groups-page__button"
              onClick={() => void loadData()}
            >
              Try again
            </button>
          </div>
        ) : (
          <GroupManagement
            matches={data.matches}
            createdMatches={data.createdMatches}
          />
        )}
      </div>
    </main>
  );
}
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import ConnectionRow from "@/components/people/ConnectionRow";
import SwipeDeck from "@/components/people/SwipeDeck";
import { ApiError } from "@/lib/api";
import { authMessage } from "@/lib/auth";
import {
  createPlayCall,
  fetchDiscoverPlayers,
  fetchPeopleConnections,
  sharedSportName,
  swipePass,
  unswipePlayer,
  type DiscoverPlayer,
} from "@/lib/people";
import { fetchSports, type Connection, type SportOption } from "@/lib/profile";

type Tab = "discover" | "connections";
type Decision = { type: "skip"; playerId: string };

export default function DiscoverPage() {
  const { ready, token, profile } = useAuth();
  const [tab, setTab] = useState<Tab>("discover");
  const [players, setPlayers] = useState<DiscoverPlayer[]>([]);
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [catalog, setCatalog] = useState<SportOption[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const mySports = profile?.sports || [];
  const current = players[index] ?? null;
  const shared = current ? sharedSportName(mySports, current.sports || []) : null;
  const canPlay = Boolean(shared && catalog.some((sport) => sport.name === shared));
  const canUndo = decisions.length > 0 && decisions[decisions.length - 1]?.type === "skip";

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  const loadPlayers = useCallback(async () => {
    if (!token) return;
    setLoadingPlayers(true);
    setError("");
    try {
      const [list, sports] = await Promise.all([fetchDiscoverPlayers(token), fetchSports(token)]);
      setPlayers(list);
      setCatalog(sports.sports || []);
      setIndex(0);
      setDecisions([]);
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setLoadingPlayers(false);
    }
  }, [token]);

  const loadConnections = useCallback(async () => {
    if (!token) return;
    setLoadingConnections(true);
    try {
      setConnections(await fetchPeopleConnections(token));
    } catch (err) {
      showToast(authMessage(err));
    } finally {
      setLoadingConnections(false);
    }
  }, [showToast, token]);

  useEffect(() => {
    if (!ready || !token) return;
    void loadPlayers();
  }, [ready, token, loadPlayers]);

  useEffect(() => {
    if (tab === "connections" && token) void loadConnections();
  }, [tab, token, loadConnections]);

  const sportIdFor = useCallback(
    (player: DiscoverPlayer) => {
      const name = sharedSportName(mySports, player.sports || []);
      if (!name) return null;
      return catalog.find((sport) => sport.name === name)?.id ?? null;
    },
    [catalog, mySports],
  );

  async function handleSkip(player: DiscoverPlayer) {
    if (!token) return;
    setBusy(true);
    try {
      await swipePass(token, player.id);
      setDecisions((prev) => [...prev, { type: "skip", playerId: player.id }]);
      setIndex((prev) => prev + 1);
    } catch (err) {
      showToast(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handlePlay(player: DiscoverPlayer) {
    if (!token) return;
    const sportId = sportIdFor(player);
    if (sportId == null) {
      showToast("No shared sport to play");
      return;
    }
    setBusy(true);
    try {
      await createPlayCall(token, { recipientId: player.id, sportId });
      setIndex((prev) => prev + 1);
      showToast("Play Call sent — waiting for them to accept.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setIndex((prev) => prev + 1);
        showToast("Play Call already sent");
      } else if (err instanceof ApiError && err.status === 403) {
        setIndex((prev) => prev + 1);
        showToast("Couldn't send Play Call");
      } else {
        showToast(authMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    if (!token || !canUndo) return;
    const last = decisions[decisions.length - 1];
    if (!last) return;
    setBusy(true);
    setIndex((prev) => Math.max(0, prev - 1));
    setDecisions((prev) => prev.slice(0, -1));
    try {
      await unswipePlayer(token, last.playerId);
    } catch (err) {
      setIndex((prev) => prev + 1);
      setDecisions((prev) => [...prev, last]);
      showToast(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const signedOut = ready && !token;
  const hero = useMemo(
    () => (
      <section className="people-hero">
        <div className="container people-hero-row">
          <div>
            <div className="eyebrow">People on PACEE</div>
            <h1>Find someone to play with.</h1>
            <p className="subhead">Skip who isn’t a fit. Send a Play Call when you want a game.</p>
          </div>
          {ready && token ? (
            <div className="people-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "discover"}
                className={`people-tab${tab === "discover" ? " on" : ""}`}
                onClick={() => setTab("discover")}
              >
                Discover
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "connections"}
                className={`people-tab${tab === "connections" ? " on" : ""}`}
                onClick={() => setTab("connections")}
              >
                Connections
              </button>
            </div>
          ) : null}
        </div>
      </section>
    ),
    [ready, token, tab],
  );

  if (!ready) {
    return (
      <main className="people-page">
        {hero}
        <div className="people-loading">Loading…</div>
      </main>
    );
  }

  if (signedOut) {
    return (
      <main className="people-page">
        {hero}
        <div className="container">
          <div className="people-gate">
            <h2>Sign in to discover players</h2>
            <p>Your deck, connections, and Play Calls stay with your account.</p>
            <Link className="btn btn-primary" href="/signin">
              Sign in
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="people-page">
      {hero}
      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container">
          {tab === "discover" ? (
            loadingPlayers ? (
              <div className="people-loading">Finding players…</div>
            ) : error ? (
              <div className="people-deck-empty" style={{ margin: "0 auto" }}>
                <h3>Couldn’t load players</h3>
                <p>{error}</p>
                <button type="button" className="btn btn-primary" onClick={() => void loadPlayers()}>
                  Try again
                </button>
              </div>
            ) : (
              <SwipeDeck
                players={players}
                index={index}
                busy={busy}
                canUndo={canUndo}
                canPlay={canPlay}
                onSkip={handleSkip}
                onPlay={handlePlay}
                onUndo={handleUndo}
                onRefresh={() => void loadPlayers()}
              />
            )
          ) : loadingConnections ? (
            <div className="people-loading">Loading connections…</div>
          ) : connections.length === 0 ? (
            <div className="people-deck-empty" style={{ margin: "0 auto" }}>
              <h3>No connections yet</h3>
              <p>When someone accepts your Play Call, they’ll show up here.</p>
            </div>
          ) : (
            <div className="connections-list">
              {connections.map((connection) => (
                <ConnectionRow key={connection.connectionId} connection={connection} />
              ))}
            </div>
          )}
        </div>
      </section>
      {toast ? <div className="people-toast">{toast}</div> : null}
    </main>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import LocationControl from "@/components/LocationControl";
import { useLocationPreference } from "@/components/LocationProvider";
import ConnectionsPane from "@/components/people/ConnectionsPane";
import SwipeDeck from "@/components/people/SwipeDeck";
import PlayCallSheet from "@/components/people/PlayCallSheet";
import Loader from "@/components/ui/Loader";
import { authMessage } from "@/lib/auth";
import {
  fetchDiscoverPlayers,
  fetchPeopleConnections,
  rankDiscoverPlayersByDistance,
  sharedSportName,
  swipePass,
  unswipePlayer,
  type DiscoverPlayer,
} from "@/lib/people";
import { fetchSports, type Connection, type SportOption } from "@/lib/profile";

type Tab = "discover" | "connections";
type Decision = { type: "skip"; playerId: string };

function CenteredLoader({ label }: { label: string }) {
  return (
    <div
      className="people-loader-center"
      style={{
        width: "100%",
        minHeight: "50vh",
        display: "grid",
        placeItems: "center",
      }}
    >
      <Loader variant="section" label={label} />
    </div>
  );
}

export default function DiscoverPage() {
  const { ready, token, profile } = useAuth();
  const { city, coords } = useLocationPreference();

  const [tab, setTab] = useState<Tab>("discover");
  const [players, setPlayers] = useState<DiscoverPlayer[]>([]);
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [catalog, setCatalog] = useState<SportOption[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [connectionsError, setConnectionsError] = useState("");
  const playerLoadSequence = useRef(0);
  const connectionLoadSequence = useRef(0);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [playCallTarget, setPlayCallTarget] = useState<DiscoverPlayer | null>(null);

  const mySports = useMemo(() => profile?.sports || [], [profile?.sports]);
  const discoverPlayers = useMemo(() => {
    return rankDiscoverPlayersByDistance(players, Boolean(coords));
  }, [coords, players]);
  const current = discoverPlayers[index] ?? null;
  const shared = current
    ? sharedSportName(mySports, current.sports || [])
    : null;

  const canPlay = Boolean(
    shared && catalog.some((sport) => sport.name === shared),
  );

  const canUndo =
    decisions.length > 0 &&
    decisions[decisions.length - 1]?.type === "skip";

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  const loadPlayers = useCallback(async () => {
    if (!token) return;

    const sequence = ++playerLoadSequence.current;

    setLoadingPlayers(true);
    setError("");

    try {
      const [list, sports] = await Promise.all([
        fetchDiscoverPlayers(
          token,
          { city, coords },
        ),
        fetchSports(token),
      ]);

      if (sequence !== playerLoadSequence.current) return;

      setPlayers(list);
      setCatalog(sports.sports || []);
      setIndex(0);
      setDecisions([]);
    } catch (err) {
      if (sequence === playerLoadSequence.current) {
        setError(authMessage(err));
      }
    } finally {
      if (sequence === playerLoadSequence.current) {
        setLoadingPlayers(false);
      }
    }
  }, [token, city, coords]);

  const loadConnections = useCallback(async () => {
    if (!token) return;

    const sequence = ++connectionLoadSequence.current;

    setLoadingConnections(true);
    setConnectionsError("");

    try {
      const result = await fetchPeopleConnections(token);

      if (sequence === connectionLoadSequence.current) {
        setConnections(result);
      }
    } catch (err) {
      if (sequence === connectionLoadSequence.current) {
        setConnectionsError(authMessage(err));
      }
    } finally {
      if (sequence === connectionLoadSequence.current) {
        setLoadingConnections(false);
      }
    }
  }, [token]);

  useEffect(() => {
    if (!ready || !token) return;

    let active = true;

    queueMicrotask(() => {
      if (active) void loadPlayers();
    });

    return () => {
      active = false;
      playerLoadSequence.current += 1;
    };
  }, [ready, token, loadPlayers]);

  useEffect(() => {
    if (tab !== "connections" || !token) return;

    let active = true;

    queueMicrotask(() => {
      if (active) void loadConnections();
    });

    return () => {
      active = false;
      connectionLoadSequence.current += 1;
    };
  }, [tab, token, loadConnections]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  function handleSkip(player: DiscoverPlayer) {
    if (!token) return;

    setDecisions((prev) => [
      ...prev,
      { type: "skip", playerId: player.id },
    ]);

    setIndex((prev) => prev + 1);

    void swipePass(token, player.id).catch((err) => {
      setIndex((prev) => Math.max(0, prev - 1));

      setDecisions((prev) =>
        prev.filter(
          (decision) =>
            !(decision.type === "skip" && decision.playerId === player.id),
        ),
      );

      showToast(authMessage(err));
    });
  }

  function handlePlay(player: DiscoverPlayer) {
    if (!token) return;
    setPlayCallTarget(player);
  }

  function handleUndo() {
    if (!token || !canUndo) return;

    const last = decisions[decisions.length - 1];

    if (!last) return;

    setIndex((prev) => Math.max(0, prev - 1));
    setDecisions((prev) => prev.slice(0, -1));

    void unswipePlayer(token, last.playerId).catch((err) => {
      setIndex((prev) => prev + 1);
      setDecisions((prev) => [...prev, last]);
      showToast(authMessage(err));
    });
  }

  const signedOut = ready && !token;

  const hero = useMemo(
    () => (
      <section className="people-hero">
        <div className="container people-hero-row">
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 18,
              }}
            >
              <div className="eyebrow" style={{ marginBottom: 0 }}>
                People on PACEE
              </div>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "9px 16px",
                  borderRadius: 999,
                  background: "#fff0cc",
                  border: "1px solid #e8bd68",
                  color: "#805000",
                  fontSize: 12,
                  fontWeight: 900,
                  letterSpacing: "0.09em",
                  textTransform: "uppercase",
                  boxShadow: "0 4px 14px rgba(138, 87, 0, 0.16)",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    background: "#d89520",
                    boxShadow: "0 0 0 3px rgba(216, 149, 32, 0.18)",
                  }}
                />
                Coming Soon
              </span>
            </div>
            <h1>Find someone to play with.</h1>
            <p className="subhead">
              Skip who isn’t a fit. Send a Play Call when you want a game.
            </p>
          </div>

          <div className="people-hero-aside">
            <LocationControl />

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
        </div>
      </section>
    ),
    [ready, token, tab],
  );

  if (!ready) {
    return (
      <main className="people-page people-page-fit">
        {hero}

        <section className="people-body">
          <div className="container people-body-inner">
            <CenteredLoader label="Loading discover..." />
          </div>
        </section>
      </main>
    );
  }

  if (signedOut) {
    return (
      <main className="people-page people-page-fit">
        {hero}

        <div className="people-body">
          <div className="container">
            <div className="people-gate">
              <h2>Sign in to discover players</h2>
              <p>
                Your deck, connections, and Play Calls stay with your account.
              </p>

              <Link className="btn btn-primary" href="/signin">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      className={`people-page people-page-fit${
        tab === "connections" ? " people-page-connections" : ""
      }`}
    >
      {hero}

      <section className="people-body">
        <div className="container people-body-inner">
          {tab === "discover" ? (
            loadingPlayers ? (
              <CenteredLoader label="Finding players..." />
            ) : error ? (
              <div className="people-deck-empty" style={{ margin: "0 auto" }}>
                <h3>Couldn’t load players</h3>
                <p>{error}</p>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void loadPlayers()}
                >
                  Try again
                </button>
              </div>
            ) : (
              <SwipeDeck
                players={discoverPlayers}
                index={index}
                canUndo={canUndo}
                canPlay={canPlay}
                sharedSport={shared}
                onSkip={handleSkip}
                onPlay={handlePlay}
                onUndo={handleUndo}
                onRefresh={() => void loadPlayers()}
                onBlockedPlay={() =>
                  showToast("No shared sport — skip or open their profile")
                }
              />
            )
          ) : (
            <ConnectionsPane
              connections={connections}
              suggestions={players}
              loading={loadingConnections}
              error={connectionsError}
              onRetry={() => void loadConnections()}
              token={token}
            />
          )}
        </div>
      </section>

      {toast ? <div className="people-toast">{toast}</div> : null}
      {playCallTarget && token ? (
        <PlayCallSheet
          open
          token={token}
          recipientId={playCallTarget.id}
          recipientName={playCallTarget.displayName || "this player"}
          mySports={mySports}
          theirSports={playCallTarget.sports || []}
          onClose={() => setPlayCallTarget(null)}
          onSent={() => {
            setIndex((currentIndex) => currentIndex + 1);
            showToast("Play Call sent — waiting for them to accept.");
          }}
        />
      ) : null}
    </main>
  );
}

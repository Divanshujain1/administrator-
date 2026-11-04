
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Loader from "@/components/ui/Loader";
import { authMessage } from "@/lib/auth";
import { connectChatSocket } from "@/lib/socket";
import {
  FORMAT_LABEL,
  acceptPlayCall,
  declinePlayCall,
  fetchIncomingPlayCalls,
  fetchOutgoingPlayCalls,
  playCallOther,
  withdrawPlayCall,
  type PlayCall,
} from "@/lib/people";

function statusClass(status: string) {
  if (status === "pending") return "pending";
  if (status === "accepted") return "accepted";
  return "";
}

function CallCard({
  call,
  busyId,
  onAccept,
  onDecline,
  onWithdraw,
}: {
  call: PlayCall;
  busyId: string | null;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  onWithdraw: (id: string) => void;
}) {
  const other = playCallOther(call);
  const name = other?.displayName || "Player";
  const format = call.format ? FORMAT_LABEL[call.format] || call.format : null;
  const busy = busyId === call.id;

  return (
    <article className="play-call-card">
      <div>
        <h3>{name}</h3>
        <div className="play-call-meta">
          {[call.sport?.name, format].filter(Boolean).join(" · ")}
        </div>
      </div>
      <span className={`play-call-status ${statusClass(call.status)}`}>{call.status}</span>
      {call.contextNote ? <p className="play-call-note">&ldquo;{call.contextNote}&rdquo;</p> : null}
      <div className="play-call-actions">
        {other?.id ? (
          <Link className="btn btn-ghost" href={`/user/${other.id}`}>
            Profile
          </Link>
        ) : null}
        {call.direction === "incoming" && call.status === "pending" ? (
          <>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => onDecline(call.id)}>
              Decline
            </button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onAccept(call.id)}>
              Accept
            </button>
          </>
        ) : null}
        {call.direction === "outgoing" && call.status === "pending" ? (
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => onWithdraw(call.id)}>
            Withdraw
          </button>
        ) : null}
        {call.status === "accepted" && !call.matchId ? (
          <Link
            className="btn btn-primary"
            href={`/play/new?playCallId=${encodeURIComponent(call.id)}&sport=${encodeURIComponent(call.sport?.name || "")}&format=${encodeURIComponent(call.format || "")}`}
          >
            Create match
          </Link>
        ) : null}
        {call.status === "accepted" && call.matchId ? (
          <Link className="btn btn-ghost" href={`/play/${call.matchId}`}>
            View match
          </Link>
        ) : null}
      </div>
    </article>
  );
}

export default function PlayCallsPage() {
  const { ready, token } = useAuth();
  const [incoming, setIncoming] = useState<PlayCall[]>([]);
  const [outgoing, setOutgoing] = useState<PlayCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const loadSequence = useRef(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    const sequence = ++loadSequence.current;
    setLoading(true);
    setError("");
    try {
      const [inList, outList] = await Promise.all([
        fetchIncomingPlayCalls(token),
        fetchOutgoingPlayCalls(token),
      ]);
      if (sequence !== loadSequence.current) return;
      setIncoming(inList);
      setOutgoing(outList);
    } catch (err) {
      if (sequence === loadSequence.current) setError(authMessage(err));
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (ready && token) void load();
      else if (ready) setLoading(false);
    });
    return () => {
      active = false;
      loadSequence.current += 1;
    };
  }, [ready, token, load]);

  useEffect(() => {
    if (!ready || !token) return;
    let active = true;
    let socket: Awaited<ReturnType<typeof connectChatSocket>> | null = null;
    const onChanged = (payload: unknown) => {
      if (!payload || typeof payload !== "object") return;
      const event = payload as { playCallId?: unknown; status?: unknown };
      if (typeof event.playCallId !== "string" ||
          !["pending", "accepted", "declined", "withdrawn", "expired"].includes(String(event.status))) return;
      void load();
    };
    const onReconnect = () => void load();

    void connectChatSocket().then((connectedSocket) => {
      if (!active) return;
      socket = connectedSocket;
      socket.on("play_call:changed", onChanged);
      socket.on("connect", onReconnect);
    }).catch(() => {
      // REST-backed initial loading remains available when Socket.IO is offline.
    });

    return () => {
      active = false;
      socket?.off("play_call:changed", onChanged);
      socket?.off("connect", onReconnect);
    };
  }, [ready, token, load]);

  async function run(id: string, action: () => Promise<unknown>, success: string) {
    setBusyId(id);
    try {
      await action();
      showToast(success);
      await load();
    } catch (err) {
      showToast(authMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (!ready) {
    return (
      <main className="people-page">
        <Loader variant="page" label="Loading Play Calls..." />
      </main>
    );
  }

  if (!token) {
    return (
      <main className="people-page">
        <section className="people-hero">
          <div className="container">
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
                Play Calls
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
            <h1>Your Play Calls</h1>
            <p className="subhead">Accept, decline, or follow up once someone wants to play.</p>
          </div>
        </section>
        <div className="container">
          <div className="people-gate">
            <h2>Sign in to see Play Calls</h2>
            <p>Incoming and outgoing requests live on your account.</p>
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
                Play Calls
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
            <h1>Your Play Calls</h1>
            <p className="subhead">Accept, decline, or create a match once you’re both in.</p>
          </div>
          <Link className="btn btn-ghost" href="/discover">
            Discover players
          </Link>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container">
          {loading ? (
            <Loader variant="section" label="Loading Play Calls..." />
          ) : error ? (
            <div className="people-deck-empty" style={{ margin: "0 auto" }}>
              <h3>Couldn’t load Play Calls</h3>
              <p>{error}</p>
              <button type="button" className="btn btn-primary" onClick={() => void load()}>
                Try again
              </button>
            </div>
          ) : (
            <div className="play-calls-grid">
              <div>
                <h2 className="play-calls-heading">
                  Incoming
                </h2>
                {incoming.length === 0 ? (
                  <div className="people-deck-empty">
                    <h3>No incoming calls</h3>
                    <p>When someone wants to play with you, it shows up here.</p>
                  </div>
                ) : (
                  <div className="play-call-list">
                    {incoming.map((call) => (
                      <CallCard
                        key={call.id}
                        call={{ ...call, direction: "incoming" }}
                        busyId={busyId}
                        onAccept={(id) =>
                          void run(id, () => acceptPlayCall(token, id), "Play Call accepted")
                        }
                        onDecline={(id) =>
                          void run(id, () => declinePlayCall(token, id), "Play Call declined")
                        }
                        onWithdraw={() => {}}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h2 className="play-calls-heading">
                  Outgoing
                </h2>
                {outgoing.length === 0 ? (
                  <div className="people-deck-empty">
                    <h3>No outgoing calls</h3>
                    <p>
                      Send one from{" "}
                      <Link href="/discover" className="player-card-link">
                        Discover
                      </Link>
                      .
                    </p>
                  </div>
                ) : (
                  <div className="play-call-list">
                    {outgoing.map((call) => (
                      <CallCard
                        key={call.id}
                        call={{ ...call, direction: "outgoing" }}
                        busyId={busyId}
                        onAccept={() => {}}
                        onDecline={() => {}}
                        onWithdraw={(id) =>
                          void run(id, () => withdrawPlayCall(token, id), "Play Call withdrawn")
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
      {toast ? <div className="people-toast">{toast}</div> : null}
    </main>
  );
}

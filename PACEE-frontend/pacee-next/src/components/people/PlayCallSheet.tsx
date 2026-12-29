"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ThemeSelect } from "@/components/account/editors";
import { ApiError } from "@/lib/api";
import { createPlayCall, selectedPlayCallSportName, SPORT_FORMATS } from "@/lib/people";
import { fetchSports, type SportOption } from "@/lib/profile";

export default function PlayCallSheet({
  open,
  token,
  recipientId,
  recipientName,
  mySports,
  theirSports,
  onClose,
  onSent,
}: {
  open: boolean;
  token: string;
  recipientId: string;
  recipientName: string;
  mySports: string[];
  theirSports: string[];
  onClose: () => void;
  onSent: () => void;
}) {
  const [catalog, setCatalog] = useState<SportOption[]>([]);
  const [sportName, setSportName] = useState("");
  const [format, setFormat] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState("");
  const [catalogError, setCatalogError] = useState("");

  const shared = useMemo(
    () => [...new Set(mySports.filter((name) => theirSports.includes(name)))].sort(),
    [mySports, theirSports],
  );
  const selectedSport = selectedPlayCallSportName(shared, sportName);
  const formats = useMemo(() => SPORT_FORMATS[selectedSport] || [], [selectedSport]);

  const closeSheet = useCallback(() => {
    if (busy || submittingRef.current) return;
    setError("");
    setCatalogError("");
    setNote("");
    setFormat("");
    setSportName("");
    setBusy(false);
    onClose();
  }, [busy, onClose]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void fetchSports(token)
      .then((data) => {
        if (!active) return;
        const sports = data.sports || [];
        setCatalog(sports);
        if (!sports.length) setCatalogError("No sports are available right now.");
      })
      .catch(() => {
        if (!active) return;
        setCatalog([]);
        setCatalogError("Could not load the sport list. Close and reopen this sheet to retry.");
      });
    return () => {
      active = false;
    };
  }, [open, token]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeSheet();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, closeSheet]);

  if (!open || typeof document === "undefined") return null;

  async function submit() {
    if (submittingRef.current) return;
    if (!shared.includes(selectedSport)) {
      setError("You and this player need to share a sport before sending a Play Call.");
      return;
    }
    const sport = catalog.find((item) => item.name === selectedSport);
    if (!sport) {
      setError("Pick a sport to play.");
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    setError("");
    try {
      const playCall = await createPlayCall(token, {
        recipientId,
        sportId: sport.id,
        format: format || undefined,
        contextNote: note.trim() || undefined,
      });
      if (!playCall?.id) throw new Error("The server did not confirm the Play Call. Please retry.");
      onSent();
      setError("");
      setCatalogError("");
      setNote("");
      setFormat("");
      setSportName("");
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Your session expired. Sign in again, then retry.");
      } else if (err instanceof ApiError && err.status === 404) {
        setError("This player is no longer available. Refresh Discover and try again.");
      } else if (err instanceof ApiError && err.status === 409) {
        setError(err.message || "A Play Call already exists with this player. Open Play Calls to review it.");
      } else if (err instanceof ApiError && err.status === 429) {
        setError("Too many Play Calls were sent. Wait a moment, then retry.");
      } else if (err instanceof ApiError && err.status === 403) {
        setError("You can’t send a Play Call to this player.");
      } else if (err instanceof ApiError && err.status === 408) {
        setError("The request timed out. Check your connection and retry.");
      } else {
        setError(err instanceof Error ? err.message : "Couldn't send the Play Call. Check your connection and retry.");
      }
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  }

  return createPortal(
    <div className="gallery-modal people-sheet" onClick={closeSheet}>
      <div
        className="gallery-modal-card editor"
        role="dialog"
        aria-modal="true"
        aria-label="Send Play Call"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="gallery-modal-head">
          <h3>Play with {recipientName}</h3>
          <button type="button" className="gallery-modal-close" aria-label="Close" onClick={closeSheet} disabled={busy}>
            ✕
          </button>
        </div>
        <div className="account-form">
          <label>
            Sport
            <ThemeSelect
              value={selectedSport}
              placeholder="Choose a sport"
              ariaLabel="Sport"
              options={shared.map((name) => ({ value: name, label: name }))}
              onChange={(value) => {
                setSportName(value);
                setFormat("");
              }}
              disabled={busy || shared.length === 0}
            />
          </label>
          {shared.length === 0 ? (
            <p className="profile-empty">You need at least one sport in common to send a Play Call.</p>
          ) : null}
          {shared.length > 0 && catalog.length === 0 && !catalogError ? (
            <p className="profile-empty">Loading sports...</p>
          ) : null}
          {catalogError ? <p className="profile-empty" role="alert">{catalogError}</p> : null}
          {formats.length ? (
            <label>
              Format
              <ThemeSelect
                value={format}
                placeholder="Optional"
                ariaLabel="Format"
                options={[{ value: "", label: "No format" }, ...formats]}
                onChange={setFormat}
                disabled={busy}
              />
            </label>
          ) : null}
          <label>
            Note
            <textarea
              value={note}
              maxLength={280}
              placeholder="Free this weekend?"
              disabled={busy}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          {error ? <p className="profile-empty" style={{ color: "#c0392b" }}>{error}</p> : null}
          <div className="sheet-actions">
            <button type="button" className="btn btn-ghost" onClick={closeSheet} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={busy || !selectedSport || shared.length === 0 || !catalog.length} aria-busy={busy}>
              {busy ? "Sending…" : "Send Play Call"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

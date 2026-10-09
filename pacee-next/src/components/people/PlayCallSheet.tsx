"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ThemeSelect } from "@/components/account/editors";
import { ApiError } from "@/lib/api";
import { createPlayCall, SPORT_FORMATS, sharedSportName } from "@/lib/people";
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
  const [error, setError] = useState("");

  const shared = useMemo(() => {
    const names = mySports.filter((name) => theirSports.includes(name)).sort();
    return names.length ? names : [...theirSports].sort();
  }, [mySports, theirSports]);

  const formats = SPORT_FORMATS[sportName] || [];

  useEffect(() => {
    if (!open) return;
    setError("");
    setNote("");
    setBusy(false);
    const initial = sharedSportName(mySports, theirSports) || shared[0] || "";
    setSportName(initial);
    setFormat("");
    void fetchSports(token)
      .then((data) => setCatalog(data.sports || []))
      .catch(() => setCatalog([]));
  }, [open, token, mySports, theirSports, shared]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!formats.some((item) => item.value === format)) setFormat("");
  }, [formats, format]);

  if (!open || typeof document === "undefined") return null;

  async function submit() {
    if (busy) return;
    const sport = catalog.find((item) => item.name === sportName);
    if (!sport) {
      setError("Pick a sport to play.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await createPlayCall(token, {
        recipientId,
        sportId: sport.id,
        format: format || undefined,
        contextNote: note.trim() || undefined,
      });
      onSent();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("Play Call already sent.");
      } else {
        setError(err instanceof Error ? err.message : "Couldn't send Play Call");
      }
      setBusy(false);
    }
  }

  return createPortal(
    <div className="gallery-modal people-sheet" onClick={onClose}>
      <div
        className="gallery-modal-card editor"
        role="dialog"
        aria-modal="true"
        aria-label="Send Play Call"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="gallery-modal-head">
          <h3>Play with {recipientName}</h3>
          <button type="button" className="gallery-modal-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="account-form">
          <label>
            Sport
            <ThemeSelect
              value={sportName}
              placeholder="Choose a sport"
              ariaLabel="Sport"
              options={shared.map((name) => ({ value: name, label: name }))}
              onChange={setSportName}
            />
          </label>
          {formats.length ? (
            <label>
              Format
              <ThemeSelect
                value={format}
                placeholder="Optional"
                ariaLabel="Format"
                options={[{ value: "", label: "No format" }, ...formats]}
                onChange={setFormat}
              />
            </label>
          ) : null}
          <label>
            Note
            <textarea
              value={note}
              maxLength={280}
              placeholder="Free this weekend?"
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          {error ? <p className="profile-empty" style={{ color: "#c0392b" }}>{error}</p> : null}
          <div className="sheet-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={busy || !sportName}>
              {busy ? "Sending…" : "Send Play Call"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

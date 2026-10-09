"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ApiError } from "@/lib/api";
import {
  REPORT_REASONS,
  blockUser,
  createReport,
  unblockUser,
  type ReportReason,
} from "@/lib/people";

type Screen = "menu" | "confirmBlock" | "report";

export default function SafetySheet({
  open,
  token,
  targetUserId,
  targetName,
  blockedByMe,
  contextType = "profile",
  contextId,
  onClose,
  onBlockChanged,
  onReported,
}: {
  open: boolean;
  token: string;
  targetUserId: string;
  targetName: string;
  blockedByMe: boolean;
  contextType?: "profile" | "play_call" | "chat";
  contextId?: string;
  onClose: () => void;
  onBlockChanged: (blocked: boolean) => void;
  onReported?: () => void;
}) {
  const [screen, setScreen] = useState<Screen>("menu");
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setScreen("menu");
    setReason(null);
    setDetails("");
    setBusy(false);
    setError("");
  }, [open]);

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

  if (!open || typeof document === "undefined") return null;

  async function toggleBlock() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (blockedByMe) {
        await unblockUser(token, targetUserId);
        onBlockChanged(false);
      } else {
        await blockUser(token, targetUserId);
        onBlockChanged(true);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't update block");
      setBusy(false);
    }
  }

  async function submitReport() {
    if (busy || !reason) return;
    setBusy(true);
    setError("");
    try {
      await createReport(token, {
        reportedUserId: targetUserId,
        reason,
        details: details.trim() || undefined,
        contextType,
        contextId: contextId || targetUserId,
      });
      onReported?.();
      onClose();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Couldn't submit report";
      setError(message);
      setBusy(false);
    }
  }

  const title =
    screen === "report" ? "Report player" : screen === "confirmBlock" ? (blockedByMe ? "Unblock" : "Block") : "Safety";

  return createPortal(
    <div className="gallery-modal people-sheet" onClick={onClose}>
      <div
        className="gallery-modal-card confirm"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="gallery-modal-head">
          <h3>{title}</h3>
          <button type="button" className="gallery-modal-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        {screen === "menu" ? (
          <div className="sheet-menu">
            <button type="button" className={blockedByMe ? "" : "danger"} onClick={() => setScreen("confirmBlock")}>
              {blockedByMe ? `Unblock ${targetName}` : `Block ${targetName}`}
            </button>
            <button type="button" className="danger" onClick={() => setScreen("report")}>
              Report {targetName}
            </button>
          </div>
        ) : null}

        {screen === "confirmBlock" ? (
          <>
            <p>
              {blockedByMe
                ? `Unblock ${targetName}? They can appear in Discover and send you Play Calls again.`
                : `Block ${targetName}? They won’t show up in Discover, and neither of you can send Play Calls.`}
            </p>
            {error ? <p className="profile-empty" style={{ color: "#c0392b" }}>{error}</p> : null}
            <div className="sheet-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setScreen("menu")} disabled={busy}>
                Back
              </button>
              <button type="button" className="btn btn-primary" onClick={() => void toggleBlock()} disabled={busy}>
                {busy ? "Working…" : blockedByMe ? "Unblock" : "Block"}
              </button>
            </div>
          </>
        ) : null}

        {screen === "report" ? (
          <>
            <p>Tell us what happened. Reporting does not block them automatically.</p>
            <div className="reason-grid">
              {REPORT_REASONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`reason-chip${reason === item.value ? " on" : ""}`}
                  onClick={() => setReason(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="account-form" style={{ marginTop: 12 }}>
              <label>
                Details (optional)
                <textarea
                  value={details}
                  maxLength={1000}
                  placeholder="Anything else we should know?"
                  onChange={(event) => setDetails(event.target.value)}
                />
              </label>
            </div>
            {error ? <p className="profile-empty" style={{ color: "#c0392b" }}>{error}</p> : null}
            <div className="sheet-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setScreen("menu")} disabled={busy}>
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void submitReport()}
                disabled={busy || !reason}
              >
                {busy ? "Sending…" : "Submit report"}
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

"use client";

import type { User } from "firebase/auth";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { authMessage, isGoogleOnlyUser, logout, setPasswordForGoogleUser } from "@/lib/auth";
import {
  addAvailability,
  addGroupMember,
  addPlayingArea,
  createGroup,
  deleteAvailability,
  deleteGalleryPhoto,
  deleteMyAccount,
  deletePlayingArea,
  deleteProfilePhoto,
  fetchConnections,
  fetchSports,
  removeSportSkill,
  reorderGallery,
  reorderPlayingAreas,
  saveSports,
  setSportSkill,
  updateAvailability,
  updateMyProfile,
  updatePlayingArea,
  uploadGalleryPhotos,
  uploadProfilePhoto,
  type Connection,
  type Group,
  type PlayingArea,
  type Profile,
  type ProfilePhoto,
  type SportOption,
  type SportSkill,
  type AvailabilityWindow,
} from "@/lib/profile";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const LEVELS = ["beginner", "intermediate", "advanced"];
const MAX_SPORTS = 5;

function Notice({ text, kind }: { text: string; kind?: string }) {
  if (!text) return null;
  return <p className={`notice${kind ? ` ${kind}` : ""}`}>{text}</p>;
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M9 7V5h6v2M8 7l1 13h6l1-13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ConfirmDialog({
  title,
  body,
  confirmLabel = "Delete",
  busy = false,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="gallery-modal confirm-modal" onClick={onClose}>
      <div
        className="gallery-modal-card confirm"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h3>{title}</h3>
        <p>{body}</p>
        <div className="account-actions">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={onConfirm}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

async function locateArea(name: string, city: string) {
  const query = [name, city].filter(Boolean).join(", ");
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`,
  );
  if (!response.ok) return null;
  const rows = (await response.json()) as { lat?: string; lon?: string }[];
  const latitude = Number(rows[0]?.lat);
  const longitude = Number(rows[0]?.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

export function IdentityEditor({
  token,
  profile,
  onChanged,
}: {
  token: string;
  profile: Profile;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState("");
  const [gender, setGender] = useState(profile.gender || "Male");
  const [skillLevel, setSkillLevel] = useState(profile.skillLevel || "beginner");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const ageRaw = String(form.get("age") || "").trim();
    setBusy(true);
    setMessage("");
    try {
      await updateMyProfile(token, {
        firstName: String(form.get("firstName") || "").trim(),
        lastName: String(form.get("lastName") || "").trim(),
        age: ageRaw ? Number(ageRaw) : null,
        gender,
        city: String(form.get("city") || "").trim(),
        bio: String(form.get("bio") || "").trim(),
        skillLevel,
      });
      await onChanged();
      setKind("ok");
      setMessage("Profile saved.");
    } catch (err) {
      setKind("error");
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="account-form" onSubmit={onSubmit}>
      <div className="row">
        <label>
          First name
          <input name="firstName" defaultValue={profile.firstName} required />
        </label>
        <label>
          Last name
          <input name="lastName" defaultValue={profile.lastName} />
        </label>
      </div>
      <div className="row">
        <label>
          Age
          <input name="age" type="number" min={15} defaultValue={profile.age ?? ""} />
        </label>
        <label>
          Gender
          <ThemeSelect
            ariaLabel="Gender"
            value={gender}
            placeholder="Gender"
            options={["Female", "Male", "Others"].map((option) => ({ value: option, label: option }))}
            onChange={setGender}
          />
        </label>
      </div>
      <div className="row">
        <label>
          City
          <input name="city" defaultValue={profile.city} />
        </label>
        <label>
          Overall skill
          <ThemeSelect
            ariaLabel="Overall skill"
            value={skillLevel}
            placeholder="Skill"
            options={LEVELS.map((level) => ({
              value: level,
              label: level.charAt(0).toUpperCase() + level.slice(1),
            }))}
            onChange={setSkillLevel}
          />
        </label>
      </div>
      <label>
        Bio
        <textarea name="bio" defaultValue={profile.bio} />
      </label>
      <div className="account-actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          Save profile
        </button>
      </div>
      <Notice text={message} kind={kind} />
    </form>
  );
}

const PFP_STAGE = 220;

function coverScale(width: number, height: number) {
  return Math.max(PFP_STAGE / width, PFP_STAGE / height);
}

function clampPan(x: number, y: number, zoom: number, size: { w: number; h: number }) {
  const shownW = size.w * coverScale(size.w, size.h) * zoom;
  const shownH = size.h * coverScale(size.w, size.h) * zoom;
  const maxX = Math.max(0, (shownW - PFP_STAGE) / 2);
  const maxY = Math.max(0, (shownH - PFP_STAGE) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(-maxY, y)),
  };
}

export function PhotoEditor({
  token,
  photoUrl,
  onChanged,
  onPhotoChange,
}: {
  token: string;
  photoUrl: string;
  onChanged: () => Promise<void>;
  onPhotoChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const frameRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function closePreview() {
    setPreviewUrl("");
    setNatural(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  async function saveCrop() {
    const image = frameRef.current;
    if (!image || !natural) return;
    const out = 720;
    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = coverScale(natural.w, natural.h) * zoom;
    const dw = natural.w * scale * (out / PFP_STAGE);
    const dh = natural.h * scale * (out / PFP_STAGE);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out, out);
    ctx.drawImage(image, (out - dw) / 2 + pan.x * (out / PFP_STAGE), (out - dh) / 2 + pan.y * (out / PFP_STAGE), dw, dh);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) return;
    setBusy(true);
    setMessage("");
    try {
      const saved = await uploadProfilePhoto(token, new File([blob], "profile-photo.jpg", { type: "image/jpeg" }));
      onPhotoChange(saved.photoUrl);
      await onChanged();
      closePreview();
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const frameScale = natural ? coverScale(natural.w, natural.h) * zoom : 1;

  return (
    <div className="pfp-editor">
      {previewUrl ? (
        <div className="pfp-crop">
          <div
            className="pfp-stage"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { px: event.clientX, py: event.clientY, ox: pan.x, oy: pan.y };
            }}
            onPointerMove={(event) => {
              if (!drag.current || !natural) return;
              setPan(
                clampPan(
                  drag.current.ox + event.clientX - drag.current.px,
                  drag.current.oy + event.clientY - drag.current.py,
                  zoom,
                  natural,
                ),
              );
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
          >
            <img
              ref={frameRef}
              src={previewUrl}
              alt=""
              draggable={false}
              onLoad={(event) => {
                const img = event.currentTarget;
                setNatural({ w: img.naturalWidth, h: img.naturalHeight });
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              style={
                natural
                  ? {
                      width: natural.w,
                      height: natural.h,
                      transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${frameScale})`,
                    }
                  : undefined
              }
            />
          </div>
          <label className="pfp-zoom">
            Zoom
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              aria-label="Zoom"
              onChange={(event) => {
                const next = Number(event.target.value);
                setZoom(next);
                if (natural) setPan((current) => clampPan(current.x, current.y, next, natural));
              }}
            />
          </label>
          <div className="pfp-actions">
            <button type="button" className="text-btn" disabled={busy} onClick={closePreview}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" disabled={busy || !natural} onClick={() => void saveCrop()}>
              {busy ? "Saving…" : "Save photo"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="pfp-current">{photoUrl ? <img src={photoUrl} alt="" /> : null}</div>
          <div className="pfp-actions">
            <label className="btn btn-primary">
              Change photo
              <input
                type="file"
                accept="image/*"
                hidden
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  setPreviewUrl((current) => {
                    if (current) URL.revokeObjectURL(current);
                    return URL.createObjectURL(file);
                  });
                }}
              />
            </label>
            <button
              type="button"
              className="text-btn danger-btn"
              disabled={busy || !photoUrl}
              onClick={() => setConfirming(true)}
            >
              Remove photo
            </button>
          </div>
        </>
      )}
      {confirming ? (
        <ConfirmDialog
          title="Remove profile photo?"
          body="Your current photo will come off your profile."
          confirmLabel="Remove photo"
          busy={busy}
          onClose={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            setBusy(true);
            setMessage("");
            void deleteProfilePhoto(token)
              .then(() => {
                onPhotoChange("");
                return onChanged();
              })
              .catch((err) => setMessage(authMessage(err)))
              .finally(() => setBusy(false));
          }}
        />
      ) : null}
      <Notice text={message} kind="error" />
    </div>
  );
}

export function ThemeSelect({
  value,
  placeholder,
  options,
  disabled,
  ariaLabel,
  onChange,
}: {
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
  disabled?: boolean;
  ariaLabel: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`theme-select${open ? " open" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="theme-select-trigger"
        aria-label={ariaLabel}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((currentOpen) => !currentOpen)}
      >
        <span className={current ? "" : "placeholder"}>{current?.label || placeholder}</span>
      </button>
      {open ? (
        <ul className="theme-select-menu" role="listbox">
          {options.map((option) => (
            <li key={option.value || "empty"}>
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={option.value === value ? "on" : ""}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function SportsEditor({
  token,
  sports,
  skills,
  onChanged,
}: {
  token: string;
  sports: string[];
  skills: SportSkill[];
  onChanged: () => Promise<void>;
}) {
  const [catalog, setCatalog] = useState<SportOption[]>([]);
  const [picked, setPicked] = useState(sports);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingSport, setPendingSport] = useState<string | null>(null);

  useEffect(() => {
    setPicked(sports);
  }, [sports]);

  useEffect(() => {
    void fetchSports(token)
      .then((data) => setCatalog(data.sports))
      .catch((err) => setMessage(authMessage(err)));
  }, [token]);

  async function persist(next: string[]) {
    const previous = picked;
    setPicked(next);
    setBusy(true);
    setMessage("");
    try {
      await saveSports(token, next);
      await onChanged();
    } catch (err) {
      setPicked(previous);
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function changeSkill(sportId: string | number, skillLevel: string) {
    setBusy(true);
    setMessage("");
    try {
      if (skillLevel) await setSportSkill(token, sportId, skillLevel);
      else await removeSportSkill(token, sportId);
      await onChanged();
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const available = catalog.filter((sport) => !picked.includes(sport.name));

  return (
    <div className="sport-editor">
      <ThemeSelect
        ariaLabel="Add a sport"
        value=""
        placeholder={picked.length >= MAX_SPORTS ? "Five sports selected" : "Choose a sport"}
        disabled={busy || picked.length >= MAX_SPORTS}
        options={available.map((sport) => ({ value: sport.name, label: sport.name }))}
        onChange={(name) => {
          if (!name || picked.includes(name) || picked.length >= MAX_SPORTS) return;
          void persist([...picked, name]);
        }}
      />
      <div className="sport-editor-list">
        {picked.map((name) => {
          const option = catalog.find((sport) => sport.name === name);
          const current = skills.find((skill) => skill.sportName === name)?.skillLevel || "";
          return (
            <div className="sport-editor-row" key={name}>
              <strong>{name}</strong>
              <ThemeSelect
                ariaLabel={`${name} skill`}
                value={current}
                placeholder="No skill yet"
                disabled={busy || !option}
                options={[
                  { value: "", label: "No skill yet" },
                  ...LEVELS.map((level) => ({
                    value: level,
                    label: level.charAt(0).toUpperCase() + level.slice(1),
                  })),
                ]}
                onChange={(skillLevel) => {
                  if (!option) return;
                  void changeSkill(option.id, skillLevel);
                }}
              />
              <button
                type="button"
                className="sport-delete"
                aria-label={`Delete ${name}`}
                disabled={busy}
                onClick={() => setPendingSport(name)}
              >
                <TrashIcon />
              </button>
            </div>
          );
        })}
      </div>
      <Notice text={message} kind="error" />
      {pendingSport ? (
        <ConfirmDialog
          title={`Remove ${pendingSport}?`}
          body="This sport will come off your profile."
          busy={busy}
          onClose={() => setPendingSport(null)}
          onConfirm={() => {
            const name = pendingSport;
            setPendingSport(null);
            void persist(picked.filter((item) => item !== name));
          }}
        />
      ) : null}
    </div>
  );
}

export function GroupsEditor({
  token,
  groups,
  sports,
  onChanged,
}: {
  token: string;
  groups: Group[];
  sports: string[];
  onChanged: () => Promise<void>;
}) {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [sportName, setSportName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [userId, setUserId] = useState("");

  useEffect(() => {
    void fetchConnections(token)
      .then((data) => setConnections(data.connections))
      .catch(() => setConnections([]));
  }, [token]);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    setMessage("");
    try {
      await createGroup(token, {
        name: trimmed,
        sportName: sportName || undefined,
      });
      setName("");
      setSportName("");
      setQuery("");
      await onChanged();
      setMessage("Group created.");
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupId || !userId) return;
    setBusy(true);
    setMessage("");
    try {
      await addGroupMember(token, groupId, userId);
      await onChanged();
      setMessage("Connection added to the group.");
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const needle = query.trim().toLowerCase();
  const visible = groups.filter((group) => {
    if (!needle) return true;
    return (
      group.name.toLowerCase().includes(needle) ||
      (group.sportName || "").toLowerCase().includes(needle)
    );
  });

  return (
    <div className="group-editor">
      <input
        className="group-search"
        value={query}
        placeholder="Search your groups"
        onChange={(event) => setQuery(event.target.value)}
      />
      {visible.length ? (
        <div className="group-results">
          {visible.map((group) => (
            <div className="group-result" key={group.id}>
              <strong>{group.name}</strong>
              <span>
                {[group.sportName, `${group.memberCount} ${group.memberCount === 1 ? "player" : "players"}`]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="profile-empty">{needle ? "No groups match that search." : "No groups yet."}</p>
      )}
      <form className="group-create" onSubmit={onCreate}>
        <input
          value={name}
          placeholder="New group name"
          required
          onChange={(event) => setName(event.target.value)}
        />
        <ThemeSelect
          ariaLabel="Group sport"
          value={sportName}
          placeholder="Any sport"
          options={[{ value: "", label: "Any sport" }, ...sports.map((sport) => ({ value: sport, label: sport }))]}
          onChange={setSportName}
        />
        <button className="btn btn-primary" type="submit" disabled={busy}>
          Create
        </button>
      </form>
      {groups.length && connections.length ? (
        <form className="group-create" onSubmit={onAdd}>
          <ThemeSelect
            ariaLabel="Group"
            value={groupId}
            placeholder="Choose a group"
            options={groups.map((group) => ({ value: group.id, label: group.name }))}
            onChange={setGroupId}
          />
          <ThemeSelect
            ariaLabel="Connection"
            value={userId}
            placeholder="Choose a player"
            options={connections.map((row) => ({
              value: row.partner.id,
              label: row.partner.displayName || "Player",
            }))}
            onChange={setUserId}
          />
          <button className="btn btn-primary" type="submit" disabled={busy || !groupId || !userId}>
            Add
          </button>
        </form>
      ) : null}
      <Notice text={message} kind={message.includes("created") || message.includes("added") ? "ok" : "error"} />
    </div>
  );
}

function GalleryTile({
  photo,
  plus,
  busy,
  dragging,
  onRemove,
  onPlus,
  onDragStart,
  onDragEnd,
  onDrop,
}: {
  photo: ProfilePhoto;
  plus?: boolean;
  busy: boolean;
  dragging: boolean;
  onRemove: () => void;
  onPlus?: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: (fromId: string) => void;
}) {
  return (
    <div
      className={`gallery-item${dragging ? " dragging" : ""}${plus ? " has-more" : ""}`}
      draggable={!busy}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", photo.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(event.dataTransfer.getData("text/plain"));
      }}
    >
      <img src={photo.photoUrl} alt="" draggable={false} />
      <button
        type="button"
        className="gallery-x"
        aria-label="Remove photo"
        disabled={busy}
        draggable={false}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onRemove();
        }}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 2l8 8M10 2L2 10" />
        </svg>
      </button>
      {plus ? (
        <button
          type="button"
          className="gallery-plus"
          aria-label="Show all photos"
          draggable={false}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onPlus?.();
          }}
        >
          +
        </button>
      ) : null}
    </div>
  );
}

export function GalleryEditor({
  token,
  photos,
  onChanged,
}: {
  token: string;
  photos: ProfilePhoto[];
  onChanged: () => Promise<void>;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState(photos);
  const [dragId, setDragId] = useState<string | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const dragIdRef = useRef<string | null>(null);

  useEffect(() => {
    setOrder(photos);
  }, [photos]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  function dropOn(fromId: string, targetId: string) {
    dragIdRef.current = null;
    setDragId(null);
    if (!fromId || fromId === targetId) return;
    const next = order.slice();
    const from = next.findIndex((photo) => photo.id === fromId);
    const to = next.findIndex((photo) => photo.id === targetId);
    if (from < 0 || to < 0) return;
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    const previous = order;
    setOrder(next);
    setBusy(true);
    setMessage("");
    void reorderGallery(token, next.map((photo) => photo.id))
      .then(() => onChanged())
      .catch((err) => {
        setOrder(previous);
        setMessage(authMessage(err));
      })
      .finally(() => setBusy(false));
  }

  function remove(photoId: string) {
    setPendingPhoto(photoId);
  }

  function confirmRemove() {
    const photoId = pendingPhoto;
    if (!photoId) return;
    setPendingPhoto(null);
    setBusy(true);
    setMessage("");
    void deleteGalleryPhoto(token, photoId)
      .then(() => onChanged())
      .catch((err) => setMessage(authMessage(err)))
      .finally(() => setBusy(false));
  }

  function addFiles(list: FileList | null) {
    const files = Array.from(list || []);
    if (!files.length) return;
    setBusy(true);
    setMessage("");
    void uploadGalleryPhotos(token, files)
      .then(() => onChanged())
      .catch((err) => setMessage(authMessage(err)))
      .finally(() => setBusy(false));
  }

  const preview = order.slice(0, 3);
  const overflow = order.length > 3;

  function tiles(list: ProfilePhoto[], showPlus: boolean) {
    return list.map((photo, index) => (
      <GalleryTile
        key={photo.id}
        photo={photo}
        plus={showPlus && overflow && index === 2}
        busy={busy}
        dragging={dragId === photo.id}
        onRemove={() => remove(photo.id)}
        onPlus={() => setOpen(true)}
        onDragStart={() => {
          dragIdRef.current = photo.id;
          setDragId(photo.id);
        }}
        onDragEnd={() => {
          dragIdRef.current = null;
          setDragId(null);
        }}
        onDrop={(fromId) => dropOn(fromId || dragIdRef.current || "", photo.id)}
      />
    ));
  }

  return (
    <div className="gallery-editor">
      {order.length > 0 ? <div className="gallery-grid">{tiles(preview, true)}</div> : null}
      <label className="btn btn-dark gallery-add">
        {busy ? "Working…" : "Add photos"}
        <input
          type="file"
          accept="image/*"
          multiple
          hidden
          disabled={busy}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </label>
      <Notice text={message} kind="error" />
      {open
        ? createPortal(
            <div className="gallery-modal" onClick={() => setOpen(false)}>
              <div
                className="gallery-modal-card"
                role="dialog"
                aria-modal="true"
                aria-label="All photos"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="gallery-modal-head">
                  <h3>All photos</h3>
                  <div className="gallery-modal-tools">
                    <label className="gallery-head-add">
                      Add
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        disabled={busy}
                        onChange={(event) => {
                          addFiles(event.target.files);
                          event.target.value = "";
                        }}
                      />
                    </label>
                    <button type="button" className="gallery-x" aria-label="Close" onClick={() => setOpen(false)}>
                      <svg viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M2 2l8 8M10 2L2 10" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="gallery-grid modal">{tiles(order, false)}</div>
              </div>
            </div>,
            document.body,
          )
        : null}
      {pendingPhoto ? (
        <ConfirmDialog
          title="Remove this photo?"
          body="It will be deleted from your gallery."
          busy={busy}
          onClose={() => setPendingPhoto(null)}
          onConfirm={confirmRemove}
        />
      ) : null}
    </div>
  );
}

export function ScheduleEditor({
  token,
  windows,
  areas,
  city,
  homeLatitude,
  homeLongitude,
  travelRadiusKm,
  onChanged,
}: {
  token: string;
  windows: AvailabilityWindow[];
  areas: PlayingArea[];
  city: string;
  homeLatitude: number | null;
  homeLongitude: number | null;
  travelRadiusKm: number | null;
  onChanged: () => Promise<void>;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingWindow, setEditingWindow] = useState<string | null>(null);
  const [times, setTimes] = useState({ startTime: "", endTime: "" });
  const [renaming, setRenaming] = useState<string | null>(null);
  const [areaName, setAreaName] = useState("");
  const [draftArea, setDraftArea] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("1");
  const [areaOrder, setAreaOrder] = useState(areas);
  const [areaDragId, setAreaDragId] = useState<string | null>(null);
  const [pendingWindow, setPendingWindow] = useState<string | null>(null);
  const [pendingArea, setPendingArea] = useState<string | null>(null);
  const areaDragRef = useRef<string | null>(null);

  useEffect(() => {
    setAreaOrder(areas);
  }, [areas]);

  async function run(work: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setMessage("");
    try {
      await work();
      await onChanged();
      setMessage(ok);
      return true;
    } catch (err) {
      setMessage(authMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const areaRows = areaOrder.map((area, index) => (
    <div
      className={`availability-row${areaDragId === area.id ? " dragging" : ""}`}
      key={area.id}
      draggable={!busy && renaming !== area.id}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", area.id);
        areaDragRef.current = area.id;
        setAreaDragId(area.id);
      }}
      onDragEnd={() => {
        areaDragRef.current = null;
        setAreaDragId(null);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const fromId = event.dataTransfer.getData("text/plain") || areaDragRef.current || "";
        areaDragRef.current = null;
        setAreaDragId(null);
        if (!fromId || fromId === area.id) return;
        const next = areaOrder.slice();
        const from = next.findIndex((item) => item.id === fromId);
        const to = next.findIndex((item) => item.id === area.id);
        if (from < 0 || to < 0) return;
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        const previous = areaOrder;
        setAreaOrder(next);
        setBusy(true);
        setMessage("");
        void reorderPlayingAreas(token, next.map((item) => item.id))
          .then(() => onChanged())
          .catch((err) => {
            setAreaOrder(previous);
            setMessage(authMessage(err));
          })
          .finally(() => setBusy(false));
      }}
    >
      <div className="icon">⌖</div>
      <div>
        {renaming === area.id ? (
          <input value={areaName} onChange={(event) => setAreaName(event.target.value)} />
        ) : (
          <b>{area.name}</b>
        )}
        {index === 0 && travelRadiusKm != null ? <small>{travelRadiusKm} km</small> : null}
      </div>
      <div className="area-tools">
        {renaming === area.id ? (
          <button
            type="button"
            className="text-btn"
            disabled={busy || !areaName.trim()}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={() =>
              void run(() => updatePlayingArea(token, area.id, { name: areaName.trim() }), "Area updated.").then(
                (saved) => {
                  if (saved) setRenaming(null);
                },
              )
            }
          >
            Save
          </button>
        ) : (
          <button
            type="button"
            className="text-btn"
            disabled={busy}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={() => {
              setRenaming(area.id);
              setAreaName(area.name);
            }}
          >
            Rename
          </button>
        )}
        <button
          type="button"
          className="sport-delete"
          aria-label={`Delete ${area.name}`}
          disabled={busy}
          draggable={false}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={() => setPendingArea(area.id)}
        >
          <TrashIcon />
        </button>
      </div>
    </div>
  ));

  return (
    <>
      {areaRows.length > 0 ? <div className="area-list">{areaRows}</div> : null}
      <div className="account-form">
      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void run(
            () =>
              addAvailability(token, {
                dayOfWeek: Number(dayOfWeek),
                startTime: String(form.get("startTime") || ""),
                endTime: String(form.get("endTime") || ""),
              }),
            "Availability added.",
          );
        }}
      >
        <div className="row three">
          <label>
            Day
            <ThemeSelect
              ariaLabel="Day"
              value={dayOfWeek}
              placeholder="Day"
              options={WEEKDAYS.map((day, index) => ({ value: String(index), label: day }))}
              onChange={setDayOfWeek}
            />
          </label>
          <label>
            From
            <input name="startTime" type="time" required defaultValue="18:00" />
          </label>
          <label>
            To
            <input name="endTime" type="time" required defaultValue="20:00" />
          </label>
        </div>
        <button className="btn btn-dark" type="submit" disabled={busy}>
          Add hours
        </button>
      </form>
      {windows.map((window) => (
        <div className="account-actions" key={window.id}>
          <span className="notice">
            {WEEKDAYS[window.dayOfWeek]} {window.startTime}–{window.endTime}
          </span>
          <button
            type="button"
            className="text-btn danger-btn"
            disabled={busy}
            onClick={() => setPendingWindow(window.id)}
          >
            Remove
          </button>
          <button
            type="button"
            className="text-btn"
            disabled={busy}
            onClick={() => {
              setEditingWindow(window.id);
              setTimes({ startTime: window.startTime.slice(0, 5), endTime: window.endTime.slice(0, 5) });
            }}
          >
            Edit times
          </button>
          {editingWindow === window.id ? (
            <>
              <input
                type="time"
                value={times.startTime}
                onChange={(event) => setTimes((current) => ({ ...current, startTime: event.target.value }))}
              />
              <input
                type="time"
                value={times.endTime}
                onChange={(event) => setTimes((current) => ({ ...current, endTime: event.target.value }))}
              />
              <button
                type="button"
                className="text-btn"
                disabled={busy}
                onClick={() =>
                  void run(() => updateAvailability(token, window.id, times), "Availability updated.").then((saved) => {
                    if (saved) setEditingWindow(null);
                  })
                }
              >
                Save times
              </button>
            </>
          ) : null}
        </div>
      ))}
      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault();
          const name = draftArea.trim();
          if (!name) return;
          setBusy(true);
          setMessage("");
          void (async () => {
            try {
              let coords = await locateArea(name, city);
              if (!coords && homeLatitude != null && homeLongitude != null) {
                coords = { latitude: homeLatitude, longitude: homeLongitude };
              }
              if (!coords) {
                setMessage("Couldn't find that place. Try a more specific name.");
                return;
              }
              await addPlayingArea(token, { name, latitude: coords.latitude, longitude: coords.longitude });
              setDraftArea("");
              await onChanged();
              setMessage("Playing area added.");
            } catch (err) {
              setMessage(authMessage(err));
            } finally {
              setBusy(false);
            }
          })();
        }}
      >
        <label>
          Playing area
          <input
            name="name"
            placeholder="Baner"
            required
            value={draftArea}
            onChange={(event) => setDraftArea(event.target.value)}
          />
        </label>
        <button className="btn btn-dark" type="submit" disabled={busy}>
          Add area
        </button>
      </form>
      <Notice text={message} kind={message.includes("added") || message.includes("updated") || message.includes("removed") || message.includes("reordered") ? "ok" : "error"} />
      {pendingWindow ? (
        <ConfirmDialog
          title="Remove these hours?"
          body="This time will come off your availability."
          busy={busy}
          onClose={() => setPendingWindow(null)}
          onConfirm={() => {
            const id = pendingWindow;
            setPendingWindow(null);
            void run(() => deleteAvailability(token, id), "Availability removed.");
          }}
        />
      ) : null}
      {pendingArea ? (
        <ConfirmDialog
          title={`Remove ${areaOrder.find((area) => area.id === pendingArea)?.name || "this place"}?`}
          body="This place will come off your preferred areas."
          busy={busy}
          onClose={() => setPendingArea(null)}
          onConfirm={() => {
            const id = pendingArea;
            setPendingArea(null);
            void run(() => deletePlayingArea(token, id), "Area removed.");
          }}
        />
      ) : null}
    </div>
    </>
  );
}

export function AccountSecurity({ token, user }: { token: string; user: User }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const googleOnly = isGoogleOnlyUser(user);

  async function onPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const confirm = String(form.get("confirm") || "");
    if (password !== confirm) {
      setMessage("Passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await setPasswordForGoogleUser(password);
      setMessage("Password added. You can also sign in with email.");
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    setBusy(true);
    setMessage("");
    try {
      await deleteMyAccount(token);
      await logout();
      router.replace("/signin");
    } catch (err) {
      setMessage(authMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="account-form">
      {googleOnly ? (
        <form className="account-form" onSubmit={onPassword}>
          <p className="notice">This Google account does not have a password yet.</p>
          <label>
            New password
            <input name="password" type="password" minLength={6} required />
          </label>
          <label>
            Confirm password
            <input name="confirm" type="password" minLength={6} required />
          </label>
          <button className="btn btn-dark" type="submit" disabled={busy}>
            Set password
          </button>
        </form>
      ) : null}
      {confirming ? (
        <ConfirmDialog
          title="Delete account?"
          body="This deletes your account immediately. Your profile, photos, sports, availability, and playing areas are removed. Chat, match history, ratings, and booking records stay."
          confirmLabel="Delete account"
          busy={busy}
          onClose={() => setConfirming(false)}
          onConfirm={() => void onDelete()}
        />
      ) : (
        <button type="button" className="text-btn danger-btn" onClick={() => setConfirming(true)}>
          Delete account
        </button>
      )}
      <Notice text={message} kind={message.includes("Password added") ? "ok" : "error"} />
    </div>
  );
}

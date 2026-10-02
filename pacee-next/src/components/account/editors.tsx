"use client";

import type { User } from "firebase/auth";
import { useEffect, useRef, useState, type FormEvent } from "react";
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
        gender: String(form.get("gender") || ""),
        city: String(form.get("city") || "").trim(),
        bio: String(form.get("bio") || "").trim(),
        skillLevel: String(form.get("skillLevel") || ""),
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
          <select name="gender" defaultValue={profile.gender || "Male"}>
            <option>Male</option>
            <option>Female</option>
            <option>Others</option>
          </select>
        </label>
      </div>
      <div className="row">
        <label>
          City
          <input name="city" defaultValue={profile.city} />
        </label>
        <label>
          Overall skill
          <select name="skillLevel" defaultValue={profile.skillLevel || "beginner"}>
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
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

export function PhotoEditor({
  token,
  onChanged,
}: {
  token: string;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      await uploadProfilePhoto(token, file);
      await onChanged();
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-actions">
      <label className="btn btn-white">
        {busy ? "Uploading…" : "Change photo"}
        <input
          type="file"
          accept="image/*"
          hidden
          disabled={busy}
          onChange={(event) => void onFile(event.target.files?.[0])}
        />
      </label>
      <button
        type="button"
        className="text-btn"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void deleteProfilePhoto(token)
            .then(() => onChanged())
            .catch((err) => setMessage(authMessage(err)))
            .finally(() => setBusy(false));
        }}
      >
        Remove photo
      </button>
      <Notice text={message} kind="error" />
    </div>
  );
}

function ThemeSelect({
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
                onClick={() => void persist(picked.filter((item) => item !== name))}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 7h16M9 7V5h6v2M8 7l1 13h6l1-13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
      <Notice text={message} kind="error" />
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

  useEffect(() => {
    void fetchConnections(token)
      .then((data) => setConnections(data.connections))
      .catch(() => setConnections([]));
  }, [token]);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await createGroup(token, {
        name: String(form.get("name") || "").trim(),
        sportName: String(form.get("sportName") || "") || undefined,
      });
      event.currentTarget.reset();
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
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await addGroupMember(token, String(form.get("groupId") || ""), String(form.get("userId") || ""));
      await onChanged();
      setMessage("Connection added to the group.");
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-form">
      <form className="account-form" onSubmit={onCreate}>
        <div className="row">
          <label>
            New group
            <input name="name" placeholder="Sunday football" required />
          </label>
          <label>
            Sport
            <select name="sportName" defaultValue={sports[0] || ""}>
              <option value="">Any</option>
              {sports.map((sport) => (
                <option key={sport}>{sport}</option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn btn-dark" type="submit" disabled={busy}>
          Create group
        </button>
      </form>
      {groups.length && connections.length ? (
        <form className="account-form" onSubmit={onAdd}>
          <div className="row">
            <label>
              Group
              <select name="groupId" required>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Connection
              <select name="userId" required>
                {connections.map((row) => (
                  <option key={row.connectionId} value={row.partner.id}>
                    {row.partner.displayName || "Player"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button className="btn btn-ghost" type="submit" disabled={busy}>
            Add connection
          </button>
        </form>
      ) : null}
      <Notice text={message} kind={message.includes("created") || message.includes("added") ? "ok" : "error"} />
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

  async function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= photos.length) return;
    const order = photos.map((photo) => photo.id);
    const [item] = order.splice(index, 1);
    order.splice(next, 0, item);
    setBusy(true);
    try {
      await reorderGallery(token, order);
      await onChanged();
    } catch (err) {
      setMessage(authMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-form">
      <label className="btn btn-dark">
        {busy ? "Working…" : "Add photos"}
        <input
          type="file"
          accept="image/*"
          multiple
          hidden
          disabled={busy}
          onChange={(event) => {
            const files = Array.from(event.target.files || []);
            if (!files.length) return;
            setBusy(true);
            setMessage("");
            void uploadGalleryPhotos(token, files)
              .then(() => onChanged())
              .catch((err) => setMessage(authMessage(err)))
              .finally(() => setBusy(false));
          }}
        />
      </label>
      {photos.map((photo, index) => (
        <div className="account-actions" key={photo.id}>
          <span className="notice">Photo {index + 1}</span>
          <button type="button" className="text-btn" disabled={busy || index === 0} onClick={() => void move(index, -1)}>
            Move up
          </button>
          <button
            type="button"
            className="text-btn"
            disabled={busy || index === photos.length - 1}
            onClick={() => void move(index, 1)}
          >
            Move down
          </button>
          <button
            type="button"
            className="text-btn danger-btn"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void deleteGalleryPhoto(token, photo.id)
                .then(() => onChanged())
                .catch((err) => setMessage(authMessage(err)))
                .finally(() => setBusy(false));
            }}
          >
            Delete
          </button>
        </div>
      ))}
      <Notice text={message} kind="error" />
    </div>
  );
}

export function ScheduleEditor({
  token,
  windows,
  areas,
  onChanged,
}: {
  token: string;
  windows: AvailabilityWindow[];
  areas: PlayingArea[];
  onChanged: () => Promise<void>;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingWindow, setEditingWindow] = useState<string | null>(null);
  const [times, setTimes] = useState({ startTime: "", endTime: "" });
  const [renaming, setRenaming] = useState<string | null>(null);
  const [areaName, setAreaName] = useState("");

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

  return (
    <div className="account-form">
      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void run(
            () =>
              addAvailability(token, {
                dayOfWeek: Number(form.get("dayOfWeek")),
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
            <select name="dayOfWeek" defaultValue="1">
              {WEEKDAYS.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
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
            onClick={() => void run(() => deleteAvailability(token, window.id), "Availability removed.")}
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
          const form = new FormData(event.currentTarget);
          void run(
            () =>
              addPlayingArea(token, {
                name: String(form.get("name") || "").trim(),
                latitude: Number(form.get("latitude")),
                longitude: Number(form.get("longitude")),
              }),
            "Playing area added.",
          );
        }}
      >
        <label>
          Playing area
          <input name="name" placeholder="Baner" required />
        </label>
        <div className="row">
          <label>
            Latitude
            <input name="latitude" type="number" step="any" required placeholder="18.559" />
          </label>
          <label>
            Longitude
            <input name="longitude" type="number" step="any" required placeholder="73.786" />
          </label>
        </div>
        <button className="btn btn-dark" type="submit" disabled={busy}>
          Add area
        </button>
      </form>
      {areas.map((area, index) => (
        <div className="account-actions" key={area.id}>
          <span className="notice">{area.name}</span>
          <button
            type="button"
            className="text-btn"
            disabled={busy || index === 0}
            onClick={() => {
              const order = areas.map((item) => item.id);
              const [item] = order.splice(index, 1);
              order.splice(index - 1, 0, item);
              void run(() => reorderPlayingAreas(token, order), "Areas reordered.");
            }}
          >
            Move up
          </button>
          <button
            type="button"
            className="text-btn"
            disabled={busy}
            onClick={() => {
              setRenaming(area.id);
              setAreaName(area.name);
            }}
          >
            Rename
          </button>
          {renaming === area.id ? (
            <>
              <input value={areaName} onChange={(event) => setAreaName(event.target.value)} />
              <button
                type="button"
                className="text-btn"
                disabled={busy || !areaName.trim()}
                onClick={() =>
                  void run(() => updatePlayingArea(token, area.id, { name: areaName.trim() }), "Area updated.").then(
                    (saved) => {
                      if (saved) setRenaming(null);
                    },
                  )
                }
              >
                Save name
              </button>
            </>
          ) : null}
          <button
            type="button"
            className="text-btn danger-btn"
            disabled={busy}
            onClick={() => void run(() => deletePlayingArea(token, area.id), "Area removed.")}
          >
            Delete
          </button>
        </div>
      ))}
      <Notice text={message} kind={message.includes("added") || message.includes("updated") || message.includes("removed") || message.includes("reordered") ? "ok" : "error"} />
    </div>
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
        <div className="account-form">
          <p className="notice">
            This deletes your account immediately. Your profile, photos, sports, availability, and playing areas are
            removed. Chat, match history, ratings, and booking records stay.
          </p>
          <div className="account-actions">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void onDelete()}>
              Delete account
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="text-btn danger-btn" onClick={() => setConfirming(true)}>
          Delete account
        </button>
      )}
      <Notice text={message} kind={message.includes("Password added") ? "ok" : "error"} />
    </div>
  );
}

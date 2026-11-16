"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthOptional } from "@/components/AuthProvider";
import { resolveNotificationHref } from "@/lib/notificationRoutes";

type Notice = { id: string; title: string; message: string; isRead: boolean; createdAt: string; deepLink?: string; category?: string; type?: string; data?: Record<string, unknown>; referenceId?: string; referenceType?: string; tap?: { screen?: string; params?: Record<string, string> }; expiresAt?: string | null };
type ResponseData = { items?: Notice[]; notifications?: Notice[]; nextCursor?: string | null; unreadCount?: number; categories?: string[] };

const categoryGlyph: Record<string, string> = { match: "M", group: "G", merge: "↗", payment: "$", safety: "!", reminder: "◷", social: "S", event: "E", venue: "V" };
const CATEGORY_FALLBACKS = ["event", "group", "match", "merge request", "payment", "play call", "reminder", "safety", "social", "venue"];
const normalizeCategory = (value: string) => value.toLowerCase().replace(/[\s_-]+/g, "");
const categoryLabel = (value: string) => value.replace(/[_-]+/g, " ").replace(/\b\w/g, (character) => character.toUpperCase());
const relativeTime = (value: string) => {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : new Date(value).toLocaleDateString();
};

export default function NotificationsPage() {
  const auth = useAuthOptional();
  const router = useRouter();
  const token = auth?.token;
  const [items, setItems] = useState<Notice[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryFilterRef = useRef<HTMLDivElement>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement>(null);
  const [knownCategories, setKnownCategories] = useState<string[]>(CATEGORY_FALLBACKS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const unreadCount = useMemo(() => items.filter((item) => !item.isRead).length, [items]);
  const visibleItems = useMemo(() => items.filter((item) =>
    (filter !== "unread" || !item.isRead) && (!category || normalizeCategory(item.category ?? "") === normalizeCategory(category)),
  ), [items, filter, category]);

  const load = useCallback(async (reset = false, pageCursor: string | null = null) => {
    if (!token) return;
    setLoading(true); setError("");
    try {
      const query = new URLSearchParams({ limit: "30", filter });
      if (category) query.set("category", category);
      if (!reset && pageCursor) query.set("cursor", pageCursor);
      const result = await api<ResponseData>(`/api/v1/notifications?${query}`, { token });
      const next = result.items ?? result.notifications ?? [];
      setKnownCategories((old) => [...new Set([...old, ...(result.categories ?? []), ...next.map((item) => item.category).filter((value): value is string => Boolean(value))])].sort((a, b) => a.localeCompare(b)));
      setItems((old) => reset ? next : [...old, ...next]);
      setCursor(result.nextCursor ?? null);
    } catch { setError("We could not load your notifications. Please try again."); }
    finally { setLoading(false); }
  }, [token, filter, category]);

  useEffect(() => { const initialLoad = window.setTimeout(() => { void load(true); }, 0); return () => window.clearTimeout(initialLoad); }, [load]);
  useEffect(() => {
    if (!categoryOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!categoryFilterRef.current?.contains(event.target as Node)) setCategoryOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [categoryOpen]);
  useEffect(() => {
    if (!token || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("pacee-notifications");
    const onChange = (event: MessageEvent<{ type?: string; id?: string } | string>) => {
      const change = typeof event.data === "string" ? { type: "refresh" } : event.data;
      if (change.type === "read-all") setItems((rows) => rows.map((item) => ({ ...item, isRead: true })));
      else if (change.type === "read" && change.id) setItems((rows) => rows.map((item) => item.id === change.id ? { ...item, isRead: true } : item));
      else if (change.type === "dismiss" && change.id) setItems((rows) => rows.filter((item) => item.id !== change.id));
      else void load(true);
    };
    channel.addEventListener("message", onChange);
    return () => { channel.removeEventListener("message", onChange); channel.close(); };
  }, [token, load]);

  function syncOtherViews(change: { type: string; id?: string }) {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("pacee-notifications");
    channel.postMessage(change);
    channel.close();
  }
  async function markRead(id: string): Promise<boolean> {
    if (!token) return false;
    if (items.find((item) => item.id === id)?.isRead) return true;
    const old = items; setItems((rows) => rows.map((item) => item.id === id ? { ...item, isRead: true } : item));
    try { await api(`/api/v1/notifications/${id}/read`, { method: "PATCH", token }); syncOtherViews({ type: "read", id }); return true; }
    catch { setItems(old); setActionError("Could not mark this notification as read. Please try again."); return false; }
  }
  function openNotification(item: Notice) {
    const href = resolveNotificationHref(item);
    if (!href) { setActionError("This item is no longer available"); return; }
    if (!item.isRead) void markRead(item.id);
    router.push(href);
  }
  async function markAll() {
    if (!token || markingAll || unreadCount === 0) return;
    const old = items; setMarkingAll(true); setActionError("");
    setItems((rows) => rows.map((item) => ({ ...item, isRead: true })));
    try { await api("/api/v1/notifications/read-all", { method: "POST", token }); syncOtherViews({ type: "read-all" }); }
    catch { setItems(old); setActionError("Could not mark all notifications as read. Please try again."); }
    finally { setMarkingAll(false); }
  }
  async function dismiss(id: string) {
    if (!token) return;
    const old = items; setItems((rows) => rows.filter((item) => item.id !== id));
    try { await api(`/api/v1/notifications/${id}`, { method: "DELETE", token }); syncOtherViews({ type: "dismiss", id }); }
    catch { setItems(old); setActionError("Could not dismiss this notification. Please try again."); }
  }

  const [calendarAnchor] = useState(() => new Date());
  const groups = useMemo(() => {
    const result = new Map<string, Notice[]>();
    const today = calendarAnchor.toDateString();
    const yesterday = new Date(calendarAnchor.getTime() - 86400000).toDateString();
    for (const item of visibleItems) {
      const date = new Date(item.createdAt).toDateString();
      const label = date === today ? "Today" : date === yesterday ? "Yesterday" : "Earlier";
      result.set(label, [...(result.get(label) ?? []), item]);
    }
    return [...result.entries()];
  }, [visibleItems, calendarAnchor]);

  if (!auth?.user) return <main className="container notification-page w-full max-w-3xl mx-auto px-3 sm:px-6"><section className="notification-auth-card"><span className="notification-empty-icon" aria-hidden="true">◷</span><h1>Notifications</h1><p>Sign in to stay updated with your matches and community.</p><Link className="notification-primary-action" href="/signin?redirect=/notifications">Sign in</Link></section></main>;

  return <main className="container notification-page w-full max-w-3xl mx-auto px-3 sm:px-6">
    <section className="notification-inbox">
      <header className="notification-page-heading flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><span className="notification-eyebrow">YOUR ACTIVITY</span><h1>Notifications</h1><p>Stay updated with your matches and community.</p></div>
        <div className="notification-heading-actions flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">{unreadCount > 0 && <span className="notification-count-pill">{unreadCount} unread</span>}<button className="notification-primary-action w-full min-h-[44px] sm:w-auto" disabled={!unreadCount || markingAll} aria-busy={markingAll} onClick={() => void markAll()}>{markingAll ? "Marking…" : "Mark all as read"}</button></div>
      </header>
      <nav className="notification-filters flex flex-col gap-2 sm:flex-row sm:items-center" aria-label="Filter notifications">
        <div className="notification-filter-tabs flex gap-2"><button className={`min-h-[44px] ${filter === "all" ? "active" : ""}`} aria-pressed={filter === "all"} onClick={() => { setFilter("all"); setCursor(null); }}>All</button><button className={`min-h-[44px] ${filter === "unread" ? "active" : ""}`} aria-pressed={filter === "unread"} onClick={() => { setFilter("unread"); setCursor(null); }}>Unread{filter === "unread" && unreadCount > 0 ? ` · ${unreadCount}` : ""}</button></div>
        <div className="notification-category-select w-full min-w-0 sm:w-auto" ref={categoryFilterRef}>
          <span id="notification-category-label">Category</span>
          <div className="notification-category-control">
            <button ref={categoryTriggerRef} className="notification-category-trigger" type="button" aria-label="Category" aria-labelledby="notification-category-label notification-category-value" aria-haspopup="listbox" aria-expanded={categoryOpen} onClick={() => setCategoryOpen((open) => !open)} onKeyDown={(event) => { if (event.key === "Escape") setCategoryOpen(false); if (event.key === "ArrowDown") { event.preventDefault(); setCategoryOpen(true); requestAnimationFrame(() => categoryFilterRef.current?.querySelector<HTMLButtonElement>("[role=option]")?.focus()); } }}>
              <span id="notification-category-value">{category ? categoryLabel(category) : "All categories"}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
            </button>
            {categoryOpen && <div className="notification-category-menu" role="listbox" aria-labelledby="notification-category-label" onKeyDown={(event) => { const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=option]")); const index = options.indexOf(document.activeElement as HTMLButtonElement); if (event.key === "Escape") { event.preventDefault(); setCategoryOpen(false); categoryTriggerRef.current?.focus(); } else if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); options[(index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length]?.focus(); } else if (event.key === "Home") { event.preventDefault(); options[0]?.focus(); } else if (event.key === "End") { event.preventDefault(); options[options.length - 1]?.focus(); } }}>
              {[{ value: "", label: "All categories" }, ...knownCategories.map((item) => ({ value: item, label: categoryLabel(item) }))].map((option) => <button className={`notification-category-option${category === option.value ? " selected" : ""}`} type="button" role="option" aria-selected={category === option.value} key={option.value || "all"} onClick={() => { setCategory(option.value); setCursor(null); setCategoryOpen(false); categoryTriggerRef.current?.focus(); }}><span>{option.label}</span>{category === option.value && <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3 3 7-7"/></svg>}</button>)}
            </div>}
          </div>
        </div>
      </nav>
      {actionError && <p role="alert" className="notification-action-error">{actionError}</p>}
      <div className="notification-feed">
        {error ? <div className="notification-state-card" role="alert"><span className="notification-state-mark">!</span><h2>Something went wrong</h2><p>{error}</p><button className="notification-secondary-action min-h-[44px]" onClick={() => void load(true)}>Retry</button></div>
          : loading && !items.length ? <div className="notification-skeletons" aria-label="Loading notifications">{[0, 1, 2].map((item) => <div className="notification-skeleton" key={item}><i/><div><b/><span/><small/></div></div>)}</div>
            : !visibleItems.length ? <div className="notification-state-card"><span className="notification-empty-icon" aria-hidden="true">◷</span><h2>{filter === "unread" ? "You’re all caught up" : "No notifications here"}</h2><p>{filter === "unread" ? "There are no unread updates right now." : category ? "No notifications match this category. Choose another category or reset the filter." : "Updates about your matches and community will appear here."}</p></div>
              : groups.map(([label, notices]) => <section className="notification-day-group" key={label}><h2>{label}</h2><div className="notification-card-list">{notices.map((item) => <article className={`notification-card flex items-start gap-3 p-3 sm:p-4${item.isRead ? " is-read" : " is-unread"}`} key={item.id}>
                <span className={`notification-type-icon type-${item.category ?? "general"}`} aria-hidden="true">{categoryGlyph[item.category ?? ""] ?? "•"}</span>
                <div className="notification-card-link min-w-0 flex-1 break-words" role="button" tabIndex={0} style={{ cursor: "pointer" }} aria-label={`${item.title}. ${item.isRead ? "Read" : "Unread"} notification`} onClick={() => openNotification(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openNotification(item); } }}><span className="notification-card-title break-words">{item.title}</span><span className="notification-card-description break-words">{item.message}</span><time className="text-xs shrink-0" title={new Date(item.createdAt).toLocaleString()}>{relativeTime(item.createdAt)}</time></div>
                {!item.isRead && <span className="notification-unread-dot shrink-0" aria-label="Unread"/>}<button className="notification-card-dismiss min-h-[44px]" aria-label="Dismiss notification" onClick={() => void dismiss(item.id)}>Dismiss</button>{item.expiresAt && Date.parse(item.expiresAt) < Date.now() && <span className="notification-expired">Expired</span>}
              </article>)}</div></section>)}
      </div>
      {loading && items.length > 0 && <p className="notification-loading-more" role="status">Loading more updates…</p>}
      {cursor && !loading && <button className="notification-load-more flex flex-wrap justify-center gap-2 min-h-[44px]" onClick={() => void load(false, cursor)}>Load more notifications</button>}
    </section>
  </main>;
}

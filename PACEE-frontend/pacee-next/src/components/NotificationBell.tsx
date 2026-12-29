"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthOptional } from "@/components/AuthProvider";
import { connectChatSocket } from "@/lib/socket";
import { resolveNotificationHref } from "@/lib/notificationRoutes";

type Notice = { id: string; title: string; message: string; isRead: boolean; createdAt: string; deepLink?: string; type?: string; category?: string; data?: Record<string, unknown>; referenceId?: string; referenceType?: string; tap?: { screen?: string; params?: Record<string, string> } };
type ListResponse = { items?: Notice[]; notifications?: Notice[]; unreadCount?: number };
export default function NotificationBell() {
  const auth = useAuthOptional(); const router = useRouter();
  const [count, setCount] = useState(0); const [items, setItems] = useState<Notice[]>([]); const [open, setOpen] = useState(false); const [markingAll, setMarkingAll] = useState(false); const [actionError, setActionError] = useState("");
  const [toast, setToast] = useState<Notice | null>(null);
  const token = auth?.token;
  const refresh = useCallback(async () => {
    if (!token) return;
    try { const [countResult, list] = await Promise.all([api<{ unreadCount: number }>("/api/v1/notifications/unread-count", { token }), api<ListResponse>("/api/v1/notifications?limit=8", { token })]); setCount(countResult.unreadCount || 0); setItems(list.items ?? list.notifications ?? []); }
    catch { setCount(0); }
  }, [token]);
  useEffect(() => { if (!token) return; const initialFetch = window.setTimeout(() => { void refresh(); }, 0);
    const poll = () => { if (document.visibilityState === "visible") void refresh(); };
    const timer = setInterval(poll, 60000); window.addEventListener("focus", poll);
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("pacee-notifications") : null;
    const onCrossTab = (event: MessageEvent<{ type?: string; id?: string }>) => {
      if (event.data?.type === "read-all") { setCount(0); setItems((rows) => rows.map((item) => ({ ...item, isRead: true }))); }
      else if (event.data?.type === "read" && event.data.id) { setItems((rows) => rows.map((item) => item.id === event.data?.id ? { ...item, isRead: true } : item)); setCount((value) => Math.max(0, value - 1)); }
      else if (event.data?.type === "dismiss" && event.data.id) { setItems((rows) => rows.filter((item) => item.id !== event.data?.id)); void refresh(); }
      else poll();
    };
    channel?.addEventListener("message", onCrossTab);
    let socket: Awaited<ReturnType<typeof connectChatSocket>> | undefined;
    const onNotification = (notice: Notice & { type?: string; priority?: string }) => { poll(); const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(new Date())); if ((notice.priority === "high" || ["match_locked", "match_reminder_2h", "bench_invited", "group_merge_offer", "panic_acknowledged", "refund_failed"].includes(notice.type ?? "")) && !(hour >= 22 || hour < 7)) { setToast(notice); window.setTimeout(() => setToast(null), 5000); } };
    void connectChatSocket().then((connected) => { socket = connected; socket.on("notification:new", onNotification); socket.on("connect", poll); }).catch(() => {});
    return () => { window.clearTimeout(initialFetch); if (timer) clearInterval(timer); window.removeEventListener("focus", poll); channel?.removeEventListener("message", onCrossTab); channel?.close(); socket?.off("notification:new", onNotification); socket?.off("connect", poll); };
  }, [token, refresh]);
  async function markAll() { if (!token || markingAll || count === 0) return; const oldCount = count; const oldItems = items; setMarkingAll(true); setActionError(""); setCount(0); setItems((rows) => rows.map((n) => ({ ...n, isRead: true }))); try { await api("/api/v1/notifications/read-all", { method: "POST", token }); const channel = new BroadcastChannel("pacee-notifications"); channel.postMessage({ type: "read-all" }); channel.close(); } catch { setCount(oldCount); setItems(oldItems); setActionError("Could not mark all notifications as read. Please try again."); } finally { setMarkingAll(false); } }
  async function markOne(id: string) { if (!token || items.find((item) => item.id === id)?.isRead) return; setItems((rows) => rows.map((n) => n.id === id ? { ...n, isRead: true } : n)); setCount((n) => Math.max(0, n - 1)); try { await api(`/api/v1/notifications/${id}/read`, { method: "PATCH", token }); const channel = new BroadcastChannel("pacee-notifications"); channel.postMessage({ type: "read", id }); channel.close(); } catch { void refresh(); } }
  if (!auth?.user || !token) return null;
  const badge = count > 99 ? "99+" : String(count);
  return <div className="notification-bell-wrap"><span className="sr-only" aria-live="polite">{count ? `${count} unread notifications` : "No unread notifications"}</span>{toast && <Link className="notification-toast" href={resolveNotificationHref(toast) || "/notifications"} onClick={() => setToast(null)}>{toast.title}</Link>}<button className="notification-bell min-h-[44px] min-w-[44px]" type="button" aria-label={count ? `Notifications, ${badge} unread` : "Notifications"} aria-expanded={open} onClick={() => { if (window.matchMedia("(max-width: 700px)").matches) router.push("/notifications"); else setOpen((v) => !v); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>{count > 0 && <span className="notification-badge">{badge}</span>}</button>
    {open && <section className="notification-popover w-[calc(100vw-1.5rem)] max-w-sm max-sm:fixed max-sm:top-16 max-sm:left-3 max-sm:right-3 max-sm:mx-auto sm:absolute sm:top-auto sm:left-auto sm:right-0 sm:mx-0 sm:w-auto" aria-label="Recent notifications" onKeyDown={(e) => { if (e.key === "Escape") { setOpen(false); return; } if (e.key === "Tab") { const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a,button:not(:disabled)')); if (!nodes.length) return; const first = nodes[0], last = nodes[nodes.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } }}><header className="notification-popover-header"><div><strong>Notifications</strong>{count > 0 && <span className="notification-unread-count">{count} unread</span>}</div><button className="notification-mark-all min-h-[44px]" type="button" disabled={markingAll || count === 0} aria-busy={markingAll} onClick={() => void markAll()}>{markingAll ? "Marking…" : "Mark all as read"}</button></header>{actionError && <p role="alert">{actionError}</p>}<div className="notification-popover-list" role="list">{items.length ? items.map((notice) => <article role="listitem" key={notice.id} className={notice.isRead ? "notice-row" : "notice-row unread"}><span className="notice-marker" aria-hidden="true"/><Link href={resolveNotificationHref(notice) || "/notifications"} onClick={() => { void markOne(notice.id); setOpen(false); }}><b>{notice.title}</b><span>{notice.message}</span><time title={new Date(notice.createdAt).toLocaleString()}>{new Date(notice.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></Link><button className="notice-dismiss min-h-[44px]" aria-label="Dismiss notification" onClick={async () => { await api(`/api/v1/notifications/${notice.id}`, { method: "DELETE", token }); setItems((rows) => rows.filter((n) => n.id !== notice.id)); void refresh(); }}>Dismiss</button></article>) : <p className="notification-empty">You are all caught up.</p>}</div><footer className="notification-popover-footer"><Link href="/notifications" onClick={() => setOpen(false)}>View all notifications</Link></footer></section>}</div>;
}

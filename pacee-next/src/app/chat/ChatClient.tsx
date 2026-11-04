
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { api } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";
import {
  connectChatSocket,
  disconnectChatSocket,
  getChatSocket,
} from "@/lib/socket";

import "./Chat.css";

type ChatFilter = "all" | "matches" | "groups" | "direct";

type RawObject = Record<string, unknown>;

type Conversation = {
  id: string;
  type: string;
  name: string;
  avatarColor?: string;
  matchId?: string | null;
  groupId?: string | null;
  lastMessage?: Message | null;
  lastMessageAt?: string | null;
  memberCount?: number;
  unreadCount: number;
  otherUser?: RawObject | null;
  participants?: RawObject[];
};

type Message = {
  id: string;
  conversationId?: string;
  content: string;
  createdAt: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string | null;
  raw?: RawObject;
};

type ApiEnvelope<T> = T[] | {
  conversations?: T[];
  messages?: T[];
  data?: T[] | { conversations?: T[]; messages?: T[] };
  results?: T[];
};

const asObject = (value: unknown): RawObject =>
  value && typeof value === "object" ? (value as RawObject) : {};

const asString = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : fallback;

const asNumber = (value: unknown, fallback = 0) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

function extractArray<T>(payload: ApiEnvelope<T> | unknown, key: "conversations" | "messages"): T[] {
  if (Array.isArray(payload)) return payload as T[];

  const root = asObject(payload);
  if (Array.isArray(root[key])) return root[key] as T[];
  if (Array.isArray(root.data)) return root.data as T[];
  if (Array.isArray(root.results)) return root.results as T[];

  const nested = asObject(root.data);
  if (Array.isArray(nested[key])) return nested[key] as T[];

  return [];
}

function normalizeMessage(value: unknown, fallbackConversationId = ""): Message {
  const item = asObject(value);
  const sender = asObject(item.sender ?? item.user ?? item.author);

  const senderId = asString(
    item.senderId ?? item.sender_id ?? sender.id ?? sender.userId,
  );

  return {
    id: asString(item.id ?? item.messageId ?? item.message_id),
    conversationId: asString(
      item.conversationId ?? item.conversation_id,
      fallbackConversationId,
    ),
    content: asString(item.content ?? item.text),
    createdAt: asString(
      item.createdAt ?? item.created_at ?? item.sentAt ?? item.sent_at,
      "",
    ),
    senderId,
    senderName: asString(
      item.senderName ??
        item.sender_name ??
        sender.displayName ??
        sender.display_name ??
        sender.name,
      "PACEE member",
    ),
    senderPhoto: asString(
      item.senderPhoto ??
        item.sender_photo ??
        sender.photoURL ??
        sender.avatarUrl,
    ) || null,
    raw: item,
  };
}

function normalizeConversation(value: unknown): Conversation | null {
  const item = asObject(value);
  const id = asString(item.id ?? item.conversationId ?? item.conversation_id);

  if (!id) return null;

  const lastMessageValue =
    item.lastMessage ??
    item.last_message ??
    item.latestMessage ??
    item.latest_message;

  const otherUser = asObject(item.otherUser ?? item.other_user);

  return {
    id,
    type: asString(item.type, "direct").toLowerCase(),
    name: asString(
      item.name ??
        item.title ??
        otherUser.displayName ??
        otherUser.display_name ??
        otherUser.name,
      "Conversation",
    ),
    avatarColor: asString(item.avatarColor ?? item.avatar_color) || undefined,
    matchId: asString(item.matchId ?? item.match_id) || null,
    groupId: asString(item.groupId ?? item.group_id) || null,

    lastMessage: lastMessageValue
      ? normalizeMessage(lastMessageValue, id)
      : null,

    lastMessageAt:
      asString(item.lastMessageAt ?? item.last_message_at) ||
      (lastMessageValue
        ? normalizeMessage(lastMessageValue, id).createdAt
        : asString(item.updatedAt ?? item.updated_at) || null),

    memberCount: asNumber(item.memberCount ?? item.member_count, 0),
    unreadCount: asNumber(item.unreadCount ?? item.unread_count, 0),
    otherUser: Object.keys(otherUser).length ? otherUser : null,
    participants: Array.isArray(item.participants)
      ? (item.participants as RawObject[])
      : [],
  };
}

function getConversationCategory(conversation: Conversation): ChatFilter {
  if (conversation.matchId || conversation.type.includes("match")) return "matches";
  if (conversation.type.includes("group") || conversation.groupId) return "groups";
  return "direct";
}

function formatTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  return date.toLocaleDateString([], { day: "numeric", month: "short" });
}

function formatMessageTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "P";
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

const getConversationTimestamp = (conversation: Conversation) => {
  const timestamp =
    conversation.lastMessageAt ||
    conversation.lastMessage?.createdAt;

  if (!timestamp) return 0;

  const parsed = new Date(timestamp).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const sortConversations = (items: Conversation[]) =>
  [...items].sort(
    (a, b) => getConversationTimestamp(b) - getConversationTimestamp(a)
  );
export default function ChatClient() {
  const { profile } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedConversationId = searchParams.get("conversation");

  const [detailsOpen, setDetailsOpen] = useState(false);
const [conversationDetails, setConversationDetails] = useState<RawObject | null>(null);
const [loadingDetails, setLoadingDetails] = useState(false);
const [detailsError, setDetailsError] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(requestedConversationId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [filter, setFilter] = useState<ChatFilter>("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const currentUserId = profile?.id || "";
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  const currentUserIdRef = useRef(currentUserId);
  const messagesRequestIdRef = useRef(0);
  const conversationsRequestIdRef = useRef(0);
  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);
  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedId) ?? null,
    [conversations, selectedId],
  );

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const category = getConversationCategory(conversation);
      const matchesFilter = filter === "all" || category === filter;
      const matchesSearch =
        !query ||
        conversation.name.toLowerCase().includes(query) ||
        conversation.lastMessage?.content.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [conversations, filter, search]);

  const unreadTotal = useMemo(
    () => conversations.reduce((total, item) => total + item.unreadCount, 0),
    [conversations],
  );

  const loadConversations = useCallback(async () => {
    const requestId = ++conversationsRequestIdRef.current;
    setLoadingConversations(true);
    setError("");

    try {
      const token = await getAuthToken();
      if (!token) {
        if (requestId !== conversationsRequestIdRef.current) return;
        router.push("/signin");
        return;
      }

      const response = await api<ApiEnvelope<unknown>>(
        "/api/v1/chat/conversations",
        { token },
      );

      if (requestId !== conversationsRequestIdRef.current) return;

      const items = sortConversations(
  extractArray(response, "conversations")
    .map(normalizeConversation)
    .filter((item): item is Conversation => Boolean(item))
);

setConversations(items);

      setSelectedId((current) => {
        if (requestedConversationId && items.some((item) => item.id === requestedConversationId)) {
          return requestedConversationId;
        }
        if (current && items.some((item) => item.id === current)) return current;
        return items[0]?.id ?? null;
      });
    } catch (loadError) {
      if (requestId === conversationsRequestIdRef.current) {
        setError(getErrorMessage(loadError));
      }
    } finally {
      if (requestId === conversationsRequestIdRef.current) {
        setLoadingConversations(false);
      }
    }
  }, [requestedConversationId, router]);

  const loadMessages = useCallback(async (conversationId: string) => {
    const requestId = ++messagesRequestIdRef.current;
    setLoadingMessages(true);
    setMessageError("");

    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Please sign in again.");

      const response = await api<ApiEnvelope<unknown>>(
        `/api/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages?limit=50`,
        { token },
      );

      if (requestId !== messagesRequestIdRef.current) return false;

      const items = extractArray(response, "messages")
        .map((item) => normalizeMessage(item, conversationId))
        .filter((item) => item.content);

      setMessages(items.reverse());
      return true;
    } catch (loadError) {
      if (requestId === messagesRequestIdRef.current) {
        setMessages([]);
        setMessageError(getErrorMessage(loadError));
      }
      return false;
    } finally {
      if (requestId === messagesRequestIdRef.current) {
        setLoadingMessages(false);
      }
    }
  }, []);

  const markConversationRead = useCallback(async (conversationId: string) => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      await api(
        `/api/v1/chat/conversations/${encodeURIComponent(conversationId)}/read`,
        { method: "PATCH", token },
      );

      setConversations((current) =>
        current.map((item) =>
          item.id === conversationId ? { ...item, unreadCount: 0 } : item,
        ),
      );
    } catch {
      // Keep the chat usable if marking a conversation read fails.
    }
  }, []);

const openConversationDetails = async () => {
  if (!selectedConversation) return;

  setDetailsOpen(true);
  setConversationDetails(null);
  setDetailsError("");
  setLoadingDetails(true);

  try {
    const token = await getAuthToken();
    if (!token) throw new Error("Please sign in again.");

    const response = await api<unknown>(
      `/api/v1/chat/conversations/${encodeURIComponent(selectedConversation.id)}/details`,
      { token },
    );

    const root = asObject(response);
    const details = asObject(root.conversation ?? root.data ?? response);

    setConversationDetails(details);
  } catch (error) {
    setDetailsError(getErrorMessage(error));
  } finally {
    setLoadingDetails(false);
  }
};

  const selectConversation = useCallback((conversationId: string) => {
    selectedIdRef.current = conversationId;
    setSelectedId(conversationId);
    setMessages([]);
    setLoadingMessages(true);
    setMobileChatOpen(true);
    setTypingUser("");
    setMessageError("");
  }, []);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void loadConversations();
    });

    return () => {
      cancelled = true;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      disconnectChatSocket();
    };
  }, [loadConversations]);

  useEffect(() => {
    let cancelled = false;
    if (!selectedId) {
      messagesRequestIdRef.current += 1;
      queueMicrotask(() => {
        if (!cancelled) setMessages([]);
      });
      return () => {
        cancelled = true;
      };
    }

    queueMicrotask(() => {
      if (cancelled) return;
      void (async () => {
        const loaded = await loadMessages(selectedId);
        if (loaded && !cancelled && selectedIdRef.current === selectedId) {
          await markConversationRead(selectedId);
        }
      })();
    });
    return () => {
      cancelled = true;
    };
  }, [selectedId, loadMessages, markConversationRead]);

  useEffect(() => {
    let mounted = true;
    let activeSocket: ReturnType<typeof getChatSocket> = null;

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    const onNewMessage = (payload: unknown) => {
      const incoming = normalizeMessage(payload);
      if (!incoming.id || !incoming.content) return;

      const conversationId = incoming.conversationId || asString(asObject(payload).conversation_id);
      if (!conversationId) return;
      incoming.conversationId = conversationId;

      setConversations((current) =>
  sortConversations(
    current.map((item) => {
      if (item.id !== conversationId) return item;

      if (item.lastMessage?.id === incoming.id) return item;
      const currentTimestamp = getConversationTimestamp(item);
      const incomingTimestamp = new Date(incoming.createdAt).getTime();
      if (
        currentTimestamp > 0 &&
        (!Number.isFinite(incomingTimestamp) || incomingTimestamp < currentTimestamp)
      ) return item;

      return {
        ...item,
        lastMessage: incoming,
        lastMessageAt: incoming.createdAt,
        unreadCount:
          selectedIdRef.current === conversationId
            ? 0
            : item.unreadCount +
              (incoming.senderId === currentUserIdRef.current ? 0 : 1),
      };
    })
  )
);

      if (selectedIdRef.current === conversationId) {
        setMessages((current) => current.some((item) => item.id === incoming.id)
          ? current
          : [...current, incoming]);
        void markConversationRead(conversationId);
      }
    };
    const onUserTyping = (payload: unknown) => {
      const item = asObject(payload);
      if (asString(item.conversationId) !== selectedIdRef.current) return;
      if (asString(item.userId) === currentUserIdRef.current) return;
      setTypingUser("Someone is typing");
    };
    const onUserStoppedTyping = (payload: unknown) => {
      const item = asObject(payload);
      if (asString(item.conversationId) === selectedIdRef.current) setTypingUser("");
    };

    const setupSocket = async () => {
      try {
        const token = await getAuthToken();
        if (!token || !mounted) return;

        const socket = await connectChatSocket();
        if (!mounted) return;

        activeSocket = socket;
        setSocketConnected(socket.connected);
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on("new_message", onNewMessage);
        socket.on("user_typing", onUserTyping);
        socket.on("user_stopped_typing", onUserStoppedTyping);
      } catch {
        if (mounted) setSocketConnected(false);
      }
    };

    void setupSocket();

    return () => {
      mounted = false;
      activeSocket?.off("connect", onConnect);
      activeSocket?.off("disconnect", onDisconnect);
      activeSocket?.off("new_message", onNewMessage);
      activeSocket?.off("user_typing", onUserTyping);
      activeSocket?.off("user_stopped_typing", onUserStoppedTyping);
    };
  }, [markConversationRead]);

  useEffect(() => {
    if (!selectedId) return;

    const socket = getChatSocket();
    if (!socket?.connected) return;

    socket.emit("join_conversation", { conversationId: selectedId });

    return () => {
      socket.emit("leave_conversation", { conversationId: selectedId });
    };
  }, [selectedId, socketConnected]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typingUser]);

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();

    const content = draft.trim();
    const conversationId = selectedId;
    if (!content || !conversationId || sending) return;

    setSending(true);
    setMessageError("");

    try {
      const socket = getChatSocket();
      let sentMessage: Message | null = null;

      if (socket?.connected) {
        sentMessage = await new Promise<Message>((resolve, reject) => {
          socket.timeout(10000).emit(
            "send_message",
            { conversationId, content },
            (timeoutError: Error | null, response: unknown) => {
              if (timeoutError) {
                reject(new Error("Message could not be sent. Please try again."));
                return;
              }

              const result = asObject(response);
              if (result.success !== true) {
                reject(new Error(asString(result.error, "Message could not be sent.")));
                return;
              }

              const sent = normalizeMessage(result.message, conversationId);
sentMessage = sent;
              if (sent.id && selectedIdRef.current === conversationId) {
                setMessages((current) =>
                  current.some((item) => item.id === sent.id)
                    ? current
                    : [...current, sent],
                );
              }

              resolve(sent);
            },
          );
        });
      } else {
        const token = await getAuthToken();
        if (!token) throw new Error("Please sign in again.");

        const response = await api<unknown>(
          `/api/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
          {
            method: "POST",
            token,
            body: { content },
          },
        );

        const root = asObject(response);
        const sent = normalizeMessage(root.message ?? root.data ?? response, conversationId);
        sentMessage = sent;

        if (sent.content && selectedIdRef.current === conversationId) {
          setMessages((current) =>
            sent.id && current.some((item) => item.id === sent.id)
              ? current
              : [...current, sent],
          );
        }
      }

      setDraft((current) => current === content ? "" : current);
      if (!sentMessage?.id || !sentMessage.content || !sentMessage.createdAt) {
        throw new Error("Message was saved, but its persisted details were not returned.");
      }
      const preview = sentMessage;
setConversations((current) =>
  sortConversations(
    current.map((item) =>
      item.id === conversationId
        && getConversationTimestamp(item) <= new Date(preview.createdAt).getTime()
        ? {
            ...item,
            lastMessage: preview,
            lastMessageAt: preview.createdAt,
          }
        : item
    )
  )
);
    } catch (sendError) {
      setMessageError(getErrorMessage(sendError));
    } finally {
      setSending(false);
    }
  };

  const handleDraftChange = (value: string) => {
    setDraft(value);

    const socket = getChatSocket();
    if (!socket?.connected || !selectedId) return;

    socket.emit("typing_start", { conversationId: selectedId });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing_stop", { conversationId: selectedId });
    }, 1200);
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const selectedCategory = selectedConversation
    ? getConversationCategory(selectedConversation)
    : null;

const filterOptions: { value: ChatFilter; label: string }[] = [
  { value: "all", label: "All chats" },
  { value: "matches", label: "Matches" },
  { value: "groups", label: "Groups" },
  { value: "direct", label: "Direct" },
];

  return (
    <main className={`pacee-chat-page ${mobileChatOpen ? "chat-mobile-open" : ""}`}>
      <div className="chat-shell">
        <section className="chat-workspace">
          <aside className="chat-sidebar">
            <div className="chat-sidebar-heading">
              <div>
                <h2>Messages</h2>
                  <span>{conversations.length} conversations</span>
              </div>
              <div className="chat-sidebar-actions">
                <button
                  type="button"
                  className="chat-refresh-button"
                  onClick={() => void loadConversations()}
                  disabled={loadingConversations}
                  aria-label="Refresh conversations"
                  title="Refresh conversations"
                >
                  ↻
                </button>
                <span className={`chat-connection-dot ${socketConnected ? "is-online" : ""}`} title={socketConnected ? "Connected" : "Offline"} />
              </div>
            </div>

            <label className="chat-search">
              <span aria-hidden="true">⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                  ×
                </button>
              )}
            </label>

            <div className="chat-filters" role="tablist" aria-label="Conversation filters">
              {filterOptions.map((option) => (
                <button
  type="button"
  role="tab"
  aria-selected={filter === option.value}
  className={filter === option.value ? "active" : ""}
  key={option.value}
  onClick={() => setFilter(option.value)}
>
  <span>{option.label}</span>

  {option.value === "all" && unreadTotal > 0 && (
    <span className="chat-filter-unread">
      <i />
      {unreadTotal > 99 ? "99+" : unreadTotal}
    </span>
  )}
</button>
              ))}
            </div>

            <div className="chat-conversation-list">
              {loadingConversations ? (
                <div className="chat-list-state">
                  <span className="chat-spinner" />
                  <p>Loading your conversations…</p>
                </div>
              ) : error ? (
                <div className="chat-list-state chat-error-state">
                  <p>{error}</p>
                  <button type="button" onClick={() => void loadConversations()}>
                    Try again
                  </button>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="chat-list-state">
                  <div className="chat-empty-icon">✳</div>
                  <h3>{search ? "No matches found" : "No conversations yet"}</h3>
                  <p>
                    {search
                      ? "Try another name or message."
                      : "When you connect through a match or group, your conversations will appear here."}
                  </p>
                  {!search && (
                    <button type="button" onClick={() => router.push("/play")}>
                      Explore matches
                    </button>
                  )}
                </div>
              ) : (
                filteredConversations.map((conversation) => {
                  const category = getConversationCategory(conversation);
                  const active = selectedId === conversation.id;

                  return (
                    <button
                      type="button"
                      className={`chat-conversation-item ${active ? "selected" : ""}`}
                      key={conversation.id}
                      onClick={() => selectConversation(conversation.id)}
                    >
                      <span
                        className="chat-avatar"
                        style={conversation.avatarColor ? { background: conversation.avatarColor } : undefined}
                      >
                        {getInitials(conversation.name)}
                      </span>

                      <span className="chat-conversation-copy">
                        <span className="chat-conversation-topline">
                          <strong>{conversation.name}</strong>
                          <time>{formatTime(conversation.lastMessageAt)}</time>
                        </span>
                        <span className="chat-conversation-preview">
                          {conversation.lastMessage?.content || "Start a conversation"}
                        </span>
                        <span className="chat-conversation-bottomline">
                          <span className={`chat-category-tag ${category}`}>
                            {category === "matches" ? "MATCH" : category === "groups" ? "GROUP" : "DIRECT"}
                          </span>
                          {conversation.memberCount ? (
                            <span className="chat-member-count">{conversation.memberCount} members</span>
                          ) : null}
                        </span>
                      </span>

                      {conversation.unreadCount > 0 && (
                        <span className="chat-unread-badge">
                          {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <section className="chat-main-panel">
            {!selectedConversation ? (
              <div className="chat-welcome-state">
                <div className="chat-welcome-mark">P</div>
                <p className="chat-eyebrow">GOOD GAMES START HERE</p>
                <h2>Make the next move.</h2>
                <p>
                  Pick a conversation to catch up with your people and plan what’s next.
                </p>
              </div>
            ) : (
              <>
                <header className="chat-thread-header">
                  <button
                    type="button"
                    className="chat-back-button"
                    onClick={() => setMobileChatOpen(false)}
                    aria-label="Back to conversations"
                  >
                    ←
                  </button>
                  <span className="chat-avatar chat-thread-avatar">
                    {getInitials(selectedConversation.name)}
                  </span>
                  <button
  type="button"
  className="chat-thread-title chat-thread-title-button"
  onClick={() => void openConversationDetails()}
  aria-label={`View details for ${selectedConversation.name}`}
>
  <h2>{selectedConversation.name}</h2>
  <p>
                      {selectedCategory === "matches"
                        ? "Match conversation"
                        : selectedCategory === "groups"
                          ? "Group conversation"
                          : "Direct conversation"}
                      {selectedConversation.memberCount
                        ? ` · ${selectedConversation.memberCount} members`
                        : ""}
                    </p>
                  </button>
                  <span className={`chat-live-status ${socketConnected ? "connected" : ""}`}>
                    <i />
                    {socketConnected ? "Live" : "Offline · retrying"}
                  </span>
                </header>
{detailsOpen && (
  <div
    className="chat-details-backdrop"
    onClick={() => setDetailsOpen(false)}
  >
    <aside
      className="chat-details-panel"
      onClick={(event) => event.stopPropagation()}
      aria-label="Conversation details"
    >
      <div className="chat-details-heading">
        <div>
          <span className="chat-eyebrow">CONVERSATION INFO</span>
          <h2>Details</h2>
        </div>

        <button
          type="button"
          onClick={() => setDetailsOpen(false)}
          aria-label="Close details"
        >
          ×
        </button>
      </div>

      {loadingDetails ? (
        <div className="chat-details-state">
          <span className="chat-spinner" />
          <p>Loading details…</p>
        </div>
      ) : detailsError ? (
        <div className="chat-details-state chat-error-state">
          <p>{detailsError}</p>
          <button type="button" onClick={() => void openConversationDetails()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="chat-details-identity">
            <span className="chat-avatar chat-details-avatar">
              {getInitials(selectedConversation.name)}
            </span>
            <h3>{selectedConversation.name}</h3>
            <p>
              {selectedCategory === "matches"
                ? "Match conversation"
                : selectedCategory === "groups"
                  ? "Group conversation"
                  : "Direct conversation"}
            </p>
            <span>{selectedConversation.memberCount ?? 0} members</span>
          </div>

          {selectedConversation.matchId && (
            <button
              type="button"
              className="chat-details-match-link"
              onClick={() => {
                setDetailsOpen(false);
                router.push(
                  `/play/${encodeURIComponent(selectedConversation.matchId!)}`,
                );
              }}
            >
              <span>✳</span>
              <span>
                <strong>View match</strong>
                <small>See match information and updates</small>
              </span>
              <span>→</span>
            </button>
          )}

          <div className="chat-details-section">
            <h4>Members</h4>

            {(() => {
              const rawParticipants = conversationDetails?.participants;
              const participants = Array.isArray(rawParticipants)
                ? rawParticipants
                : selectedConversation.participants ?? [];

              if (participants.length === 0) {
                return (
                  <p className="chat-details-muted">
                    Member information is not available.
                  </p>
                );
              }

              return participants.map((participant, index) => {
                const person = asObject(participant);
                const name = asString(
                  person.displayName ??
                    person.display_name ??
                    person.name ??
                    person.fullName ??
                    person.full_name,
                  "PACEE member",
                );
                const photo = asString(
                  person.photoURL ??
                    person.photo_url ??
                    person.avatarUrl ??
                    person.avatar_url,
                );

                return (
                  <div
                    className="chat-details-member"
                    key={asString(person.id ?? person.userId ?? person.user_id, `${name}-${index}`)}
                  >
                    <span className="chat-details-member-avatar">
                      {photo ? (
                        <img src={photo} alt="" />
                      ) : (
                        getInitials(name)
                      )}
                    </span>
                    <span>
                      <strong>{name}</strong>
                      <small>
                        {asString(person.role, "Member")}
                      </small>
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        </>
      )}
    </aside>
  </div>
)}
                {selectedConversation.matchId && (
                  <div className="chat-context-strip">
                    <span className="chat-context-icon">✳</span>
                    <div>
                      <strong>Match conversation</strong>
                      <span>Keep your match plans and updates together.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => router.push(`/play/${encodeURIComponent(selectedConversation.matchId!)}`)}
                    >
                      View match
                    </button>
                  </div>
                )}

                <div className="chat-message-area">
                  {loadingMessages ? (
                    <div className="chat-list-state">
                      <span className="chat-spinner" />
                      <p>Loading messages…</p>
                    </div>
                  ) : messageError ? (
                    <div className="chat-list-state chat-error-state">
                      <p>{messageError}</p>
                      <button type="button" onClick={() => void loadMessages(selectedConversation.id)}>
                        Retry
                      </button>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="chat-first-message">
                      <span>✳</span>
                      <h3>This is where it starts.</h3>
                      <p>Say hello and get the conversation moving.</p>
                    </div>
                  ) : (
                    <div className="chat-message-list">
                      <div className="chat-day-divider">
                        <span>MESSAGES</span>
                      </div>

                      {messages.map((message, index) => {
                        const mine = Boolean(currentUserId) && message.senderId === currentUserId;
                        const previous = messages[index - 1];
                        const showSender = !mine && previous?.senderId !== message.senderId;

                        return (
                          <article
                            className={`chat-message-row ${mine ? "mine" : "theirs"}`}
                            key={message.id || `${message.createdAt}-${index}`}
                          >
                            {!mine && (
                              <span className="chat-message-avatar">
                                {showSender ? getInitials(message.senderName) : ""}
                              </span>
                            )}
                            <div className="chat-message-content">
                              {showSender && <span className="chat-sender-name">{message.senderName}</span>}
                              <div className="chat-message-bubble">{message.content}</div>
                              <time>{formatMessageTime(message.createdAt)}</time>
                            </div>
                          </article>
                        );
                      })}
                      {typingUser && <p className="chat-typing-indicator">{typingUser}…</p>}
                      <div ref={bottomRef} />
                    </div>
                  )}
                </div>

                <form className="chat-composer" onSubmit={sendMessage}>
                  {messageError && !loadingMessages && (
                    <p className="chat-composer-error">{messageError}</p>
                  )}
                  <div className="chat-composer-box">
                    <textarea
                      value={draft}
                      onChange={(event) => handleDraftChange(event.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder="Write a message…"
                      rows={1}
                      aria-label="Write a message"
                      maxLength={4000}
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim() || sending || loadingMessages}
                      aria-label="Send message"
                    >
                      {sending ? <span className="chat-send-spinner" /> : "Send"}
                      {!sending && <span aria-hidden="true">↗</span>}
                    </button>
                  </div>
                  <span className="chat-composer-hint">Enter to send · Shift + Enter for a new line</span>
                </form>
              </>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}

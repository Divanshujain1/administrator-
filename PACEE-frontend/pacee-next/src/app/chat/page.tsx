
import type { Metadata } from "next";
import { Suspense } from "react";
import ChatClient from "./ChatClient";

export const metadata: Metadata = {
  title: "Chat — PACEE",
  description: "Stay connected with your sports community on PACEE.",
};

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <main className="pacee-chat-page">
          <div className="chat-shell">
            <div className="chat-list-state">
              <span className="chat-spinner" />
              <p>Loading your chats...</p>
            </div>
          </div>
        </main>
      }
    >
      <ChatClient />
    </Suspense>
  );
}

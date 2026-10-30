
import type { Metadata } from "next";
import ChatClient from "./ChatClient";

export const metadata: Metadata = {
  title: "Chat — PACEE",
  description: "Stay connected with your sports community on PACEE.",
};

export default function ChatPage() {
  return <ChatClient />;
}


"use client";

import { io, type Socket } from "socket.io-client";
import { API_BASE } from "@/lib/api";
import { getAuthToken } from "@/lib/auth";

let chatSocket: Socket | null = null;
let connecting: Promise<Socket> | null = null;

function getSocketUrl() {
  return new URL(API_BASE).origin;
}

export async function connectChatSocket(): Promise<Socket> {
  if (chatSocket?.connected) {
    return chatSocket;
  }

  if (connecting) {
    return connecting;
  }

  connecting = (async () => {
    const token = await getAuthToken();

    if (!token) {
      throw new Error("Please sign in to use chat.");
    }

    if (!chatSocket) {
      chatSocket = io(getSocketUrl(), {
        autoConnect: false,
        transports: ["websocket", "polling"],
        auth: { token },
      });
    } else {
      chatSocket.auth = { token };
    }

    if (!chatSocket.connected) {
      await new Promise<void>((resolve, reject) => {
        const socket = chatSocket!;

        const onConnect = () => {
          cleanup();
          resolve();
        };

        const onError = (error: Error) => {
          cleanup();
          reject(error);
        };

        const cleanup = () => {
          socket.off("connect", onConnect);
          socket.off("connect_error", onError);
        };

        socket.once("connect", onConnect);
        socket.once("connect_error", onError);
        socket.connect();
      });
    }

    return chatSocket!;
  })();

  try {
    return await connecting;
  } finally {
    connecting = null;
  }
}

export function getChatSocket(): Socket | null {
  return chatSocket;
}

export function disconnectChatSocket() {
  if (chatSocket) {
    chatSocket.disconnect();
    chatSocket = null;
  }

  connecting = null;
}

import { api } from "@/api/client";
import { getAuthTokenFromCookie } from "@/lib/auth";
import { createStreamThrottler } from "@/lib/stream-throttle";
import type {
  ChatSessionDetail,
  ChatSessionSummary,
  GetChatSessionOptions,
  StreamMessageResult,
} from "@/types/chat";

const PAGE_SIZE = 30;

export const CHAT_MESSAGE_PAGE_SIZE = PAGE_SIZE;

export const listChatSessions = async () => {
  const response = await api.post<ChatSessionSummary[]>("/chats");
  return response.data;
};

export const getChatSession = async (
  chatId: string,
  options: GetChatSessionOptions = {},
) => {
  const response = await api.get<ChatSessionDetail>(`/chats/${chatId}`, {
    params: {
      limit: options.limit ?? PAGE_SIZE,
      ...(options.before ? { before: options.before } : {}),
    },
  });

  return response.data;
};

async function readMessageStream(
  response: Response,
  onChunk: (text: string) => void,
  sessionId: string | null = null,
): Promise<StreamMessageResult> {
  if (!response.body) {
    throw new Error("Failed to stream response");
  }

  const resolvedSessionId =
    sessionId ?? response.headers.get("X-Chat-Session-Id");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = "";
  const throttler = createStreamThrottler(onChunk);

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    const chunk = decoder.decode(value, { stream: true });
    fullText += chunk;
    throttler.push(fullText);
  }

  const remaining = decoder.decode();

  if (remaining) {
    fullText += remaining;
    throttler.push(fullText);
  }

  throttler.flush();

  if (fullText.startsWith("[ERROR]")) {
    const rawError = fullText.replace("[ERROR]", "").trim();

    try {
      const parsed = JSON.parse(rawError) as { error?: string };
      throw new Error(parsed.error ?? "Failed to stream response");
    } catch {
      throw new Error(rawError || "Failed to stream response");
    }
  }

  return {
    text: fullText,
    sessionId: resolvedSessionId,
  };
}

export type SendMessageStreamOptions = {
  signal?: AbortSignal;
  onSessionCreated?: (sessionId: string) => void;
};

export const sendChatMessageStream = async (
  chatId: string | null,
  message: string,
  onChunk: (text: string) => void,
  options?: SendMessageStreamOptions,
): Promise<StreamMessageResult> => {
  const token = getAuthTokenFromCookie();
  const baseURL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
  const url = chatId
    ? `${baseURL}/chats/${chatId}/messages/stream`
    : `${baseURL}/chats/messages/stream`;

  const body = chatId
    ? { message }
    : { message, chat_id: null };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal: options?.signal,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      detail: "Failed to send message",
    }));

    throw new Error(
      typeof error.detail === "string"
        ? error.detail
        : "Failed to send message",
    );
  }

  const sessionId = response.headers.get("X-Chat-Session-Id");

  if (sessionId && !chatId && options?.onSessionCreated) {
    options.onSessionCreated(sessionId);
  }

  return readMessageStream(response, onChunk, sessionId);
};

export const sendChatMessage = async (chatId: string, message: string) => {
  const response = await api.post(`/chats/${chatId}/messages`, {
    message,
  });

  return response.data;
};

import { api } from "@/api/client";
import { getAuthTokenFromCookie } from "@/lib/auth";
import type {
  ChatSessionDetail,
  ChatSessionSummary,
  GetChatSessionOptions,
  SendMessageStreamResponse,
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

export const sendChatMessageStream = async (
  chatId: string | null,
  message: string,
  signal?: AbortSignal,
): Promise<SendMessageStreamResponse> => {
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
    signal,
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

  return response.json() as Promise<SendMessageStreamResponse>;
};

export const sendChatMessage = async (chatId: string, message: string) => {
  const response = await api.post(`/chats/${chatId}/messages`, {
    message,
  });

  return response.data;
};

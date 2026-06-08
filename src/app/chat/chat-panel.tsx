"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import ChatInput from "@/components/chat/chat-input";
import ChatMessageList from "@/components/chat/chat-message-list";
import {
  CHAT_MESSAGE_PAGE_SIZE,
  getChatSession,
  sendChatMessageStream,
} from "@/services/chat-service";
import type { ChatMessage, ChatSessionSummary } from "@/types/chat";

interface ChatPanelProps {
  sessionId?: string;
  sessionTitle: string;
  initialMessages?: ChatMessage[];
  onSessionCreated: (session: ChatSessionSummary, messages: ChatMessage[]) => void;
  onSessionUpdated: (session: ChatSessionSummary) => void;
  onLoadFailed: () => void;
  onHandoffConsumed?: () => void;
}

function createLocalMessage(role: ChatMessage["role"], content: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    created_at: new Date().toISOString(),
  };
}

function normalizeRole(role: string): ChatMessage["role"] {
  return role === "assistant" ? "assistant" : "user";
}

export default function ChatPanel({
  sessionId,
  sessionTitle,
  initialMessages,
  onSessionCreated,
  onSessionUpdated,
  onLoadFailed,
  onHandoffConsumed,
}: ChatPanelProps) {
  const activeSessionId = sessionId ?? null;
  const isNewChat = !activeSessionId;

  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages ?? []);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [historyCursor, setHistoryCursor] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loadedSessionId, setLoadedSessionId] = useState<string | null>(
    initialMessages ? (sessionId ?? null) : null,
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null,
  );
  const [streamingContent, setStreamingContent] = useState("");
  const [error, setError] = useState("");

  const loadingHistoryRef = useRef(false);

  const isLoadingSession =
    Boolean(sessionId) &&
    loadedSessionId !== sessionId &&
    !initialMessages;

  const applySessionDetail = useCallback(
    (detail: Awaited<ReturnType<typeof getChatSession>>) => {
      setMessages(
        detail.messages.map((message) => ({
          ...message,
          role: normalizeRole(message.role),
        })),
      );
      setHasMoreHistory(detail.has_more);
      setHistoryCursor(detail.messages[0]?.created_at ?? null);
      setLoadedSessionId(detail.id);
    },
    [],
  );

  useEffect(() => {
    if (initialMessages) {
      onHandoffConsumed?.();
    }
  }, [initialMessages, onHandoffConsumed]);

  useEffect(() => {
    if (!sessionId || initialMessages) {
      return;
    }

    let cancelled = false;

    getChatSession(sessionId, {
      limit: CHAT_MESSAGE_PAGE_SIZE,
    })
      .then((detail) => {
        if (!cancelled) {
          applySessionDetail(detail);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Failed to load this chat session.");
          onLoadFailed();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, initialMessages, applySessionDetail, onLoadFailed]);

  const handleLoadMoreHistory = async () => {
    if (
      !activeSessionId ||
      !hasMoreHistory ||
      loadingHistoryRef.current ||
      !historyCursor
    ) {
      return;
    }

    loadingHistoryRef.current = true;
    setIsLoadingHistory(true);

    try {
      const detail = await getChatSession(activeSessionId, {
        limit: CHAT_MESSAGE_PAGE_SIZE,
        before: historyCursor,
      });

      setMessages((current) => [
        ...detail.messages.map((message) => ({
          ...message,
          role: normalizeRole(message.role),
        })),
        ...current,
      ]);
      setHasMoreHistory(detail.has_more);
      setHistoryCursor(detail.messages[0]?.created_at ?? historyCursor);
    } catch {
      setError("Failed to load older messages.");
    } finally {
      loadingHistoryRef.current = false;
      setIsLoadingHistory(false);
    }
  };

  const handleSendMessage = async () => {
    const message = draft.trim();

    if (!message || isSending) {
      return;
    }

    setError("");
    setIsSending(true);
    setDraft("");

    const optimisticUserMessage = createLocalMessage("user", message);
    const assistantMessage = createLocalMessage("assistant", "");

    setMessages((current) => [...current, optimisticUserMessage, assistantMessage]);
    setStreamingMessageId(assistantMessage.id);
    setStreamingContent("");

    try {
      const result = await sendChatMessageStream(activeSessionId, message);

      let nextMessages: ChatMessage[] = [];

      setMessages((current) => {
        nextMessages = current.map((item) =>
          item.id === assistantMessage.id
            ? { ...item, content: result.aiResponse }
            : item,
        );
        return nextMessages;
      });

      onSessionUpdated(result.session);

      if (isNewChat) {
        onSessionCreated(result.session, nextMessages);
        return;
      }

      const detail = await getChatSession(result.session.id, {
        limit: CHAT_MESSAGE_PAGE_SIZE,
      });

      applySessionDetail(detail);
    } catch {
      setMessages((current) =>
        current.filter(
          (item) =>
            item.id !== optimisticUserMessage.id &&
            item.id !== assistantMessage.id,
        ),
      );
      setDraft(message);
      setError("Failed to send your message. Please try again.");
    } finally {
      setStreamingMessageId(null);
      setStreamingContent("");
      setIsSending(false);
    }
  };

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <header className="shrink-0 border-b border-zinc-200 bg-white/80 px-6 py-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <h1 className="truncate text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          {sessionTitle}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {activeSessionId
            ? "Continue this conversation"
            : "Ask anything to start a fresh chat"}
        </p>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {isLoadingSession ? (
          <div className="flex flex-1 items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
            Loading conversation...
          </div>
        ) : (
          <ChatMessageList
            messages={messages}
            streamingMessageId={streamingMessageId}
            streamingContent={streamingContent}
            hasMoreHistory={hasMoreHistory}
            isLoadingHistory={isLoadingHistory}
            onLoadMore={handleLoadMoreHistory}
          />
        )}
      </div>

      <ChatInput
        value={draft}
        onChange={setDraft}
        onSubmit={handleSendMessage}
        disabled={isSending || isLoadingSession}
        error={error}
      />
    </main>
  );
}

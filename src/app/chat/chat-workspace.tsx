"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import ChatInput from "@/components/chat/chat-input";
import ChatMessageList from "@/components/chat/chat-message-list";
import ChatSidebar from "@/components/chat/chat-sidebar";
import { logout } from "@/services/auth-service";
import {
  CHAT_MESSAGE_PAGE_SIZE,
  getChatSession,
  listChatSessions,
  sendChatMessageStream,
} from "@/services/chat-service";
import type { ChatMessage, ChatSessionSummary } from "@/types/chat";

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

function emptyChatState() {
  return {
    messages: [] as ChatMessage[],
    hasMoreHistory: false,
    historyCursor: null as string | null,
  };
}

export default function ChatWorkspace() {
  const router = useRouter();
  const params = useParams();
  const sessionId = typeof params.id === "string" ? params.id : undefined;
  const activeSessionId = sessionId ?? null;

  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMoreHistory, setHasMoreHistory] = useState(false);
  const [historyCursor, setHistoryCursor] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isLoadingSession, setIsLoadingSession] = useState(() =>
    Boolean(sessionId),
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null,
  );
  const [streamingContent, setStreamingContent] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const loadingHistoryRef = useRef(false);
  const isCreatingSessionRef = useRef(false);
  const pendingSessionIdRef = useRef<string | null>(null);
  const [trackedSessionId, setTrackedSessionId] = useState(sessionId);

  if (sessionId !== trackedSessionId) {
    setTrackedSessionId(sessionId);

    if (!sessionId && !isSending) {
      const empty = emptyChatState();
      setMessages(empty.messages);
      setHasMoreHistory(empty.hasMoreHistory);
      setHistoryCursor(empty.historyCursor);
      setIsLoadingSession(false);
      setDraft("");
      setError("");
    } else if (sessionId && !isSending && !isCreatingSessionRef.current) {
      setIsLoadingSession(true);
    }
  }

  const refreshSessions = useCallback(async () => {
    try {
      const data = await listChatSessions();
      setSessions(data);
    } catch {
      setError("Failed to load chat sessions.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    listChatSessions()
      .then((data) => {
        if (!cancelled) {
          setSessions(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Failed to load chat sessions.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingSessions(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
    },
    [],
  );

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    if (isSending || isCreatingSessionRef.current) {
      setIsLoadingSession(false);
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
          router.replace("/chat");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, applySessionDetail, router, isSending]);

  const handleNewChat = () => {
    if (isSending) {
      return;
    }

    const empty = emptyChatState();
    setMessages(empty.messages);
    setHasMoreHistory(empty.hasMoreHistory);
    setHistoryCursor(empty.historyCursor);
    setDraft("");
    setError("");
    setIsLoadingSession(false);
    router.push("/chat");
  };

  const handleSelectSession = (id: string) => {
    if (isSending || id === activeSessionId) {
      return;
    }

    router.push(`/chat/${id}`);
  };

  const handleLoadMoreHistory = useCallback(async () => {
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
  }, [activeSessionId, hasMoreHistory, historyCursor]);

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
      const result = await sendChatMessageStream(
        activeSessionId,
        message,
        setStreamingContent,
        {
          onSessionCreated: (newSessionId) => {
            isCreatingSessionRef.current = true;
            pendingSessionIdRef.current = newSessionId;
            router.replace(`/chat/${newSessionId}`);
            void refreshSessions();
          },
        },
      );

      const resolvedSessionId =
        result.sessionId ?? pendingSessionIdRef.current ?? activeSessionId;

      if (!activeSessionId && resolvedSessionId) {
        isCreatingSessionRef.current = true;
        router.replace(`/chat/${resolvedSessionId}`);
      }

      setMessages((current) =>
        current.map((item) =>
          item.id === assistantMessage.id
            ? { ...item, content: result.text }
            : item,
        ),
      );
      setStreamingContent("");

      await refreshSessions();

      if (resolvedSessionId && activeSessionId) {
        const detail = await getChatSession(resolvedSessionId, {
          limit: CHAT_MESSAGE_PAGE_SIZE,
        });

        applySessionDetail(detail);
      }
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
      isCreatingSessionRef.current = false;
      pendingSessionIdRef.current = null;
      setStreamingMessageId(null);
      setStreamingContent("");
      setIsSending(false);
      setIsLoadingSession(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      router.push("/login");
      router.refresh();
    } catch {
      setError("Failed to sign out.");
      setIsLoggingOut(false);
    }
  };

  const activeSession = sessions.find((session) => session.id === activeSessionId);
  const headerTitle = activeSession?.title ?? "New chat";

  return (
    <div className="flex h-full overflow-hidden bg-zinc-100 font-sans dark:bg-zinc-950">
      <ChatSidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        isLoadingSessions={isLoadingSessions}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="shrink-0 border-b border-zinc-200 bg-white/80 px-6 py-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
          <h1 className="truncate text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {headerTitle}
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
    </div>
  );
}

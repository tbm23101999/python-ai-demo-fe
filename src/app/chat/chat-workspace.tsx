"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import ChatSidebar from "@/components/chat/chat-sidebar";
import { listChatSessions } from "@/services/chat-service";
import type { ChatMessage, ChatSessionSummary } from "@/types/chat";

import ChatPanel from "./chat-panel";

type SessionHandoff = {
  sessionId: string;
  messages: ChatMessage[];
};

export default function ChatWorkspace() {
  const router = useRouter();
  const params = useParams();
  const sessionId = typeof params.id === "string" ? params.id : undefined;
  const activeSessionId = sessionId ?? null;

  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [error, setError] = useState("");
  const [pendingSession, setPendingSession] =
    useState<ChatSessionSummary | null>(null);

  const [handoff, setHandoff] = useState<SessionHandoff | null>(null);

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

  const upsertSessionInList = useCallback((session: ChatSessionSummary) => {
    setSessions((current) => {
      const exists = current.some((item) => item.id === session.id);

      if (exists) {
        return current.map((item) => (item.id === session.id ? session : item));
      }

      return [session, ...current];
    });
  }, []);

  const handleSessionCreated = useCallback(
    (session: ChatSessionSummary, messages: ChatMessage[]) => {
      setHandoff({ sessionId: session.id, messages });
      setPendingSession(session);
      upsertSessionInList(session);
      router.replace(`/chat/${session.id}`);
      void refreshSessions();
    },
    [router, refreshSessions, upsertSessionInList],
  );

  const handleSessionUpdated = useCallback(
    (session: ChatSessionSummary) => {
      upsertSessionInList(session);
      void refreshSessions();
    },
    [upsertSessionInList, refreshSessions],
  );

  const handleNewChat = () => {
    setHandoff(null);
    setPendingSession(null);
    setError("");
    router.push("/chat");
  };

  const handleSelectSession = (id: string) => {
    if (id === activeSessionId) {
      return;
    }

    setHandoff(null);
    setPendingSession(null);
    router.push(`/chat/${id}`);
  };

  const handleHandoffConsumed = useCallback(() => {
    setHandoff(null);
    setPendingSession(null);
  }, []);

  const handleLoadFailed = useCallback(() => {
    router.replace("/chat");
  }, [router]);

  const initialMessages =
    handoff?.sessionId === sessionId ? handoff?.messages : undefined;

  const activeSession =
    sessions.find((session) => session.id === activeSessionId) ??
    pendingSession;
  const headerTitle = activeSession?.title ?? "New chat";
  const panelKey = sessionId ?? "new";

  return (
    <div className="flex h-full overflow-hidden bg-zinc-100 font-sans dark:bg-zinc-950">
      <ChatSidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        isLoadingSessions={isLoadingSessions}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
      />

      <ChatPanel
        key={panelKey}
        sessionId={sessionId}
        sessionTitle={headerTitle}
        initialMessages={initialMessages}
        onSessionCreated={handleSessionCreated}
        onSessionUpdated={handleSessionUpdated}
        onLoadFailed={handleLoadFailed}
        onHandoffConsumed={handleHandoffConsumed}
      />

      {error ? (
        <p className="sr-only" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

import { toCapitalize } from "@/lib/utils";
import type { ChatSessionSummary } from "@/types/chat";
import { useState } from "react";

import { logout } from "@/services/auth-service";
import { useRouter } from "next/navigation";

interface ChatSidebarProps {
  sessions: ChatSessionSummary[];
  activeSessionId: string | null;
  isLoadingSessions: boolean;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
}

function formatSessionDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export default function ChatSidebar({
  sessions,
  activeSessionId,
  isLoadingSessions,
  onNewChat,
  onSelectSession,
}: ChatSidebarProps) {
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const onLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
      router.push("/login");
      router.refresh();
    } catch {
      setIsLoggingOut(false);
    }
  };

  return (
    <aside className="flex h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden border-r border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="shrink-0 border-b border-zinc-200 p-4 dark:border-zinc-800">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
            AI
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Chat Workspace
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Your conversations
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <span className="text-base leading-none">+</span>
          New chat
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3">
        <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Recent chats
        </p>

        {isLoadingSessions ? (
          <div className="space-y-2 px-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-12 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <p className="px-2 py-3 text-sm text-zinc-500 dark:text-zinc-400">
            No conversations yet. Start a new chat to begin.
          </p>
        ) : (
          <div className="space-y-1">
            {sessions.map((session) => {
              const isActive = activeSessionId === session.id;

              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onSelectSession(session.id)}
                  className={`w-full rounded-xl px-3 py-3 text-left transition ${
                    isActive
                      ? "bg-white shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700"
                      : "hover:bg-white/70 dark:hover:bg-zinc-900/70"
                  }`}
                >
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {toCapitalize(session.title)}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {formatSessionDate(session.created_at)}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-zinc-200 p-4 dark:border-zinc-800">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="w-full rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          {isLoggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </aside>
  );
}

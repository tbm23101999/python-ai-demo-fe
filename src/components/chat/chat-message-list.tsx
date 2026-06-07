"use client";

import { memo, useCallback, useEffect, useRef } from "react";

import type { ChatMessage } from "@/types/chat";

import MarkdownContent from "./markdown-content";
import { StreamingCursor, TypingIndicator } from "./typing-indicator";

interface AssistantMessageProps {
  content: string;
  isStreaming: boolean;
}

const AssistantMessage = memo(function AssistantMessage({
  content,
  isStreaming,
}: AssistantMessageProps) {
  if (isStreaming && !content) {
    return <TypingIndicator />;
  }

  if (isStreaming) {
    return (
      <p className="whitespace-pre-wrap break-words">
        {content}
        <StreamingCursor visible />
      </p>
    );
  }

  return <MarkdownContent content={content} />;
});

interface MessageBubbleProps {
  message: ChatMessage;
  streamingMessageId: string | null;
  streamingContent: string;
}

const MessageBubble = memo(function MessageBubble({
  message,
  streamingMessageId,
  streamingContent,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isActiveStream = message.id === streamingMessageId;
  const assistantContent = isActiveStream ? streamingContent : message.content;

  return (
    <div className={`flex min-w-0 ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] min-w-0 rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm md:max-w-[70%] ${
          isUser
            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
            : "border border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        }`}
      >
        <p className="mb-1 text-[11px] font-medium uppercase tracking-wide opacity-70">
          {isUser ? "You" : "Assistant"}
        </p>
        {isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : (
          <AssistantMessage
            content={assistantContent}
            isStreaming={isActiveStream}
          />
        )}
      </div>
    </div>
  );
});

interface ChatMessageListProps {
  messages: ChatMessage[];
  streamingMessageId: string | null;
  streamingContent: string;
  hasMoreHistory: boolean;
  isLoadingHistory: boolean;
  onLoadMore: () => void;
}

export default function ChatMessageList({
  messages,
  streamingMessageId,
  streamingContent,
  hasMoreHistory,
  isLoadingHistory,
  onLoadMore,
}: ChatMessageListProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isStreaming = streamingMessageId !== null;
  const shouldStickToBottomRef = useRef(true);
  const previousScrollHeightRef = useRef(0);

  const scrollToBottom = useCallback(() => {
    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    container.scrollTop = container.scrollHeight;
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    if (shouldStickToBottomRef.current || isStreaming) {
      scrollToBottom();
      return;
    }

    const heightDiff = container.scrollHeight - previousScrollHeightRef.current;
    container.scrollTop = container.scrollTop + heightDiff;
  }, [messages, streamingContent, isStreaming, scrollToBottom]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    shouldStickToBottomRef.current = distanceFromBottom < 120;

    if (
      container.scrollTop <= 80 &&
      hasMoreHistory &&
      !isLoadingHistory &&
      !isStreaming
    ) {
      previousScrollHeightRef.current = container.scrollHeight;
      onLoadMore();
    }
  };

  if (messages.length === 0 && !isStreaming) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto overflow-x-hidden px-6 py-6 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-zinc-100 text-2xl dark:bg-zinc-900">
          ✦
        </div>
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          Start a new conversation
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500 dark:text-zinc-400">
          Ask a question, brainstorm ideas, or continue from a previous chat
          using the sidebar.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-4 py-6 md:px-8"
    >
      {isLoadingHistory ? (
        <div className="flex justify-center py-2">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Loading older messages...
          </span>
        </div>
      ) : hasMoreHistory ? (
        <div className="flex justify-center py-2">
          <span className="text-xs text-zinc-400 dark:text-zinc-500">
            Scroll up to load older messages
          </span>
        </div>
      ) : messages.length > 0 ? (
        <div className="flex justify-center py-2">
          <span className="text-xs text-zinc-400 dark:text-zinc-500">
            Start of conversation
          </span>
        </div>
      ) : null}

      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          streamingMessageId={streamingMessageId}
          streamingContent={streamingContent}
        />
      ))}
    </div>
  );
}

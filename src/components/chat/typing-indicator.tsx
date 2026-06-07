interface TypingIndicatorProps {
  label?: string;
}

export function TypingIndicator({
  label = "Assistant is writing",
}: TypingIndicatorProps) {
  return (
    <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
      <span className="text-sm">{label}</span>
      <span className="flex gap-1">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 dark:bg-zinc-500"
            style={{ animationDelay: `${index * 150}ms` }}
          />
        ))}
      </span>
    </div>
  );
}

interface StreamingCursorProps {
  visible: boolean;
}

export function StreamingCursor({ visible }: StreamingCursorProps) {
  if (!visible) {
    return null;
  }

  return (
    <span
      aria-hidden
      className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-zinc-500 align-middle dark:bg-zinc-400"
    />
  );
}

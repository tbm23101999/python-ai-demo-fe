import ChatWorkspace from "./chat-workspace";

export default function ChatLayout() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <ChatWorkspace />
    </div>
  );
}

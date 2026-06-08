export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

export interface ChatSessionSummary {
  id: string;
  title: string;
  created_at: string;
}

export interface ChatSessionDetail extends ChatSessionSummary {
  messages: ChatMessage[];
  has_more: boolean;
}

export interface SendMessageResponse {
  response: string;
  session: ChatSessionSummary;
}

export interface SendMessageStreamResponse {
  aiResponse: string;
  session: ChatSessionSummary;
}

export interface GetChatSessionOptions {
  limit?: number;
  before?: string;
}

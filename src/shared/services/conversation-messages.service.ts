import { apiClient } from "@/shared/services/api-client";

export interface ConversationMessageAuthorMetadata {
  classes: string;
  exam: string;
  first_name: string;
  last_name: string;
  profile_pic: string;
}

export interface ConversationMessageMetadata {
  type?: string;
  image_url?: string;
  input_data?: string;
  category_name?: string;
  sub_category_name?: string;
  user_message_id?: string;
  video_id?: string;
  processing_time?: string;
  doubt_source?: string;
  screenshot_time?: string;
  [key: string]: unknown;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  text: string;
  type: string;
  created_at: string;
  author_id: string;
  author_metadata: ConversationMessageAuthorMetadata;
  media_url: string;
  metadata: ConversationMessageMetadata[];
  is_deleted: boolean;
  voted: unknown;
  bookmarked: unknown;
  admission_metadata: string;
  transcribed_text: string;
  tools_used: unknown;
}

export interface ConversationMessagesData {
  messages: ConversationMessage[];
  suggestive_questions: string[];
  next_page_token: string | null;
}

export interface ConversationMessagesResponse {
  statusCode: number;
  success: boolean;
  data: ConversationMessagesData;
  from: string;
}

export const getConversationMessages = async (params: {
  conversationId: string;
  limit?: number;
  pageState?: string;
}): Promise<ConversationMessagesResponse> => {
  const searchParams = new URLSearchParams({
    limit: String(params.limit ?? 20),
  });

  if (params.pageState) {
    searchParams.set("page_state", params.pageState);
  }

  const endpoint = `/student-engagement-core/private/v1/nebula/messages/${params.conversationId}?${searchParams.toString()}`;

  const response =
    await apiClient.get<ConversationMessagesResponse>(endpoint);

  console.log("[getConversationMessages]", {
    endpoint,
    params,
    messageCount: response?.data?.messages?.length,
  });

  return response;
};

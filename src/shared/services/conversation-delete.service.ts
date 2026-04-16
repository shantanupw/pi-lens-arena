import { apiClient } from "@/shared/services/api-client";

export interface DeleteConversationParams {
  conversationId: string;
  conversationUserId: string;
}

export interface DeleteConversationResponse {
  success?: boolean;
  statusCode?: number;
  message?: string;
  [key: string]: unknown;
}

export const deleteConversation = async (
  params: DeleteConversationParams,
): Promise<DeleteConversationResponse> => {
  const { conversationId, conversationUserId } = params;

  const endpoint = `/v1/nebula/conversation/${conversationId}/users/${conversationUserId}`;

  const response =
    await apiClient.delete<DeleteConversationResponse>(endpoint);

  console.log("deleteConversationResponse", {
    endpoint,
    params,
    response,
  });

  return response;
};


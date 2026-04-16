import { apiClient } from "@/shared/services/api-client";

export interface ConversationCopilotConfigs {
  isAudioSkipped: boolean;
  isAnnotationSkipped: boolean;
  isOnboarded: boolean;
  isAudioEnabled: boolean;
  onboardingAttempt: number;
  webCoachmarkConfig: Record<string, unknown>;
  androidCoachmarkConfig: Record<string, unknown>;
  coachmarkConfig: Record<string, unknown>;
  inputMode: string;
}

export interface ConversationItem {
  id: string;
  user_id: string;
  conversation_id: string;
  joined_at: string;
  role: string[];
  display_name: string;
  display_order: number;
  is_blocked: boolean;
  last_message: string;
  type: string;
  sub_type: string;
  is_deleted: boolean | null;
  is_migrated: boolean;
  copilot_configs: ConversationCopilotConfigs;
  feedback_rating: number | null;
}

export interface ConversationListResponse {
  success: string;
  data: ConversationItem[];
}

export const getConversationList = async (params: {
  videoId: string;
  videoTypeId: string;
}): Promise<ConversationListResponse> => {
  const searchParams = new URLSearchParams({
    type: "VIDEO_CO_PILOT",
    videoSource: "PI_LENS",
    videoId: params.videoId,
    videoTypeId: params.videoTypeId,
    is_live: "false",
  });

  const endpoint = `/v1/nebula/conversation-list?${searchParams.toString()}`;

  const response = await apiClient.get<ConversationListResponse>(endpoint);

  console.log("getConversationListResponse", {
    endpoint,
    params,
    response,
  });

  return response;
};


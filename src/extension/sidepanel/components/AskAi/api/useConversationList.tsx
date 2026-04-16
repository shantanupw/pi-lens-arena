import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getConversationList,
  ConversationListResponse,
} from "@/shared/services/conversation-list.service";

interface UseConversationListParams {
  videoId?: string | null;
  videoTypeId?: string | null;
}

export const useConversationList = (params: UseConversationListParams) => {
  const { videoId, videoTypeId } = params;

  const queryEnabled = Boolean(videoId && videoTypeId);

  const query = useQuery<ConversationListResponse>({
    queryKey: ["conversationList", { videoId, videoTypeId, isLive: false }],
    queryFn: () =>
      getConversationList({
        videoId: videoId as string,
        videoTypeId: videoTypeId as string,
      }),
    enabled: queryEnabled,
  });

  useEffect(() => {
    console.log("useConversationListQuery", {
      videoId,
      videoTypeId,
      queryEnabled,
      status: query.status,
      isFetching: query.isFetching,
    });
  }, [videoId, videoTypeId, queryEnabled, query.status, query.isFetching]);

  useEffect(() => {
    if (query.data) {
      console.log("useConversationListData", {
        videoId,
        videoTypeId,
        data: query.data,
      });
    }
  }, [query.data, videoId, videoTypeId]);

  useEffect(() => {
    if (query.error) {
      console.error("useConversationListError", {
        videoId,
        videoTypeId,
        error: query.error,
      });
    }
  }, [query.error, videoId, videoTypeId]);

  return query;
};


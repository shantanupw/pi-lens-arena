import { apiClient } from "@/shared/services/api-client";

export interface VideoActivity {
  _id: string;
  videoId: string;
  userId: string;
  isPyqInProgress: boolean;
  isAiQuizInProgress: boolean;
  lastVisitedAtSecond: number;
  tag: string;
}

export interface VideoActivityListResponse {
  success: boolean;
  statusCode: number;
  data: {
    activities: VideoActivity[];
    page: number;
    limit: number;
  };
}

export interface GetVideoActivityListParams {
  page?: number;
  limit?: number;
  isPyqInProgress?: boolean;
  isAiQuizInProgress?: boolean;
  userId: string;
}

export interface DeleteVideoActivityParams {
  activityId: string;
  userId: string;
}

export interface DeleteVideoActivityResponse {
  success: boolean;
  statusCode: number;
  message?: string;
}

export interface BulkDeleteVideoActivityParams {
  userId: string;
}

export interface BulkDeleteVideoActivityResponse {
  success: boolean;
  statusCode: number;
  message?: string;
}

export const getVideoActivityList = async (
  params: GetVideoActivityListParams,
): Promise<VideoActivityListResponse> => {
  const {
    page = 1,
    limit = 10,
    isPyqInProgress,
    isAiQuizInProgress,
    userId,
  } = params;

  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  if (isPyqInProgress !== undefined) {
    queryParams.append("isPyqInProgress", isPyqInProgress.toString());
  }
  if (isAiQuizInProgress !== undefined) {
    queryParams.append("isAiQuizInProgress", isAiQuizInProgress.toString());
  }

  const url = `pi-lens-service/video-activity/list?${queryParams.toString()}`;

  try {
    const response = await apiClient.get<VideoActivityListResponse>(url, {
      customHeaders: {
        "xx-kong-userid": userId,
      },
    });

    console.log("getVideoActivityList - API response received", response);
    return response;
  } catch (error) {
    console.error("getVideoActivityList - API call failed", error);
    throw error;
  }
};

export const deleteVideoActivity = async (
  params: DeleteVideoActivityParams,
): Promise<DeleteVideoActivityResponse> => {
  const { activityId, userId } = params;

  const url = `pi-lens-service/video-activity/${activityId}`;

  try {
    const response = await apiClient.delete<DeleteVideoActivityResponse>(url, {
      customHeaders: {
        "xx-kong-userid": userId,
      },
    });

    console.log("deleteVideoActivity - API response received", response);
    return response;
  } catch (error) {
    console.error("deleteVideoActivity - API call failed", error);
    throw error;
  }
};

export const bulkDeleteVideoActivity = async (
  params: BulkDeleteVideoActivityParams,
): Promise<BulkDeleteVideoActivityResponse> => {
  const { userId } = params;

  const url = `pi-lens-service/video-activity`;

  try {
    const response = await apiClient.delete<BulkDeleteVideoActivityResponse>(
      url,
      {
        customHeaders: {
          "xx-kong-userid": userId,
        },
      },
    );

    console.log("bulkDeleteVideoActivity - API response received", response);
    return response;
  } catch (error) {
    console.error("bulkDeleteVideoActivity - API call failed", error);
    throw error;
  }
};

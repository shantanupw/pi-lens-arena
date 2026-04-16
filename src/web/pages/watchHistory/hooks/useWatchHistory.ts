import { useInfiniteQuery, InfiniteData } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  getVideoActivityList,
  GetVideoActivityListParams,
  VideoActivityListResponse,
} from "../services";
import { mapActivitiesToWatchHistoryGroups } from "../lib/mappers.lib";
import { WATCH_HISTORY_FILTERS } from "@/shared/constants/constants";

// Helper to get userId from window.localStorage ("user" key)
const getUserIdFromLocalStorage = (): string | null => {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }

  try {
    const storedUser = window.localStorage.getItem("user");

    if (!storedUser) {
      return null;
    }

    const parsed =
      typeof storedUser === "string" ? JSON.parse(storedUser) : storedUser;

    return parsed?.id || parsed?.userId || parsed?._id || null;
  } catch {
    return null;
  }
};

type WatchHistoryParams =
  | { page?: number; limit?: number; [WATCH_HISTORY_FILTERS.isPyqInProgress]: boolean; [WATCH_HISTORY_FILTERS.isAiQuizInProgress]?: never }
  | { page?: number; limit?: number; [WATCH_HISTORY_FILTERS.isAiQuizInProgress]: boolean; [WATCH_HISTORY_FILTERS.isPyqInProgress]?: never }
  | { page?: number; limit?: number };

export const useWatchHistory = (params?: WatchHistoryParams) => {
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    const idFromLocalStorage = getUserIdFromLocalStorage();

    console.log("useWatchHistory - idFromLocalStorage", idFromLocalStorage);

    if (idFromLocalStorage) {
      setUserId(idFromLocalStorage);
    } else {
      console.warn(
        "useWatchHistory - No userId found in localStorage. API call will be disabled. Using mock data."
      );
    }
  }, []);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
  } = useInfiniteQuery<
    VideoActivityListResponse,
    Error,
    InfiniteData<VideoActivityListResponse>
  >({
    queryKey: ["watchHistory", params?.limit, params?.isPyqInProgress, params?.isAiQuizInProgress, userId],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      console.log("useWatchHistory - queryFn called", {
        userId,
        params,
        pageParam,
      });

      if (!userId) {
        console.error(
          "useWatchHistory - User ID is required but not available"
        );
        throw new Error("User ID is required");
      }

      const queryParams: GetVideoActivityListParams = {
        userId,
        page: (pageParam as number) || 1,
        limit: params?.limit || 10,
        isPyqInProgress: params?.isPyqInProgress,
        isAiQuizInProgress: params?.isAiQuizInProgress,
      };

      console.log(
        "useWatchHistory - Calling getVideoActivityList",
        queryParams
      );

      try {
        const response = await getVideoActivityList(queryParams);
        console.log("useWatchHistory - API response", response);
        return response;
      } catch (apiError) {
        console.error("useWatchHistory - API error", apiError);
        throw apiError;
      }
    },
    getNextPageParam: (lastPage: VideoActivityListResponse) => {
      const activities = lastPage.data.activities || [];
      const limit = lastPage.data.limit || 10;
      // Only fetch next page if we got a full page of results
      if (activities.length < limit) {
        return undefined;
      }
      return (lastPage.data.page || 1) + 1;
    },
    enabled: !!userId,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const allGroups =
    data?.pages
      ?.flatMap((page) =>
        mapActivitiesToWatchHistoryGroups(page.data.activities)
      )
      .reduce(
        (acc, group) => {
          const existingGroupIndex = acc.findIndex(
            (existing) => existing.date === group.date
          );

          if (existingGroupIndex !== -1) {
            acc[existingGroupIndex] = {
              ...acc[existingGroupIndex],
              items: [...acc[existingGroupIndex].items, ...group.items],
            };
            return acc;
          }

          acc.push(group);
          return acc;
        },
        [] as ReturnType<typeof mapActivitiesToWatchHistoryGroups>
      ) || [];

  console.log("useWatchHistory - Query state", {
    userId,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    pagesCount: data?.pages?.length,
    totalGroups: allGroups.length,
    error: error?.message,
    enabled: !!userId,
  });

  return {
    data: allGroups,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
  };
};

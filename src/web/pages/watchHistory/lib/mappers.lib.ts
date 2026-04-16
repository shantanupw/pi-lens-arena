import { VideoActivity } from "../services";
import { WatchHistoryGroup, WatchHistoryItem } from "../types";
import { getDateTagDisplayText } from "../constants/dateTags.enum";

/**
 * Map a single VideoActivity (API model) to WatchHistoryItem (UI model)
 */
export const mapVideoActivityToWatchHistoryItem = (
  activity: VideoActivity
): WatchHistoryItem => {
  return {
    id: activity._id,
    videoId: activity.videoId,
    title: activity.title,
    channelName: activity.channel,
    thumbnailUrl: activity.thumbnailUrl,
    isLive: false,
    // API does not yet provide an explicit watchedAt timestamp
    // Using current time as a placeholder to satisfy the type
    watchedAt: new Date(),
    category: activity.isPyqInProgress
      ? "pyq"
      : activity.isAiQuizInProgress
        ? "quiz"
        : "other",
    lastVisitedAtSecond: activity.lastVisitedAtSecond,
    isPyqInProgress: activity.isPyqInProgress,
    isAiQuizInProgress: activity.isAiQuizInProgress,
  };
};

/**
 * Map a list of VideoActivity items into grouped WatchHistory data
 * Grouping is done by the `tag` field (e.g. "today", "yesterday")
 */
export const mapActivitiesToWatchHistoryGroups = (
  activities: VideoActivity[]
): WatchHistoryGroup[] => {
  if (!activities || activities.length === 0) {
    return [];
  }

  const groupedByTag: Record<string, WatchHistoryItem[]> = {};

  activities.forEach((activity) => {
    const tag = activity.tag || "other";

    if (!groupedByTag[tag]) {
      groupedByTag[tag] = [];
    }

    const item = mapVideoActivityToWatchHistoryItem(activity);
    groupedByTag[tag].push(item);
  });

  return Object.entries(groupedByTag).map(([date, items]) => ({
    date: getDateTagDisplayText(date),
    items,
  }));
};

export interface WatchHistoryItem {
  id: string;
  videoId?: string;
  title: string;
  channelName: string;
  channelLogo?: string;
  thumbnailUrl: string;
  isLive: boolean;
  watchedAt: Date;
  category: "quiz" | "pyq" | "resources" | "other";
  lastVisitedAtSecond?: number;
  isPyqInProgress?: boolean;
  isAiQuizInProgress?: boolean;
}

export interface WatchHistoryGroup {
  date: string;
  items: WatchHistoryItem[];
}

export interface FilterChip {
  id: string;
  label: string;
  isActive: boolean;
  value: string;
}


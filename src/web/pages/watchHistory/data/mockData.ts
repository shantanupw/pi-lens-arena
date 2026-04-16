import { WatchHistoryItem, WatchHistoryGroup, FilterChip } from "../types";

export const mockWatchHistoryItems: WatchHistoryItem[] = [
  {
    id: "1",
    title: "CBSE Shocking Update 😱 | New Changes",
    channelName: "PW foundation",
    thumbnailUrl:
      "https://i.ytimg.com/vi/TtVhkv-1-sQ/hq720.jpg?sqp=-oaymwEnCNAFEJQDSFryq4qpAxkIARUAAIhCGAHYAQHiAQoIGBACGAY4AUAB&rs=AOn4CLCa3uq-JZzeV3mLNE2mKpWqb_aaRg",
    isLive: true,
    watchedAt: new Date(),
    category: "quiz",
  },
  {
    id: "2",
    title: "Class 10 Maths - Quadratic Equations Complete Chapter",
    channelName: "PW foundation",
    thumbnailUrl:
      "https://i.ytimg.com/vi/TtVhkv-1-sQ/hq720.jpg?sqp=-oaymwEnCNAFEJQDSFryq4qpAxkIARUAAIhCGAHYAQHiAQoIGBACGAY4AUAB&rs=AOn4CLCa3uq-JZzeV3mLNE2mKpWqb_aaRg",
    isLive: false,
    watchedAt: new Date(),
    category: "pyq",
  },
  {
    id: "3",
    title: "Physics Wallah - Motion in One Dimension",
    channelName: "PW foundation",
    thumbnailUrl:
      "https://i.ytimg.com/vi/TtVhkv-1-sQ/hq720.jpg?sqp=-oaymwEnCNAFEJQDSFryq4qpAxkIARUAAIhCGAHYAQHiAQoIGBACGAY4AUAB&rs=AOn4CLCa3uq-JZzeV3mLNE2mKpWqb_aaRg",
    isLive: false,
    watchedAt: new Date(),
    category: "resources",
  },
  {
    id: "4",
    title: "Chemistry - Organic Compounds Explained",
    channelName: "PW foundation",
    thumbnailUrl:
      "https://i.ytimg.com/vi/TtVhkv-1-sQ/hq720.jpg?sqp=-oaymwEnCNAFEJQDSFryq4qpAxkIARUAAIhCGAHYAQHiAQoIGBACGAY4AUAB&rs=AOn4CLCa3uq-JZzeV3mLNE2mKpWqb_aaRg",
    isLive: false,
    watchedAt: new Date(),
    category: "quiz",
  },
  {
    id: "5",
    title: "Biology - Cell Structure and Functions",
    channelName: "PW foundation",
    thumbnailUrl:
      "https://i.ytimg.com/vi/TtVhkv-1-sQ/hq720.jpg?sqp=-oaymwEnCNAFEJQDSFryq4qpAxkIARUAAIhCGAHYAQHiAQoIGBACGAY4AUAB&rs=AOn4CLCa3uq-JZzeV3mLNE2mKpWqb_aaRg",
    isLive: false,
    watchedAt: new Date(Date.now() - 86400000), // Yesterday
    category: "pyq",
  },
  {
    id: "6",
    title: "Mathematics - Trigonometry Basics",
    channelName: "PW foundation",
    thumbnailUrl:
      "https://i.ytimg.com/vi/TtVhkv-1-sQ/hq720.jpg?sqp=-oaymwEnCNAFEJQDSFryq4qpAxkIARUAAIhCGAHYAQHiAQoIGBACGAY4AUAB&rs=AOn4CLCa3uq-JZzeV3mLNE2mKpWqb_aaRg",
    isLive: false,
    watchedAt: new Date(Date.now() - 86400000),
    category: "resources",
  },
];

export const mockWatchHistoryGroups: WatchHistoryGroup[] = [
  {
    date: "Today",
    items: mockWatchHistoryItems.filter((item) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return item.watchedAt >= today;
    }),
  },
  {
    date: "Yesterday",
    items: mockWatchHistoryItems.filter((item) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return item.watchedAt >= yesterday && item.watchedAt < today;
    }),
  },
];

export const mockFilterChips: FilterChip[] = [
  {
    id: "all",
    label: "All",
    isActive: true,
  },
  {
    id: "pyq",
    label: "PYQ started",
    isActive: true,
  },
  {
    id: "quiz",
    label: "AI quiz started",
    isActive: true,
  },
];

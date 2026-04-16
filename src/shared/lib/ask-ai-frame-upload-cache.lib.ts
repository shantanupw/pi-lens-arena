export interface AskAiFrameUploadCacheEntry {
  videoId: string;
  screenshotTimeSec: number;
  imageUrl: string;
  imageKey: string;
}

let entry: AskAiFrameUploadCacheEntry | null = null;

export const getAskAiFrameUploadCache = (): AskAiFrameUploadCacheEntry | null =>
  entry;

export const setAskAiFrameUploadCache = (
  next: AskAiFrameUploadCacheEntry,
): void => {
  entry = next;
};

export const clearAskAiFrameUploadCache = (): void => {
  entry = null;
};

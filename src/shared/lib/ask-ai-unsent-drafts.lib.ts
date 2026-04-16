export const MAX_UNSENT_DRAFT_VIDEOS = 10;

export interface AskAiUnsentDraftsState {
  order: string[];
  byVideoId: Record<string, string>;
}

export const createEmptyUnsentDrafts = (): AskAiUnsentDraftsState => ({
  order: [],
  byVideoId: {},
});

export const getDraftForVideo = (
  state: AskAiUnsentDraftsState,
  videoId: string,
): string => state.byVideoId[videoId] ?? "";

export const upsertDraft = (
  state: AskAiUnsentDraftsState,
  videoId: string,
  text: string,
): AskAiUnsentDraftsState => {
  if (!text.trim()) {
    return removeDraft(state, videoId);
  }

  const byVideoId = { ...state.byVideoId, [videoId]: text };
  const order = state.order.filter((id) => id !== videoId);
  order.push(videoId);

  let next: AskAiUnsentDraftsState = { order, byVideoId };

  while (next.order.length > MAX_UNSENT_DRAFT_VIDEOS) {
    const evictId = next.order.shift();
    if (evictId == null) {
      break;
    }
    const { [evictId]: _removed, ...rest } = next.byVideoId;
    next = { order: [...next.order], byVideoId: rest };
  }

  return next;
};

export const removeDraft = (
  state: AskAiUnsentDraftsState,
  videoId: string,
): AskAiUnsentDraftsState => {
  if (!(videoId in state.byVideoId)) {
    return state;
  }

  const { [videoId]: _removed, ...rest } = state.byVideoId;
  return {
    order: state.order.filter((id) => id !== videoId),
    byVideoId: rest,
  };
};

export const clearAllDrafts = (): AskAiUnsentDraftsState =>
  createEmptyUnsentDrafts();

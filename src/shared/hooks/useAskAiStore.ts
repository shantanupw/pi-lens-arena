import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { buildAskAiOnboardingAssistantContent } from "@/shared/lib/ask-ai-onboarding-message.lib";
import { clearAskAiFrameUploadCache } from "@/shared/lib/ask-ai-frame-upload-cache.lib";
import {
  AskAiUnsentDraftsState,
  clearAllDrafts,
  createEmptyUnsentDrafts,
  getDraftForVideo,
  removeDraft,
  upsertDraft,
} from "@/shared/lib/ask-ai-unsent-drafts.lib";
import { ConversationItem } from "@/shared/services/conversation-list.service";

type AskAiMessageRole = "user" | "assistant";

export interface AskAiMessage {
  id: string;
  role: AskAiMessageRole;
  content: string;
  createdAt: number;
  screenshot?: string;
  serverMessageId?: string;
  voted?: boolean | null;
  isOnboarding?: boolean;
  revealMsPerToken?: number;
  revealPauses?: Array<{ afterToken: number; delayMs: number }>;
  isChunkComplete?: boolean;
  chunkId?: number;
}

interface AskAiScreenshot {
  dataUrl: string;
  time: number | null;
}

interface AskAiPersistedSlice {
  unsentDrafts: AskAiUnsentDraftsState;
  pendingLegacyUnsentDraft: string | null;
  isVoiceMode: boolean;
  hasMicPermission: boolean | null;
  conversations?: ConversationItem[];
  conversationsLastFetchedAt?: number | null;
  isAudioEnabled: boolean;
}

interface AskAiState {
  inputValue: string;
  unsentDrafts: AskAiUnsentDraftsState;
  pendingLegacyUnsentDraft: string | null;
  isVoiceMode: boolean;
  hasMicPermission: boolean | null;
  isAssistantLoading: boolean;
  isStreaming: boolean;
  activeStreamingMessageId: string | null;
  streamingMessageIds: string[];
  lastScreenshot: AskAiScreenshot | null;
  messages: AskAiMessage[];
  conversationTurn: number;
  conversations?: ConversationItem[];
  conversationsLastFetchedAt?: number | null;
  isAudioEnabled: boolean;
  isAudioPlaying: boolean;
  setInputValueForVideo: (videoId: string | null, value: string) => void;
  applyVideoDraftToInput: (videoId: string | null) => void;
  consumePendingLegacyUnsentDraftForVideo: (videoId: string | null) => void;
  clearPendingLegacyUnsentDraft: () => void;
  setIsVoiceMode: (value: boolean) => void;
  setHasMicPermission: (value: boolean) => void;
  setAssistantLoading: (value: boolean) => void;
  setIsStreaming: (value: boolean) => void;
  setActiveStreamingMessageId: (id: string | null) => void;
  addStreamingMessageId: (id: string) => void;
  removeStreamingMessageId: (id: string) => void;
  clearStreamingMessageIds: () => void;
  setLastScreenshot: (screenshot: AskAiScreenshot | null) => void;
  setMessages: (messages: AskAiMessage[]) => void;
  prependMessages: (messages: AskAiMessage[]) => void;
  addUserMessage: (content: string, screenshot?: string) => void;
  addAssistantMessage: (content: string, screenshot?: string, serverMessageId?: string) => string;
  updateAssistantMessage: (id: string, content: string) => void;
  setMessageVoted: (id: string, voted: boolean) => void;
  initMessagesWithDefaultIfEmpty: () => Promise<void>;
  clearChatMessages: (videoId?: string | null) => void;
  reset: () => void;
  setConversations: (conversations: ConversationItem[]) => void;
  markChunkComplete: (messageId: string) => void;
  setIsAudioEnabled: (value: boolean) => void;
  setIsAudioPlaying: (value: boolean) => void;
}

const revokeScreenshotObjectUrls = (messages: AskAiMessage[]): void => {
  for (const msg of messages) {
    if (msg.screenshot?.startsWith("blob:")) {
      URL.revokeObjectURL(msg.screenshot);
    }
  }
};

const createMessage = (
  role: AskAiMessageRole,
  content: string,
  screenshot?: string,
): AskAiMessage => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  role,
  content,
  createdAt: Date.now(),
  screenshot,
});

const isPersistedUnsentDraftsShape = (value: unknown): value is AskAiUnsentDraftsState => {
  if (!value || typeof value !== "object") {
    return false;
  }
  const v = value as AskAiUnsentDraftsState;
  return Array.isArray(v.order) && typeof v.byVideoId === "object" && v.byVideoId !== null;
};

export const useAskAiStore = create<AskAiState>()(
  persist(
    (set, get) => ({
      inputValue: "",
      unsentDrafts: createEmptyUnsentDrafts(),
      pendingLegacyUnsentDraft: null,
      isVoiceMode: false,
      hasMicPermission: null,
      isAssistantLoading: false,
      isStreaming: false,
      activeStreamingMessageId: null,
      streamingMessageIds: [],
      lastScreenshot: null,
      messages: [],
      conversationTurn: 0,
      conversations: undefined,
      conversationsLastFetchedAt: null,
      isAudioEnabled: false,
      isAudioPlaying: false,
      setInputValueForVideo: (videoId: string | null, value: string) =>
        set((state) => {
          if (!videoId) {
            return { inputValue: value };
          }
          return {
            inputValue: value,
            unsentDrafts: upsertDraft(state.unsentDrafts, videoId, value),
          };
        }),
      applyVideoDraftToInput: (videoId: string | null) =>
        set((state) => ({
          inputValue: videoId ? getDraftForVideo(state.unsentDrafts, videoId) : "",
        })),
      consumePendingLegacyUnsentDraftForVideo: (videoId: string | null) =>
        set((state) => {
          const pending = state.pendingLegacyUnsentDraft;
          if (!pending?.trim()) {
            return { pendingLegacyUnsentDraft: null };
          }
          if (!videoId) {
            return {};
          }
          return {
            pendingLegacyUnsentDraft: null,
            unsentDrafts: upsertDraft(state.unsentDrafts, videoId, pending),
          };
        }),
      clearPendingLegacyUnsentDraft: () =>
        set(() => ({
          pendingLegacyUnsentDraft: null,
        })),
      setIsVoiceMode: (value: boolean) =>
        set(() => ({
          isVoiceMode: value,
        })),
      setHasMicPermission: (value: boolean) =>
        set(() => ({
          hasMicPermission: value,
        })),
      setAssistantLoading: (value: boolean) =>
        set(() => ({
          isAssistantLoading: value,
        })),
      setIsStreaming: (value: boolean) =>
        set(() => ({
          isStreaming: value,
        })),
      setActiveStreamingMessageId: (id: string | null) =>
        set(() => ({
          activeStreamingMessageId: id,
        })),
      addStreamingMessageId: (id: string) =>
        set((state) => ({
          streamingMessageIds: [...state.streamingMessageIds, id],
        })),
      removeStreamingMessageId: (id: string) =>
        set((state) => ({
          streamingMessageIds: state.streamingMessageIds.filter((mid) => mid !== id),
        })),
      clearStreamingMessageIds: () =>
        set(() => ({
          streamingMessageIds: [],
        })),
      setLastScreenshot: (screenshot: AskAiScreenshot | null) =>
        set(() => ({
          lastScreenshot: screenshot,
        })),
      setMessages: (messages: AskAiMessage[]) =>
        set((state) => {
          revokeScreenshotObjectUrls(state.messages);
          return { messages };
        }),
      prependMessages: (newMessages: AskAiMessage[]) =>
        set((state) => {
          const existingIds = new Set(state.messages.map((m) => m.id));
          const uniqueNewMessages = newMessages.filter(
            (m) => !existingIds.has(m.id),
          );
          return { messages: [...uniqueNewMessages, ...state.messages] };
        }),
      addUserMessage: (content: string, screenshot?: string) =>
        set((state) => ({
          messages: [...state.messages, createMessage("user", content, screenshot)],
          conversationTurn: state.conversationTurn + 1,
        })),
      addAssistantMessage: (content: string, screenshot?: string, serverMessageId?: string) => {
        const message = createMessage("assistant", content, screenshot);
        if (serverMessageId) {
          message.serverMessageId = serverMessageId;
        }
        set((state) => ({
          isAssistantLoading: false,
          messages: [...state.messages, message],
        }));
        return message.id;
      },
      updateAssistantMessage: (id: string, content: string) =>
        set((state) => ({
          messages: state.messages.map((msg) =>
            msg.id === id ? { ...msg, content } : msg,
          ),
        })),
      setMessageVoted: (id: string, voted: boolean) =>
        set((state) => ({
          messages: state.messages.map((msg) =>
            msg.id === id ? { ...msg, voted } : msg,
          ),
        })),
      initMessagesWithDefaultIfEmpty: async () => {
        const { messages } = get();

        if (messages.length > 0) {
          return;
        }

        const content = await buildAskAiOnboardingAssistantContent();

        if (get().messages.length > 0) {
          return;
        }

        // Split on <START_CHUNK> to produce separate bubbles (same as API messages)
        const chunks = content.split(/<START_CHU?N?K?>?/g).filter((c) => c.trim());
        const onboardingGroupId = `onboarding-${Date.now()}`;
        const msgs = chunks.length > 0
          ? chunks.map((chunk) => ({
              ...createMessage("assistant", chunk.trim()),
              isOnboarding: true,
              serverMessageId: onboardingGroupId,
            }))
          : [{ ...createMessage("assistant", content), isOnboarding: true, serverMessageId: onboardingGroupId }];

        set(() => ({
          messages: msgs,
        }));
      },
      clearChatMessages: (videoId?: string | null) =>
        set((state) => {
          clearAskAiFrameUploadCache();
          revokeScreenshotObjectUrls(state.messages);
          let unsentDrafts = state.unsentDrafts;
          if (videoId) {
            unsentDrafts = removeDraft(state.unsentDrafts, videoId);
          }
          return {
            inputValue: "",
            isVoiceMode: false,
            isAssistantLoading: false,
            isStreaming: false,
            activeStreamingMessageId: null,
            streamingMessageIds: [],
            lastScreenshot: null,
            messages: [],
            conversationTurn: 0,
            hasMicPermission: state.hasMicPermission,
            isAudioPlaying: false,
            unsentDrafts,
          };
        }),
      reset: () =>
        set((state) => {
          clearAskAiFrameUploadCache();
          revokeScreenshotObjectUrls(state.messages);
          return {
            inputValue: "",
            unsentDrafts: clearAllDrafts(),
            pendingLegacyUnsentDraft: null,
            isVoiceMode: false,
            hasMicPermission: null,
            isAssistantLoading: false,
            isStreaming: false,
            activeStreamingMessageId: null,
            streamingMessageIds: [],
            lastScreenshot: null,
            messages: [],
            conversationTurn: 0,
            conversations: undefined,
            conversationsLastFetchedAt: null,
            isAudioPlaying: false,
          };
        }),
      markChunkComplete: (messageId: string) =>
        set((state) => ({
          messages: state.messages.map((msg) =>
            msg.id === messageId ? { ...msg, isChunkComplete: true } : msg,
          ),
        })),
      setIsAudioEnabled: (value: boolean) =>
        set(() => ({
          isAudioEnabled: value,
        })),
      setIsAudioPlaying: (value: boolean) =>
        set(() => ({
          isAudioPlaying: value,
        })),
      setConversations: (conversations: ConversationItem[]) =>
        set(() => ({
          conversations,
          conversationsLastFetchedAt: Date.now(),
        })),
    }),
    {
      name: "pi-lens-ask-ai-store",
      version: 1,
      migrate: (persistedState, fromVersion) => {
        if (fromVersion === 0) {
          const p = (persistedState ?? {}) as Record<string, unknown>;
          if (isPersistedUnsentDraftsShape(p.unsentDrafts)) {
            return persistedState as AskAiPersistedSlice;
          }
          const legacy =
            typeof p.inputValue === "string" && p.inputValue.trim()
              ? p.inputValue
              : null;
          const { inputValue: _drop, ...rest } = p;
          return {
            ...rest,
            unsentDrafts: createEmptyUnsentDrafts(),
            pendingLegacyUnsentDraft: legacy,
          } as AskAiPersistedSlice;
        }
        return persistedState as AskAiPersistedSlice;
      },
      merge: (persistedState, currentState) => {
        if (!persistedState || typeof persistedState !== "object") {
          return currentState;
        }
        const p = persistedState as Record<string, unknown>;
        if (isPersistedUnsentDraftsShape(p.unsentDrafts)) {
          return { ...currentState, ...p } as AskAiState;
        }
        const legacy =
          typeof p.inputValue === "string" && p.inputValue.trim()
            ? p.inputValue
            : null;
        const { inputValue: _drop, ...rest } = p;
        return {
          ...currentState,
          ...rest,
          unsentDrafts: createEmptyUnsentDrafts(),
          pendingLegacyUnsentDraft: legacy,
          inputValue: "",
        } as AskAiState;
      },
      storage: createJSONStorage(() => ({
        getItem: (name: string): string | null => {
          if (typeof window === "undefined") {
            return null;
          }
          return window.localStorage.getItem(name);
        },
        setItem: (name: string, value: string): void => {
          if (typeof window !== "undefined") {
            window.localStorage.setItem(name, value);
          }

          if (typeof chrome !== "undefined" && chrome.storage?.local) {
            try {
              const parsed = JSON.parse(value) as unknown;
              void chrome.storage.local.set({ [name]: parsed });
            } catch (error) {
              // eslint-disable-next-line no-console
              console.error(
                "[AskAiStore] Error syncing state to chrome.storage.local",
                {
                  error,
                },
              );
            }
          }
        },
        removeItem: (name: string): void => {
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(name);
          }

          if (typeof chrome !== "undefined" && chrome.storage?.local) {
            void chrome.storage.local.remove(name);
          }
        },
      })),
      partialize: (state): AskAiPersistedSlice => ({
        unsentDrafts: state.unsentDrafts,
        pendingLegacyUnsentDraft: state.pendingLegacyUnsentDraft,
        isVoiceMode: state.isVoiceMode,
        hasMicPermission: state.hasMicPermission,
        conversations: state.conversations,
        conversationsLastFetchedAt: state.conversationsLastFetchedAt,
        isAudioEnabled: state.isAudioEnabled,
      }),
    },
  ),
);

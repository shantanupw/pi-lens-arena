import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import SidepanelHeader from "@/shared/components/SidepanelHeader";
import { useAskAiStore, useInternetConnection } from "@/shared/hooks";
import { useSidepanelOptionListener } from "@/extension/sidepanel/hooks/useSidepanelOptionListener";
import { useSidepanelNavigation } from "@/extension/sidepanel/hooks/useSidepanelNavigation";
import { isExtensionSidePanel } from "@/shared/utils/platform.utils";
import { deleteConversation } from "@/shared/services/conversation-delete.service";
import {
  trackAskAiHowItWorksOpened,
  trackAskAiPanelClosed,
} from "@/shared/services/analytics/pi-lens-tracking";
import { stopVoiceIfExtension } from "./utils/stopVoiceIfExtension";
import { useConversationList } from "./api/useConversationList";
import { useConversationMessages } from "./hooks/useConversationMessages";
import FooterInput from "./components/FooterInput";
import MessageList from "./components/Message/MessageList";
import OfflineState from "./components/OfflineState";
import HeaderActions from "./components/HeaderActions";
import DeleteChatModal from "./components/DeleteChatModal";
import HowItWorksModal from "./components/HowItWorksModal";
import styles from "./index.module.css";

interface AskAiProps {
  /** Back to Pi Lens hub (opened from home), same as Resources */
  onNavigateToSidepanelHome?: () => void | Promise<void>;
  onCloseClick?: () => void;
}

const AskAi = (props: AskAiProps) => {
  const { onNavigateToSidepanelHome, onCloseClick } = props;
  const { navigateToHome, closeSidepanel } = useSidepanelNavigation();
  const shouldShowHubBack =
    Boolean(onNavigateToSidepanelHome) || isExtensionSidePanel();
  const isOnline = useInternetConnection();
  const initMessagesWithDefaultIfEmpty = useAskAiStore(
    (state) => state.initMessagesWithDefaultIfEmpty,
  );
  const clearChatMessages = useAskAiStore((state) => state.clearChatMessages);
  const setConversations = useAskAiStore((state) => state.setConversations);
  const conversations = useAskAiStore((state) => state.conversations);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isHowItWorksModalOpen, setIsHowItWorksModalOpen] = useState(false);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoTypeId, setVideoTypeId] = useState<string | null>(null);
  const [draftSyncReady, setDraftSyncReady] = useState(() =>
    useAskAiStore.persist.hasHydrated(),
  );
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const mountTimestampRef = useRef(Date.now());
  const hasFiredCloseRef = useRef(false);

  const fireCloseEvent = useCallback((closeMethod: string) => {
    if (hasFiredCloseRef.current) {
      return;
    }
    hasFiredCloseRef.current = true;
    const durationSec = Math.round(
      (Date.now() - mountTimestampRef.current) / 1000,
    );
    trackAskAiPanelClosed({
      queries_sent: useAskAiStore.getState().conversationTurn,
      close_method: closeMethod,
      session_duration_sec: durationSec,
    });
  }, []);

  useEffect(() => {
    return () => {
      fireCloseEvent("x_button");
    };
  }, [fireCloseEvent]);
  const lastMessageId = useAskAiStore(
    (state) => state.messages[state.messages.length - 1]?.id,
  );
  const lastMessageContent = useAskAiStore(
    (state) => state.messages[state.messages.length - 1]?.content,
  );
  const isAssistantLoading = useAskAiStore(
    (state) => state.isAssistantLoading,
  );
  const queryClient = useQueryClient();

  useSidepanelOptionListener();

  useEffect(() => {
    void initMessagesWithDefaultIfEmpty();
  }, [initMessagesWithDefaultIfEmpty]);

  useEffect(() => {
    return useAskAiStore.persist.onFinishHydration(() => {
      setDraftSyncReady(true);
    });
  }, []);

  useEffect(() => {
    if (!draftSyncReady) {
      return;
    }
    const store = useAskAiStore.getState();
    store.consumePendingLegacyUnsentDraftForVideo(videoId);
    store.applyVideoDraftToInput(videoId);
  }, [draftSyncReady, videoId]);

  useEffect(() => {
    const loadVideoContextFromStorage = async () => {
      if (typeof chrome === "undefined" || !chrome.storage?.local) {
        return;
      }

      try {
        const stored = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
        const storedEntity = stored?.CURRENT_VIDEO_ENTITY;

        console.log("[AskAi] CURRENT_VIDEO_ENTITY", {
          storedEntity,
        });

        const storedVideoId =
          typeof storedEntity?.videoId === "string"
            ? storedEntity.videoId
            : null;

        let derivedVideoTypeId: string | null = null;

        const rootId = storedEntity?.videoEntity?.data?._id;

        if (rootId && typeof rootId === "string") {
          derivedVideoTypeId = rootId;
        }

        console.log("[AskAi] Derived video context", {
          videoId: storedVideoId,
          videoTypeId: derivedVideoTypeId,
        });

        setVideoId(storedVideoId);
        setVideoTypeId(derivedVideoTypeId);

        if (!storedVideoId) {
          useAskAiStore.getState().clearPendingLegacyUnsentDraft();
        }
      } catch (error) {
        console.error("[AskAi] Error reading CURRENT_VIDEO_ENTITY", {
          error,
        });
      }
    };

    loadVideoContextFromStorage();
  }, []);

  const { data: conversationData, error: conversationError } =
    useConversationList({
      videoId,
      videoTypeId,
    });

  useEffect(() => {
    if (conversationData?.data) {
      setConversations(conversationData.data);
    }
  }, [conversationData, setConversations]);

  const conversationId = conversationData?.data?.[0]?.conversation_id;
  const { isLoadingHistory, isLoadingMore, hasMore, loadMoreMessages } =
    useConversationMessages(conversationId);

  // Preserve scroll position when older messages are prepended
  const handleLoadMore = useCallback(async () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const prevScrollHeight = container.scrollHeight;
    await loadMoreMessages();
    requestAnimationFrame(() => {
      const newScrollHeight = container.scrollHeight;
      container.scrollTop += newScrollHeight - prevScrollHeight;
    });
  }, [loadMoreMessages]);

  // Scroll to bottom when initial history finishes loading
  useEffect(() => {
    if (!isLoadingHistory && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
  }, [isLoadingHistory]);

  // Auto-scroll to bottom on new messages and streaming updates
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const scrollToBottom = () => {
      container.scrollTop = container.scrollHeight;
    };

    // Scroll after DOM paint; secondary scroll handles image rendering
    requestAnimationFrame(() => {
      scrollToBottom();
      setTimeout(scrollToBottom, 150);
    });
  }, [lastMessageId, lastMessageContent, isAssistantLoading]);

  useEffect(() => {
    if (conversationError) {
      console.error("conversationListError", {
        conversationError,
        videoId,
        videoTypeId,
      });
    }
  }, [conversationError, videoId, videoTypeId]);

  const handleCloseClick = async () => {
    await stopVoiceIfExtension();

    if (onCloseClick) {
      onCloseClick();
      return;
    }
    closeSidepanel();
  };

  const handleDeleteChatConfirm = async () => {
    await stopVoiceIfExtension();

    const apiConversation =
      conversationData?.data?.[0] ?? conversations?.[0] ?? null;

    const currentConversationId = apiConversation?.conversation_id;
    const currentConversationUserId = apiConversation?.id;

    if (!currentConversationId || !currentConversationUserId) {
      console.error("[AskAi] Missing conversation identifiers for delete", {
        apiConversation,
      });

      clearChatMessages(videoId);
      await initMessagesWithDefaultIfEmpty();
      setIsDeleteModalOpen(false);
      return;
    }

    try {
      await deleteConversation({
        conversationId: currentConversationId,
        conversationUserId: currentConversationUserId,
      });

      setConversations([]);

      void queryClient.invalidateQueries({
        queryKey: [
          "conversationList",
          { videoId, videoTypeId, isLive: false },
        ],
      });
    } catch (error) {
      console.error("[AskAi] Delete conversation failed", {
        error,
        conversationId: currentConversationId,
        conversationUserId: currentConversationUserId,
      });
    }

    clearChatMessages(videoId);
    await initMessagesWithDefaultIfEmpty();
    setIsDeleteModalOpen(false);
  };

  return (
    <div className="conic-gradient-border h-screen w-full">
      <div
        className={`flex h-full min-h-0 w-full flex-col ${styles.askAiBackground}`}
      >
        <div className="border-b border-b-[#3A3A46] px-4 py-2.5">
          <SidepanelHeader
            title="Ask AI"
            showBackButton={shouldShowHubBack}
            onBackClick={() => {
              fireCloseEvent("back_button");
              void (onNavigateToSidepanelHome
                ? onNavigateToSidepanelHome()
                : navigateToHome());
            }}
            onCloseClick={handleCloseClick}
            rightSlot={
              <HeaderActions
                onHowItWorksClick={() => {
                  trackAskAiHowItWorksOpened();
                  setIsHowItWorksModalOpen(true);
                }}
                onDeleteChatClick={() => {
                  setIsDeleteModalOpen(true);
                }}
              />
            }
          />
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          {isOnline ? (
            <>
              <div
                ref={scrollContainerRef}
                className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4"
              >
                <div className="mt-auto">
                  <MessageList
                    isLoadingHistory={isLoadingHistory}
                    isLoadingMore={isLoadingMore}
                    hasMore={hasMore}
                    onLoadMore={handleLoadMore}
                    conversationId={conversationId}
                  />
                </div>
              </div>
              <FooterInput videoId={videoId} videoTypeId={videoTypeId} />
            </>
          ) : (
            <OfflineState />
          )}
        </div>
      </div>
      <DeleteChatModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
        }}
        onConfirmDelete={handleDeleteChatConfirm}
      />
      <HowItWorksModal
        isOpen={isHowItWorksModalOpen}
        onClose={() => {
          setIsHowItWorksModalOpen(false);
        }}
      />
    </div>
  );
};

export default AskAi;

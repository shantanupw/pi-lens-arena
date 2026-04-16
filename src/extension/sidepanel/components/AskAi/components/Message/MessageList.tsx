import { useEffect, useMemo, useRef, useCallback } from "react";
import { useAskAiStore } from "@/shared/hooks";
import type { AskAiMessage } from "@/shared/hooks/useAskAiStore";
import Message from "./Message";
import AssistantAvatar from "./AssistantAvatar";
import AssistantMessageFeedback from "./AssistantMessageFeedback";
import AssistantLoadingMessage from "./AssistantLoadingMessage";
import SpeakerToggle from "./SpeakerToggle";

const getChunkGroupInfo = (orderedMessages: AskAiMessage[], index: number) => {
  const current = orderedMessages[index];
  if (!current) {
    return { isFirstChunkInGroup: true, isLastChunkInGroup: true };
  }
  const prev = orderedMessages[index - 1];
  const next = orderedMessages[index + 1];
  const groupKey = (m: AskAiMessage) =>
    m.role === "assistant" ? (m.serverMessageId || m.id) : m.id;
  const sameGroup = (a?: AskAiMessage, b?: AskAiMessage) => {
    if (!a || !b || a.role !== b.role) return false;
    return groupKey(a) === groupKey(b);
  };
  return {
    isFirstChunkInGroup: !sameGroup(current, prev),
    isLastChunkInGroup: !sameGroup(current, next),
  };
};

interface MessageListProps {
  isLoadingHistory?: boolean;
  isLoadingMore?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  conversationId?: string;
}

const MessageList = (props: MessageListProps) => {
  const {
    isLoadingHistory = false,
    isLoadingMore = false,
    hasMore = false,
    onLoadMore,
    conversationId,
  } = props;

  const messages = useAskAiStore((state) => state.messages);
  const isAssistantLoading = useAskAiStore(
    (state) => state.isAssistantLoading,
  );
  const streamingMessageIds = useAskAiStore(
    (state) => state.streamingMessageIds,
  );
  const isStreaming = useAskAiStore((state) => state.isStreaming);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const orderedMessages = useMemo(
    () => [...messages].sort((a, b) => a.createdAt - b.createdAt),
    [messages],
  );

  const lastAssistantMessageId = useMemo(() => {
    const assistantMessages = orderedMessages.filter(
      (message) => message.role === "assistant",
    );

    if (!assistantMessages.length) {
      return null;
    }

    return assistantMessages[assistantMessages.length - 1]?.id ?? null;
  }, [orderedMessages]);

  const lastChunkIds = useMemo(() => {
    const lastById = new Map<string, string>();
    for (const msg of orderedMessages) {
      if (msg.role !== "assistant") continue;
      const groupKey = msg.serverMessageId || msg.id;
      lastById.set(groupKey, msg.id);
    }
    return new Set(lastById.values());
  }, [orderedMessages]);

  const fullAnswerByGroupKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const msg of orderedMessages) {
      if (msg.role !== "assistant") continue;
      const key = msg.serverMessageId || msg.id;
      const existing = map.get(key) ?? "";
      map.set(key, existing ? `${existing}\n${msg.content}` : msg.content);
    }
    return map;
  }, [orderedMessages]);

  // IntersectionObserver to trigger loading older messages when scrolling to top
  const handleLoadMore = useCallback(() => {
    if (hasMore && onLoadMore && !isLoadingMore) {
      onLoadMore();
    }
  }, [hasMore, onLoadMore, isLoadingMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || !onLoadMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, onLoadMore, handleLoadMore]);

  if (isLoadingHistory) {
    return <AssistantLoadingMessage />;
  }

  if (!orderedMessages.length && !isAssistantLoading) {
    return null;
  }

  return (
    <div className="flex flex-col">
      {hasMore ? (
        <div ref={sentinelRef} className="flex justify-center py-2">
          {isLoadingMore ? (
            <span className="text-xs text-text-heading opacity-60">Loading...</span>
          ) : null}
        </div>
      ) : null}
      {orderedMessages.map((message, index) => {
        const { isFirstChunkInGroup, isLastChunkInGroup } = getChunkGroupInfo(
          orderedMessages,
          index,
        );

        const isLastAssistant =
          message.role === "assistant" &&
          message.id === lastAssistantMessageId;

        const isAssistant = message.role === "assistant";
        const isLastChunk = isAssistant && lastChunkIds.has(message.id);
        const isOnboarding = message.isOnboarding === true;

        return (
          <div
            key={message.id}
            className={isLastChunkInGroup ? "mb-3" : "mb-1"}
          >
            <Message
              messageId={message.id}
              role={message.role}
              content={message.content}
              screenshot={message.screenshot}
              isStreamingMessage={streamingMessageIds.includes(message.id)}
              onStreamingComplete={() => {
                useAskAiStore.getState().removeStreamingMessageId(message.id);
              }}
              revealMsPerToken={message.revealMsPerToken}
              revealPauses={message.revealPauses}
              isChunkComplete={message.isChunkComplete}
              isFirstChunkInGroup={isFirstChunkInGroup}
              isLastChunkInGroup={isLastChunkInGroup}
              leadingContent={
              isAssistant ? (
                isLastChunk ? <AssistantAvatar /> : <div className="w-10" />
              ) : undefined
            }
            trailingContent={
              isLastAssistant && !isStreaming ? <SpeakerToggle /> : undefined
            }
            footerContent={
              isLastChunk &&
              message.isChunkComplete !== false &&
              !streamingMessageIds.includes(message.id) &&
              conversationId &&
              !isOnboarding ? (
                <AssistantMessageFeedback
                  messageId={message.serverMessageId || message.id}
                  clientMessageId={message.id}
                  conversationId={conversationId}
                  answerText={
                    fullAnswerByGroupKey.get(
                      message.serverMessageId || message.id,
                    ) ?? message.content
                  }
                  voted={message.voted ?? null}
                />
              ) : undefined
            }
            />
          </div>
        );
      })}
      {isAssistantLoading ? <AssistantLoadingMessage /> : null}
    </div>
  );
};

export default MessageList;

import { useCallback, useEffect, useRef } from "react";
import { useAskAiStore } from "@/shared/hooks";
import {
  sendCoPilotMessage,
  buildCoPilotRequest,
  buildStudentMetadata,

  SSEChunk,
} from "@/shared/services/video-co-pilot.service";
import {
  createScreenshotPngBlob,
  createScreenshotPreviewUrl,
  getSignedUrlForAskDoubt,
  uploadAskDoubtScreenshotInBackground,
} from "@/shared/services/ask-doubt-image-upload.service";
import { useAudioQueue } from "./useAudioQueue";
import { persistAskAiUserHasSentQuery } from "@/shared/lib/ask-ai-intro-coachmark";
import {
  clearAskAiFrameUploadCache,
  getAskAiFrameUploadCache,
  setAskAiFrameUploadCache,
} from "@/shared/lib/ask-ai-frame-upload-cache.lib";

interface UseSendAskAiMessageParams {
  videoId: string | null;
  videoTypeId: string | null;
}

export const useSendAskAiMessage = (params: UseSendAskAiMessageParams) => {
  const { videoId, videoTypeId } = params;
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamGenerationRef = useRef(0);
  const streamDoneRef = useRef(false);
  const sseMessageIdRef = useRef<string | null>(null);
  const lastDisplayedMessageIdRef = useRef<string | null>(null);
  const isAudioEnabled = useAskAiStore((s) => s.isAudioEnabled);

  const finalizeStreamingUiAfterTurnComplete = useCallback(() => {
    streamDoneRef.current = false;
    const store = useAskAiStore.getState();
    store.setIsStreaming(false);
    store.setActiveStreamingMessageId(null);
    store.clearStreamingMessageIds();
  }, []);

  const {
    handleTextChunk,
    handleAudioChunk,
    handleDone,
    reset: resetAudioQueue,
    syncMuteState,
    isPlaybackIdle,
  } = useAudioQueue({
    onDisplayText: (textChunk, revealPlan) => {
      const store = useAskAiStore.getState();

      const messageId = store.addAssistantMessage(
        textChunk.text || "",
        undefined,
        sseMessageIdRef.current ?? undefined,
      );

      if (revealPlan) {
        store.updateAssistantMessage(messageId, textChunk.text || "");
        const messages = useAskAiStore.getState().messages;
        const msg = messages.find((m) => m.id === messageId);
        if (msg) {
          useAskAiStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === messageId
                ? {
                    ...m,
                    revealMsPerToken: revealPlan.msPerToken,
                    revealPauses: revealPlan.pauses,
                    isChunkComplete: false,
                  }
                : m,
            ),
          }));
        }
      }

      store.setActiveStreamingMessageId(messageId);
      store.addStreamingMessageId(messageId);
      lastDisplayedMessageIdRef.current = messageId;
    },
    onAudioStart: (_messageId, _chunkId) => {
      useAskAiStore.getState().setIsAudioPlaying(true);
    },
    onAudioEnd: (_messageId, _chunkId) => {
      const store = useAskAiStore.getState();
      store.setIsAudioPlaying(false);

      const msgId = lastDisplayedMessageIdRef.current;
      if (msgId) {
        store.markChunkComplete(msgId);
        store.removeStreamingMessageId(msgId);
      }
    },
    onQueueDrained: () => {
      if (streamDoneRef.current) {
        finalizeStreamingUiAfterTurnComplete();
      }
    },
    isAudioEnabled,
  });

  useEffect(() => {
    syncMuteState();
  }, [isAudioEnabled, syncMuteState]);

  useEffect(() => {
    clearAskAiFrameUploadCache();
  }, [videoId]);

  useEffect(() => {
    return () => {
      streamGenerationRef.current += 1;
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      streamDoneRef.current = false;
      resetAudioQueue();
    };
  }, [resetAudioQueue]);

  // When text-only chunks finish their progressive reveal, mark them complete.
  // Guard with isPlaybackIdle() so we don't finalize between chunks while the
  // audio queue still has pending work (streamingMessageIds can be briefly empty
  // between chunk transitions).
  useEffect(() => {
    let prevStreamingLen = useAskAiStore.getState().streamingMessageIds.length;

    const unsub = useAskAiStore.subscribe((state) => {
      const curLen = state.streamingMessageIds.length;
      if (prevStreamingLen > 0 && curLen === 0 && streamDoneRef.current) {
        queueMicrotask(() => {
          if (!streamDoneRef.current) return;
          if (!isPlaybackIdle()) return;
          finalizeStreamingUiAfterTurnComplete();
        });
      }
      prevStreamingLen = curLen;
    });

    return unsub;
  }, [finalizeStreamingUiAfterTurnComplete, isPlaybackIdle]);

  const shouldMergeChunk = (prevText: string, nextChunk: string): boolean => {
    if (!prevText || !nextChunk) return false;
    if (/\\[A-Za-z]+$/.test(prevText)) return true;
    const prevEndsWithTableRow = /\|\s*$/.test(prevText.trimEnd());
    const nextStartsWithTableRow = /^\s*\|/.test(nextChunk.trimStart());
    if (prevEndsWithTableRow && nextStartsWithTableRow) return true;
    return false;
  };

  const mergeChunkText = (existingText: string, nextChunk: string): string => {
    if (!existingText) return nextChunk;
    if (!nextChunk) return existingText;

    if (/\\[A-Za-z]+$/.test(existingText)) {
      return existingText + nextChunk;
    }

    const prevEndsWithTableRow = /\|\s*$/.test(existingText.trimEnd());
    const nextStartsWithTableRow = /^\s*\|/.test(nextChunk.trimStart());
    if (prevEndsWithTableRow && nextStartsWithTableRow) {
      return existingText + "\n" + nextChunk;
    }

    return existingText + "\n\n" + nextChunk;
  };

  const sendMessage = useCallback(
    async (text: string, screenshot?: string, screenshotTime?: number | null) => {
      const store = useAskAiStore.getState();

      if (!videoId || !videoTypeId) {
        console.error("[useSendAskAiMessage] Missing videoId or videoTypeId", {
          videoId,
          videoTypeId,
        });
        return;
      }

      const conversationId = store.conversations?.[0]?.conversation_id;
      if (!conversationId) {
        console.error("[useSendAskAiMessage] No conversation_id available");
        return;
      }

      let imageUrl = "";
      let imageKey = "";
      let pngBlob: Blob | null = null;
      let usedFrameUploadCache = false;

      const generation = ++streamGenerationRef.current;

      if (screenshot) {
        const screenshotTimeSec = Math.round(Number(screenshotTime ?? 0));
        const cached = getAskAiFrameUploadCache();
        const cacheHit =
          cached !== null &&
          cached.videoId === videoId &&
          cached.screenshotTimeSec === screenshotTimeSec;

        if (cacheHit) {
          imageUrl = cached.imageUrl;
          imageKey = cached.imageKey;
          usedFrameUploadCache = true;
          store.addUserMessage(text, screenshot);
        } else {
          try {
            pngBlob = await createScreenshotPngBlob(screenshot);
            const previewUrl = await createScreenshotPreviewUrl(pngBlob);
            store.addUserMessage(text, previewUrl);
          } catch (previewError) {
            console.error("[useSendAskAiMessage] Screenshot PNG conversion failed", {
              error: previewError,
              conversationId,
              videoId,
              videoTypeId,
            });
            store.addUserMessage(text, screenshot);
          }
        }
      } else {
        store.addUserMessage(text);
      }

      void persistAskAiUserHasSentQuery();

      store.setAssistantLoading(true);
      store.setIsStreaming(true);
      store.setInputValueForVideo(videoId, "");
      streamDoneRef.current = false;
      lastDisplayedMessageIdRef.current = null;
      sseMessageIdRef.current = null;

      if (screenshot && !usedFrameUploadCache && pngBlob) {
        try {
          const signedUrlData = await getSignedUrlForAskDoubt();

          imageUrl = signedUrlData.imageUrl;
          imageKey = signedUrlData.key;

          const screenshotTimeSec = Math.round(Number(screenshotTime ?? 0));
          if (imageUrl && imageKey.length > 0) {
            setAskAiFrameUploadCache({
              videoId,
              screenshotTimeSec,
              imageUrl,
              imageKey,
            });
          }

          void uploadAskDoubtScreenshotInBackground(
            signedUrlData.uploadUrl,
            pngBlob,
          ).catch((error) => {
            console.error("[useSendAskAiMessage] Background screenshot upload failed", {
              error,
              conversationId,
              videoId,
              videoTypeId,
              imageKey: signedUrlData.key,
            });
          });
        } catch (error) {
          console.error("[useSendAskAiMessage] Signed URL fetch failed", {
            error,
            hasScreenshot: Boolean(screenshot),
            conversationId,
            videoId,
            videoTypeId,
          });
        }
      }

      try {
        const studentMetadata = await buildStudentMetadata();

        const request = buildCoPilotRequest({
          conversationId,
          text,
          videoId,
          videoTypeId,
          screenshotTime: screenshotTime ?? null,
          studentMetadata,
          imageUrl,
          imageKey,
          isAudioEnabled,
        });

        abortControllerRef.current = new AbortController();

        await sendCoPilotMessage(
          request,
          {
            onChunk: (chunk: SSEChunk) => {
              if (generation !== streamGenerationRef.current) return;

              if (chunk.message_id && !sseMessageIdRef.current) {
                sseMessageIdRef.current = chunk.message_id;
              }

              const currentStore = useAskAiStore.getState();

              if (chunk.status === "failed") {
                streamDoneRef.current = false;
                currentStore.setIsStreaming(false);
                currentStore.setAssistantLoading(false);
                currentStore.setActiveStreamingMessageId(null);
                currentStore.clearStreamingMessageIds();
                resetAudioQueue();

                const errorText = chunk.text || "Something went wrong. Please try again.";
                currentStore.addAssistantMessage(errorText);
                return;
              }

              if (
                chunk.type === "audio" &&
                chunk.audio_chunk &&
                chunk.chunk_id != null
              ) {
                const chunkId =
                  typeof chunk.chunk_id === "string"
                    ? parseInt(chunk.chunk_id, 10)
                    : chunk.chunk_id;
                handleAudioChunk(
                  chunk.message_id,
                  chunkId,
                  chunk.audio_chunk,
                );
                return;
              }

              if (chunk.text && chunk.status === "inprogress") {
                if (chunk.field === "category") return;

                // Handle merge scenarios (LaTeX, tables) by updating the
                // last displayed message's content directly
                const lastMsgId = lastDisplayedMessageIdRef.current;
                const lastMsg = lastMsgId
                  ? currentStore.messages.find((m) => m.id === lastMsgId)
                  : null;

                if (lastMsg && shouldMergeChunk(lastMsg.content, chunk.text)) {
                  const mergedText = mergeChunkText(lastMsg.content, chunk.text);
                  currentStore.updateAssistantMessage(lastMsgId!, mergedText);
                  return;
                }

                // Route text chunk through audio queue for orchestration
                handleTextChunk(chunk);
              }

              if (chunk.status === "done") {
                handleDone(chunk.message_id);
              }
            },
            onError: (error: Error) => {
              console.error("[useSendAskAiMessage] SSE error", { error });
              const currentStore = useAskAiStore.getState();
              streamDoneRef.current = false;
              currentStore.setIsStreaming(false);
              currentStore.setAssistantLoading(false);
              currentStore.setActiveStreamingMessageId(null);
              currentStore.clearStreamingMessageIds();

              if (!currentStore.activeStreamingMessageId) {
                currentStore.addAssistantMessage(
                  "Something went wrong. Please try again.",
                );
              }
            },
            onDone: () => {
              if (generation !== streamGenerationRef.current) return;
              streamDoneRef.current = true;
              if (isPlaybackIdle()) {
                finalizeStreamingUiAfterTurnComplete();
              }
            },
          },
          abortControllerRef.current.signal,
        );
      } catch (error) {
        console.error("[useSendAskAiMessage] Unexpected error", { error });
        streamDoneRef.current = false;
        const currentStore = useAskAiStore.getState();
        currentStore.setIsStreaming(false);
        currentStore.setAssistantLoading(false);
        currentStore.setActiveStreamingMessageId(null);
        currentStore.clearStreamingMessageIds();
      }
    },
    [
      videoId,
      videoTypeId,
      isAudioEnabled,
      handleTextChunk,
      handleAudioChunk,
      handleDone,
      resetAudioQueue,
      isPlaybackIdle,
      finalizeStreamingUiAfterTurnComplete,
    ],
  );

  const abortStream = useCallback(() => {
    streamGenerationRef.current += 1;

    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    streamDoneRef.current = false;
    lastDisplayedMessageIdRef.current = null;
    sseMessageIdRef.current = null;

    const store = useAskAiStore.getState();
    const lastUserContent =
      [...store.messages].reverse().find((m) => m.role === "user")?.content ??
      "";

    store.setIsStreaming(false);
    store.setAssistantLoading(false);
    store.setActiveStreamingMessageId(null);
    store.clearStreamingMessageIds();
    store.setInputValueForVideo(videoId, lastUserContent);

    resetAudioQueue();
  }, [videoId, resetAudioQueue]);

  return { sendMessage, abortStream };
};

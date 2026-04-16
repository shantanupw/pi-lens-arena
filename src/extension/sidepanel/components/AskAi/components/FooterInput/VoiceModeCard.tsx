import { useCallback, useEffect, useRef, useState } from "react";

import { messaging } from "@/shared/lib/messaging";
import { MessageAction, StorageKey } from "@/shared/lib/constants";
import { trackAskAiSttEdit } from "@/shared/services/analytics/pi-lens-tracking";
import { useAskAiStore } from "@/shared/hooks";
import { usePiLensGlobalStateStore } from "@/shared/hooks/usePiLensGlobalState";
import { isExtensionEnvironment } from "@/shared/utils/isExtensionEnvironment";
import KeyboardInputIcon from "../../assets/KeyboardInputIcon";
import TrashIcon from "../../assets/TrashIcon";
import StopIcon from "../../assets/StopIcon";
import VoiceSendUpArrowIcon from "../../assets/VoiceSendUpArrowIcon";
import styles from "./VoiceModeCard.module.css";

interface VoiceModeCardProps {
  videoId: string | null;
  onStop: () => void;
  initialError?: string | null;
  onSend?: () => void;
  isAwaitingAssistant?: boolean;
  onStopReply?: () => void;
  onSwitchToKeyboard?: () => void;
}

const VoiceModeCard = (props: VoiceModeCardProps) => {
  const {
    videoId,
    onStop,
    initialError,
    onSend,
    isAwaitingAssistant = false,
    onStopReply,
    onSwitchToKeyboard,
  } = props;

  const inputValue = useAskAiStore((s) => s.inputValue);
  const setInputValueForVideo = useAskAiStore((s) => s.setInputValueForVideo);

  const isInExtension = isExtensionEnvironment();

  // Committed text that STT appends to. Kept in sync with external changes
  // (draft restoration, user edits) so edits are never overwritten.
  const baseTextRef = useRef(inputValue);
  // Guards the inputValue effect from overwriting baseTextRef on our own updates.
  const isFromSTTRef = useRef(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [showEditNudge, setShowEditNudge] = useState(false);
  const [editNudgeMessage, setEditNudgeMessage] = useState(
    "Edit text from here",
  );
  const [nudgeExiting, setNudgeExiting] = useState(false);
  const [hasUserEdited, setHasUserEdited] = useState(false);

  const nudgeHideTimerRef = useRef<number | null>(null);
  const nudgeFadeTimerRef = useRef<number | null>(null);
  const hasHandledFirstFinalForNudgeRef = useRef(false);
  const isAwaitingAssistantRef = useRef(isAwaitingAssistant);
  const hasUserEditedRef = useRef(false);

  useEffect(() => {
    isAwaitingAssistantRef.current = isAwaitingAssistant;
  }, [isAwaitingAssistant]);

  useEffect(() => {
    hasUserEditedRef.current = hasUserEdited;
  }, [hasUserEdited]);

  const clearNudgeTimers = useCallback(() => {
    if (nudgeHideTimerRef.current != null) {
      window.clearTimeout(nudgeHideTimerRef.current);
      nudgeHideTimerRef.current = null;
    }
    if (nudgeFadeTimerRef.current != null) {
      window.clearTimeout(nudgeFadeTimerRef.current);
      nudgeFadeTimerRef.current = null;
    }
  }, []);
  useEffect(() => {
    if (isAwaitingAssistant) {
      clearNudgeTimers();
      setShowEditNudge(false);
      setNudgeExiting(false);
    }
  }, [isAwaitingAssistant, clearNudgeTimers]);

  // Sync baseTextRef when inputValue changes externally (draft restoration, etc.)
  useEffect(() => {
    if (isFromSTTRef.current) {
      isFromSTTRef.current = false;
      return;
    }
    baseTextRef.current = inputValue;
  }, [inputValue]);

  const prevAwaitingRef = useRef(false);
  useEffect(() => {
    if (prevAwaitingRef.current && !isAwaitingAssistant) {
      baseTextRef.current = inputValue;
    }
    prevAwaitingRef.current = isAwaitingAssistant;
  }, [isAwaitingAssistant, inputValue]);

  const displayText = error || inputValue || "Speak your doubt";
  const showVoiceSendPulse =
    !error && !isAwaitingAssistant && !hasUserEdited;

  // Zustand may re-render the parent before React applies setMicDeniedError on the same tick;
  // sync prop so error text is not stuck on "Speak your doubt".
  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    let isMounted = true;

    if (initialError) {
      return () => {
        isMounted = false;
        clearNudgeTimers();
      };
    }

    const tryShowSttEditNudgeAfterFirstFinal = async () => {
      if (!isMounted || hasUserEditedRef.current) {
        return;
      }
      if (isAwaitingAssistantRef.current) {
        return;
      }

      let hydrationWait = 0;
      while (
        hydrationWait < 25 &&
        !usePiLensGlobalStateStore.getState().isHydrated
      ) {
        await new Promise((resolve) => {
          window.setTimeout(resolve, 200);
        });
        hydrationWait += 1;
        if (!isMounted || hasUserEditedRef.current) {
          return;
        }
      }

      const globalState = usePiLensGlobalStateStore.getState().state;
      const remoteConfig = globalState?.firebase?.remoteConfig as
        | {
            sttEditTextNudgeCount?: number | null;
            sttEditMessage?: string | null;
            sttEditMessageDuration?: number | null;
          }
        | undefined;
      const n = remoteConfig?.sttEditTextNudgeCount;

      const nudgeMessage =
        typeof remoteConfig?.sttEditMessage === "string" &&
        remoteConfig.sttEditMessage.trim()
          ? remoteConfig.sttEditMessage.trim()
          : "Edit text from here";
      const nudgeDurationMs =
        typeof remoteConfig?.sttEditMessageDuration === "number" &&
        Number.isFinite(remoteConfig.sttEditMessageDuration) &&
        remoteConfig.sttEditMessageDuration > 0
          ? remoteConfig.sttEditMessageDuration
          : 4000;

      if (n == null || n <= 0) {
        return;
      }

      if (!chrome.storage?.local) {
        return;
      }

      try {
        const storageKey = StorageKey.STT_EDIT_NUDGE_SHOWN_COUNT;
        const result = await chrome.storage.local.get(storageKey);
        const raw = result[storageKey];
        const current =
          typeof raw === "number" && Number.isFinite(raw) ? raw : 0;

        if (current >= n) {
          return;
        }

        await chrome.storage.local.set({ [storageKey]: current + 1 });
      } catch (storageError) {
        console.log("sttEditNudgeStorageError", {
          error:
            storageError instanceof Error
              ? storageError.message
              : String(storageError),
        });
        return;
      }

      if (!isMounted || hasUserEditedRef.current || isAwaitingAssistantRef.current) {
        return;
      }

      clearNudgeTimers();
      setNudgeExiting(false);
      setEditNudgeMessage(nudgeMessage);
      setShowEditNudge(true);

      nudgeHideTimerRef.current = window.setTimeout(() => {
        if (!isMounted) {
          return;
        }
        setNudgeExiting(true);
        nudgeFadeTimerRef.current = window.setTimeout(() => {
          if (!isMounted) {
            return;
          }
          setShowEditNudge(false);
          setNudgeExiting(false);
          nudgeFadeTimerRef.current = null;
        }, 300);
        nudgeHideTimerRef.current = null;
      }, nudgeDurationMs);
    };

    const startVoice = async () => {
      try {
        if (!isInExtension) {
          return;
        }
        console.log("[VoiceModeCard] 🚀 Starting voice recognition...");
        await messaging.sendToBackground(MessageAction.ASKAI_VOICE_START);
        console.log("[VoiceModeCard] ✅ Voice recognition started");
      } catch (startError) {
        console.error("AskAi voice start error", { error: startError });
        if (!isMounted) return;
        setError("Unable to start voice input. Please try again.");
      }
    };

    startVoice();

    if (!isInExtension || !chrome.runtime?.onMessage) {
      setError(
        "Voice input is only available in the Pi Lens browser extension.",
      );
      return () => {
        isMounted = false;
      };
    }

    const messageListener = (
      message: any,
      sender: chrome.runtime.MessageSender,
      _sendResponse: (response?: any) => void,
    ) => {
      // Content-script messages arrive here directly AND again forwarded by
      // the background. Only process the background copy (no sender.tab) to
      // avoid handling each transcript/error twice.
      if (sender.tab) return;

      if (message.action === MessageAction.ASKAI_VOICE_TRANSCRIPT_UPDATE) {
        const { transcript: incomingTranscript, isFinal } =
          message.payload || {};
        console.log("[VoiceModeCard] 📝 Transcript update received", {
          transcript: incomingTranscript,
          isFinal,
          base: baseTextRef.current,
        });
        if (typeof incomingTranscript === "string") {
          if (!isMounted) return;
          const base = baseTextRef.current.trim();
          const text = incomingTranscript.trim();
          const merged = base ? `${base} ${text}` : text;
          if (isFinal) {
            baseTextRef.current = merged;
            if (!hasHandledFirstFinalForNudgeRef.current) {
              hasHandledFirstFinalForNudgeRef.current = true;
              void tryShowSttEditNudgeAfterFirstFinal();
            }
          }
          console.log("[VoiceModeCard] 📝 Setting inputValue to:", merged);
          isFromSTTRef.current = true;
          setInputValueForVideo(videoId, merged);
          setError(null);
        }
      }

      if (message.action === MessageAction.ASKAI_VOICE_ERROR) {
        const { error: incomingError } = message.payload || {};
        console.log("[VoiceModeCard] ❌ Voice error received", {
          error: incomingError,
        });
        if (!isMounted) return;
        setError(
          typeof incomingError === "string"
            ? incomingError
            : "Something went wrong with speech recognition. Please try again.",
        );
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);

    return () => {
      isMounted = false;
      clearNudgeTimers();
      chrome.runtime.onMessage.removeListener(messageListener);

      if (!isInExtension) {
        return;
      }

      messaging
        .sendToBackground<
          void,
          { transcript?: string }
        >(MessageAction.ASKAI_VOICE_STOP)
        .catch((stopError) => {
          console.error("AskAi voice stop error", { error: stopError });
        });
    };
  }, [
    initialError,
    isInExtension,
    setInputValueForVideo,
    videoId,
    clearNudgeTimers,
  ]);

  const handleStop = async () => {
    if (!isInExtension) {
      setError(null);
      onStop();
      return;
    }

    try {
      await messaging.sendToBackground<void, { transcript?: string }>(
        MessageAction.ASKAI_VOICE_STOP,
      );
    } catch (stopError) {
      console.error("AskAi voice stop error", { error: stopError });
    }

    setError(null);
    onStop();
  };

  const handleSend = () => {
    if (isAwaitingAssistant) {
      return;
    }
    if (onSend && inputValue.trim()) {
      onSend();
    }
  };

  const handlePrimaryAction = () => {
    if (isAwaitingAssistant) {
      onStopReply?.();
      return;
    }
    handleSend();
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    baseTextRef.current = newValue;
    setInputValueForVideo(videoId, newValue);

    if (!hasUserEdited) {
      setHasUserEdited(true);
      clearNudgeTimers();
      setNudgeExiting(false);
      setShowEditNudge(false);

      if (isInExtension) {
        void messaging
          .sendToBackground<void, { transcript?: string }>(
            MessageAction.ASKAI_VOICE_STOP,
          )
          .catch((stopError) => {
            console.error("AskAi voice stop on edit error", {
              error: stopError,
            });
          });
      }

      trackAskAiSttEdit();
    }
  };

  return (
    <div className="relative flex w-full bg-[#1E1E24] p-5 border-t border-t-[#42424D]">
      {isAwaitingAssistant ? (
        <div className="relative flex w-full min-h-14 items-center justify-center">
          <button
            type="button"
            className="absolute left-0 top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-[#17171C] p-0"
            onClick={() => onSwitchToKeyboard?.()}
            aria-label="Switch to keyboard"
          >
            <KeyboardInputIcon className="h-8 w-8 text-white" />
          </button>
          <button
            type="button"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#17171C]"
            onClick={handlePrimaryAction}
            aria-label="Stop reply"
          >
            <StopIcon className="h-8 w-8 text-white" />
          </button>
        </div>
      ) : (
        <div className="flex w-full items-start justify-center">
          <div
            className={`relative flex w-full flex-col items-center gap-3 rounded-3xl border px-4 py-4 ${
              error
                ? "border-transparent bg-[#1E1E24]"
                : "border-[#3A3A46] bg-[#09090B]"
            }`}
          >
            {showEditNudge && (
              <div className={styles.editNudgeWrapper} role="status">
                <div
                  className={`${styles.editNudgeColumn} ${nudgeExiting ? styles.editNudgeExiting : ""}`}
                >
                  <div className={styles.editNudgeBubble}>
                    {editNudgeMessage}
                  </div>
                  <svg
                    className={styles.editNudgeBeak}
                    width={14}
                    height={8}
                    viewBox="0 0 14 8"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden={true}
                  >
                    <path d="M0 0L14 0L7 8Z" fill="#ffffff" />
                  </svg>
                </div>
              </div>
            )}
            <button
              type="button"
              className="absolute left-4 bottom-4 flex rounded-full p-0 overflow-hidden"
              onClick={handleStop}
            >
              <TrashIcon />
            </button>
            <textarea
              value={displayText}
              onChange={handleTextChange}
              className={`w-full resize-none bg-transparent text-center outline-none placeholder-[#A1A1AA] ${
                error
                  ? "text-lg font-semibold leading-6 text-[#DC2626]"
                  : "text-sm text-[#E4E4E7]"
              }`}
              rows={3}
              disabled={!!error}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !error &&
                  inputValue.trim()
                ) {
                  event.preventDefault();
                  handleSend();
                }
              }}
            />
            <button
              type="button"
              className={`flex rounded-full bg-gradient-to-b from-[#84CAFF] to-[#9B8AFB] p-3 ${
                showVoiceSendPulse ? styles.pulseButton : ""
              }`}
              onClick={handlePrimaryAction}
              disabled={!inputValue.trim() || !!error}
            >
              <VoiceSendUpArrowIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceModeCard;

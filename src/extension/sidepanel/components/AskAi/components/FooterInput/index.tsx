import { useEffect, useRef, useState } from "react";
import { messaging } from "@/shared/lib/messaging";
import { MessageAction, StorageKey } from "@/shared/lib/constants";
import { isExtensionEnvironment } from "@/shared/utils/isExtensionEnvironment";
import { useAskAiStore } from "@/shared/hooks";
import { trackAskAiStopStreaming } from "@/shared/services/analytics/pi-lens-tracking";
import { stopVoiceIfExtension } from "../../utils/stopVoiceIfExtension";
import { useSendAskAiMessage } from "../../hooks/useSendAskAiMessage";
import styles from "./index.module.css";
import CompactInput from "./CompactInput";
import VoiceModeCard from "./VoiceModeCard";
import IntermediateInput from "./IntermediateInput";

interface FooterInputProps {
  videoId: string | null;
  videoTypeId: string | null;
}

const FooterInput = (props: FooterInputProps) => {
  const { videoId, videoTypeId } = props;
  const inputValue = useAskAiStore((s) => s.inputValue);
  const isStreaming = useAskAiStore((s) => s.isStreaming);
  const isVoiceMode = useAskAiStore((s) => s.isVoiceMode);
  const setInputValueForVideo = useAskAiStore((s) => s.setInputValueForVideo);
  const setIsVoiceMode = useAskAiStore((s) => s.setIsVoiceMode);
  const setHasMicPermission = useAskAiStore((s) => s.setHasMicPermission);
  const setLastScreenshot = useAskAiStore((s) => s.setLastScreenshot);

  const { sendMessage, abortStream } = useSendAskAiMessage({ videoId, videoTypeId });

  const [micDeniedError, setMicDeniedError] = useState<string | null>(null);
  const [isIntermediateMode, setIsIntermediateMode] = useState(false);
  const prevStreamingRef = useRef(false);
  const lastStreamEndWasAbortRef = useRef(false);


  const handleStopReply = () => {
    lastStreamEndWasAbortRef.current = true;
    trackAskAiStopStreaming({
      conversation_turn: useAskAiStore.getState().conversationTurn,
    });
    abortStream();
    if (isVoiceMode && isExtensionEnvironment()) {
      void messaging
        .sendToBackground(MessageAction.ASKAI_VOICE_START)
        .catch((error) => {
          console.error("AskAi voice restart after stop error", { error });
        });
    }
  };

  useEffect(() => {
    if (prevStreamingRef.current && !isStreaming) {
      if (isVoiceMode && !lastStreamEndWasAbortRef.current) {
        setIsVoiceMode(false);
      }
      lastStreamEndWasAbortRef.current = false;
    }
    prevStreamingRef.current = isStreaming;
  }, [isStreaming, isVoiceMode, setIsVoiceMode]);

  // After sidepanel reopen, persisted isVoiceMode would restore VoiceModeCard; show
  // IntermediateInput instead (compact path unchanged — isVoiceMode stays false).
  useEffect(() => {
    const convertPersistedVoiceToIntermediate = () => {
      if (useAskAiStore.getState().isVoiceMode) {
        void stopVoiceIfExtension();
        setIsVoiceMode(false);
        setIsIntermediateMode(true);
      }
    };

    if (useAskAiStore.persist.hasHydrated()) {
      convertPersistedVoiceToIntermediate();
      return;
    }

    const unsub = useAskAiStore.persist.onFinishHydration(() => {
      convertPersistedVoiceToIntermediate();
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-time on FooterInput mount after Ask AI store hydration
  }, []);

  // Ensure content-script microphone is stopped whenever we are NOT in voice mode.
  // Covers every exit path (stream end, keyboard switch, sidepanel close) and also
  // handles stale speech-service state if the component mounts already in compact mode.
  //
  // We must wait for Zustand to rehydrate the persisted isVoiceMode before sending
  // STOP. Before hydration isVoiceMode defaults to false, so an eager STOP races
  // with the ASKAI_VOICE_START that VoiceModeCard fires once it mounts (after
  // hydration restores isVoiceMode to true).
  useEffect(() => {
    if (!useAskAiStore.persist.hasHydrated()) {
      const unsub = useAskAiStore.persist.onFinishHydration(() => {
        if (!useAskAiStore.getState().isVoiceMode) {
          void stopVoiceIfExtension();
        }
      });
      return unsub;
    }
    if (!isVoiceMode) {
      void stopVoiceIfExtension();
    }
    return undefined;
  }, [isVoiceMode]);

  // NOTE: Removed the useEffect that called setIsVoiceMode(false) when
  // inputValue had content — STT transcript updates also set inputValue,
  // which caused the VoiceModeCard to immediately switch to CompactInput
  // after every recognised word.

  const handleVoiceClick = async () => {
    console.log("[FooterInput] 🎤 handleVoiceClick called");
    setMicDeniedError(null);

    try {
      if (isExtensionEnvironment()) {
        const response = await messaging.sendToBackground<
          void,
          { granted: boolean; errorMessage?: string }
        >(MessageAction.REQUEST_MIC_PERMISSION);

        if (response?.granted) {
          setHasMicPermission(true);
          setIsVoiceMode(true);
          setIsIntermediateMode(false);
          return;
        }

        await stopVoiceIfExtension();
        setHasMicPermission(false);
        // Set local error before isVoiceMode so VoiceModeCard's first paint sees initialError
        // (Zustand can re-render before React applies batched useState if order is reversed).
        setMicDeniedError("Error occurred. Please try again.");
        setIsIntermediateMode(false);
        setIsVoiceMode(true);
        return;
      }

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setHasMicPermission(false);
        setMicDeniedError("Microphone is not supported in this browser.");
        setIsIntermediateMode(false);
        setIsVoiceMode(true);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => {
        track.stop();
      });

      setHasMicPermission(true);
      setIsVoiceMode(true);
      setIsIntermediateMode(false);
    } catch (error) {
      console.error("AskAi microphone permission error", { error });
      await stopVoiceIfExtension();
      setHasMicPermission(false);
      setMicDeniedError(
        "Something went wrong while requesting microphone access. Please try again.",
      );
      setIsIntermediateMode(false);
      setIsVoiceMode(true);
    }
  };

  const handleCompactMicClick = () => {
    setIsIntermediateMode(true);
  };

  const handleVoiceModeStop = async () => {
    console.log("[FooterInput] 🛑 handleVoiceModeStop called");
    await stopVoiceIfExtension();
    setInputValueForVideo(videoId, "");
    setIsVoiceMode(false);
    setIsIntermediateMode(true);
    setMicDeniedError(null);
  };

  const handleVoiceModeSwitchToKeyboard = async () => {
    await stopVoiceIfExtension();
    setIsVoiceMode(false);
    setIsIntermediateMode(false);
  };

  const captureScreenshot = async (): Promise<{
    dataUrl?: string;
    time?: number | null;
  }> => {
    try {
      if (!isExtensionEnvironment() || !chrome.storage?.local) {
        return {};
      }

      const captureResult = await messaging.sendToBackground<
        void,
        { captured?: boolean; time?: number | null }
      >(MessageAction.ASKAI_CAPTURE_SCREENSHOT);

      if (!captureResult?.captured) {
        return { time: captureResult?.time };
      }

      let stored: string | undefined;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const result = await chrome.storage.local.get(StorageKey.ASKAI_SCREENSHOT);
        const candidate = result[StorageKey.ASKAI_SCREENSHOT] as
          | string
          | undefined;
        if (candidate) {
          stored = candidate;
          break;
        }
        await new Promise((resolve) => {
          setTimeout(resolve, 120);
        });
      }

      await chrome.storage.local.remove([
        StorageKey.ASKAI_SCREENSHOT,
        StorageKey.ASKAI_SCREENSHOT_TIME,
      ]);

      if (stored) {
        setLastScreenshot({
          dataUrl: stored,
          time: captureResult.time ?? null,
        });
        return { dataUrl: stored, time: captureResult.time };
      }

      return { time: captureResult.time };
    } catch (error) {
      console.error("AskAi screenshot fetch error", { error });
      return {};
    }
  };

  const handleSend = async () => {
    const trimmedValue = inputValue.trim();

    if (!trimmedValue) {
      return;
    }

    let { dataUrl: screenshot, time: screenshotTime } =
      await captureScreenshot();

    if (!screenshot && screenshotTime != null) {
      const last = useAskAiStore.getState().lastScreenshot;
      if (last?.time === screenshotTime) {
        screenshot = last.dataUrl;
      }
    }

    console.log("askAiSend", {
      inputValue: trimmedValue,
      hasScreenshot: Boolean(screenshot),
      screenshotTime,
    });

    await stopVoiceIfExtension();
    setIsIntermediateMode(false);
    if (!isVoiceMode) {
      setIsVoiceMode(false);
    }

    await sendMessage(trimmedValue, screenshot, screenshotTime);
  };

  console.log("[FooterInput] 🔄 Render", { isVoiceMode, isIntermediateMode, inputValueLength: inputValue.trim().length });

  if (isVoiceMode) {
    return (
      <VoiceModeCard
        videoId={videoId}
        onStop={handleVoiceModeStop}
        initialError={micDeniedError}
        onSend={handleSend}
        isAwaitingAssistant={isStreaming}
        onStopReply={handleStopReply}
        onSwitchToKeyboard={handleVoiceModeSwitchToKeyboard}
      />
    );
  }

  if (isIntermediateMode) {
    return (
      <IntermediateInput
        onSelectKeyboard={() => {
          setIsIntermediateMode(false);
        }}
        onSelectMic={handleVoiceClick}
      />
    );
  }

  return (
    <CompactInput
      containerClassName={`border-t border-[#3A3A46] px-3 pb-3 pt-3 ${styles.footerContainer}`}
      value={inputValue}
      onChange={(value) => {
        setInputValueForVideo(videoId, value);
      }}
      onClickMic={handleCompactMicClick}
      onClickSend={handleSend}
      isAwaitingAssistant={isStreaming}
      onStopReply={handleStopReply}
    />
  );
};

export default FooterInput;

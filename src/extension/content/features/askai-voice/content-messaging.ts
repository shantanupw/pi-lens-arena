import { messaging } from "@/shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants";
import {
  AskAiSpeechRecognitionState,
  AskAiSpeechToTextCallbacks,
  AskAiSpeechToTextService,
} from "../../services/askai-speech-to-text.service";

let askAiSpeechService: AskAiSpeechToTextService | null = null;

const ensureAskAiSpeechService = (): AskAiSpeechToTextService => {
  if (!askAiSpeechService || askAiSpeechService.isServiceDisposed()) {
    askAiSpeechService = new AskAiSpeechToTextService();
  }
  return askAiSpeechService;
};

const registerMicPermissionHandler = (): void => {
  messaging.on(MessageAction.REQUEST_MIC_PERMISSION, async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return {
          granted: false,
          errorMessage: "Microphone is not supported in this browser.",
        };
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => {
        track.stop();
      });

      return {
        granted: true,
      };
    } catch (error) {
      console.error("[Content] AskAi microphone permission error", { error });

      let errorMessage =
        "Microphone access was denied. Please check your browser settings for youtube.com.";

      if (error && typeof error === "object") {
        const errorName = (error as Error).name;

        if (errorName === "NotAllowedError" || errorName === "PermissionDeniedError") {
          alert(
            "Microphone access is required to record the audio. Please enable  Microphone access from your browser settings and try again.",
          );
          errorMessage =
            "Microphone access was denied for YouTube. Please allow microphone in your browser site settings for youtube.com.";
        } else if (errorName === "NotFoundError" || errorName === "DevicesNotFoundError") {
          errorMessage =
            "No microphone was found. Please connect a microphone and try again.";
        }
      }

      return {
        granted: false,
        errorMessage,
      };
    }
  });
};

const registerVoiceStartHandler = (): void => {
  messaging.on(MessageAction.ASKAI_VOICE_START, async () => {
    try {
      // Force-stop any leftover recognition so a fresh session always starts.
      // This prevents silent no-ops when a stale service still has
      // isRecognizing === true (e.g. fast sidepanel close/reopen).
      if (askAiSpeechService) {
        try {
          await askAiSpeechService.stopRecognition();
          askAiSpeechService.dispose();
        } catch { /* best-effort cleanup */ }
        askAiSpeechService = null;
      }

      const service = ensureAskAiSpeechService();

      const callbacks: AskAiSpeechToTextCallbacks = {
        onTranscriptUpdate: (transcript, isFinal) => {
          console.log("[Content][AskAi Voice] 📤 Sending transcript to background", {
            transcript: transcript.slice(0, 80),
            isFinal,
          });
          messaging
            .sendToBackground(MessageAction.ASKAI_VOICE_TRANSCRIPT_UPDATE, {
              transcript,
              isFinal,
            })
            .catch((error) => {
              console.log("[Content][AskAi STT] Error sending transcript update", {
                error,
              });
            });
        },
        onStateChange: (state: AskAiSpeechRecognitionState) => {
          console.log("[Content][AskAi Voice] 🔄 State changed:", state);
          if (state === AskAiSpeechRecognitionState.ERROR) {
            return;
          }
        },
        onError: (errorMessage: string) => {
          console.log("[Content][AskAi Voice] ❌ Error:", errorMessage);
          messaging
            .sendToBackground(MessageAction.ASKAI_VOICE_ERROR, {
              error: errorMessage,
            })
            .catch((error) => {
              console.log("[Content][AskAi STT] Error sending STT error", {
                error,
              });
            });
        },
      };

      await service.startContinuousRecognition(callbacks);

      return { started: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error ?? "Unknown error");
      console.error("[Content][AskAi STT] Failed to start", { error });
      return { started: false, error: errorMessage };
    }
  });
};

const registerVoiceStopHandler = (): void => {
  messaging.on(MessageAction.ASKAI_VOICE_STOP, async () => {
    if (!askAiSpeechService) {
      return { transcript: "" };
    }

    try {
      const finalTranscript = await askAiSpeechService.stopRecognition();
      askAiSpeechService.dispose();
      askAiSpeechService = null;

      return { transcript: finalTranscript };
    } catch (error) {
      console.error("[Content][AskAi STT] Failed to stop", { error });
      // Ensure the service is always disposed so the mic is released.
      try {
        askAiSpeechService?.dispose();
      } catch { /* best-effort */ }
      askAiSpeechService = null;
      return { transcript: "" };
    }
  });
};

export const registerAskAiVoiceHandlers = (): void => {
  registerMicPermissionHandler();
  registerVoiceStartHandler();
  registerVoiceStopHandler();
};

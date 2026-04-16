// @ts-ignore - Azure Speech SDK
import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";

import { ASKAI_SPEECH_CONFIG } from "../constants/askaiSpeech";

export enum AskAiSpeechRecognitionState {
  IDLE = "idle",
  INITIALIZING = "initializing",
  LISTENING = "listening",
  PROCESSING = "processing",
  ERROR = "error",
  STOPPED = "stopped",
}

export interface AskAiSpeechToTextCallbacks {
  onTranscriptUpdate: (transcript: string, isFinal: boolean) => void;
  onStateChange: (state: AskAiSpeechRecognitionState) => void;
  onError: (error: string) => void;
}

export class AskAiSpeechToTextService {
  private speechConfig: SpeechSDK.SpeechConfig | null = null;
  private speechRecognizer: SpeechSDK.SpeechRecognizer | null = null;
  private isInitialized = false;
  private isRecognizing = false;
  private isStarting = false;
  private isDisposed = false;
  private callbacks: AskAiSpeechToTextCallbacks | null = null;

  private currentTranscript = "";
  private interimText = "";

  constructor() {
    this.init();
  }

  private init(): void {
    try {
      this.speechConfig = SpeechSDK.SpeechConfig.fromSubscription(
        ASKAI_SPEECH_CONFIG.SPEECH_KEY,
        ASKAI_SPEECH_CONFIG.SPEECH_REGION
      );

      if (this.speechConfig) {
        this.speechConfig.speechRecognitionLanguage =
          ASKAI_SPEECH_CONFIG.SPEECH_RECOGNITION_LANGUAGE;
        this.isInitialized = true;
      }
    } catch (error) {
      console.error("[Content][AskAi STT] Failed to initialize service", { error });
      this.callbacks?.onError("Failed to initialize speech recognition service");
    }
  }

  private closeSpeechRecognizer(): void {
    if (this.speechRecognizer) {
      try {
        this.speechRecognizer.close();
      } catch (error) {
        console.warn("[Content][AskAi STT] Error closing recognizer", { error });
      }
      this.speechRecognizer = null;
    }
  }

  public async startContinuousRecognition(
    callbacks: AskAiSpeechToTextCallbacks
  ): Promise<void> {
    if (this.isDisposed) {
      console.warn("[Content][AskAi STT] Start called on disposed service");
      return;
    }

    if (!this.isInitialized || !this.speechConfig) {
      callbacks.onError("Speech recognition service not initialized");
      return;
    }

    if (this.isRecognizing || this.isStarting) {
      console.warn("[Content][AskAi STT] Recognition already in progress or starting");
      return;
    }

    this.isStarting = true;
    this.callbacks = callbacks;

    try {
      callbacks.onStateChange(AskAiSpeechRecognitionState.INITIALIZING);

      this.currentTranscript = "";
      this.interimText = "";

      const audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();

      if (this.isDisposed) {
        console.warn("[Content][AskAi STT] Service disposed during initialization");
        return;
      }

      this.speechRecognizer = new SpeechSDK.SpeechRecognizer(this.speechConfig, audioConfig);

      this.setupEventHandlers();

      if (this.isDisposed || !this.speechRecognizer) {
        console.warn("[Content][AskAi STT] Service disposed before starting recognition");
        return;
      }

      await new Promise<void>((resolve, reject) => {
        if (!this.speechRecognizer || this.isDisposed) {
          resolve();
          return;
        }
        this.speechRecognizer.startContinuousRecognitionAsync(
          () => {
            if (!this.isDisposed) {
              this.isRecognizing = true;
              callbacks.onStateChange(AskAiSpeechRecognitionState.LISTENING);
            }
            resolve();
          },
          (error: any) => {
            if (!this.isDisposed) {
              console.error("[Content][AskAi STT] Failed to start recognition", { error });
              callbacks.onError(`Failed to start recognition: ${error}`);
            }
            reject(error);
          }
        );
      });
    } catch (error) {
      if (!this.isDisposed) {
        console.error("[Content][AskAi STT] Recognition error", { error });
        callbacks.onError(`Recognition error: ${error}`);
        callbacks.onStateChange(AskAiSpeechRecognitionState.ERROR);
      }
    } finally {
      this.isStarting = false;
    }
  }

  public async stopRecognition(): Promise<string> {
    const finalTranscript = this.currentTranscript.trim();

    if (this.isStarting) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    if (this.speechRecognizer && this.isRecognizing && !this.isDisposed) {
      try {
        await new Promise<void>((resolve) => {
          if (!this.speechRecognizer) {
            resolve();
            return;
          }
          this.speechRecognizer.stopContinuousRecognitionAsync(
            () => {
              resolve();
            },
            (error: any) => {
              if (!this.isDisposed) {
                console.error("[Content][AskAi STT] Error stopping recognition", {
                  error,
                });
              }
              resolve();
            }
          );
        });

        this.closeSpeechRecognizer();
      } catch (error) {
        console.error("[Content][AskAi STT] Error during cleanup", { error });
      }
    }

    this.isRecognizing = false;
    if (!this.isDisposed) {
      this.callbacks?.onStateChange(AskAiSpeechRecognitionState.STOPPED);
    }

    return finalTranscript;
  }

  private setupEventHandlers(): void {
    if (!this.speechRecognizer || !this.callbacks) return;

    this.speechRecognizer.recognizing = (_s: any, e: any) => {
      if (e.result.reason === SpeechSDK.ResultReason.RecognizingSpeech) {
        this.interimText = e.result.text;

        console.log("[Content][AskAi STT] 🔄 Recognizing (interim)", {
          interimText: this.interimText,
        });

        // Send only the current utterance's interim text; the sidepanel
        // handles merging with previously committed text.
        this.callbacks?.onTranscriptUpdate(this.interimText, false);
      }
    };

    this.speechRecognizer.recognized = (_s: any, e: any) => {
      if (e.result.reason === SpeechSDK.ResultReason.RecognizedSpeech && e.result.text.trim()) {
        const recognizedText = e.result.text.trim();
        this.currentTranscript += (this.currentTranscript ? " " : "") + recognizedText;
        this.interimText = "";

        console.log("[Content][AskAi STT] ✅ Recognized (final)", {
          recognizedText,
          fullTranscript: this.currentTranscript,
        });

        // Send only the newly recognized text; the sidepanel accumulates.
        this.callbacks?.onTranscriptUpdate(recognizedText, true);
      } else if (e.result.reason === SpeechSDK.ResultReason.NoMatch) {
        console.log("[Content][AskAi STT] No speech recognized");
      }
    };

    this.speechRecognizer.canceled = (_s: any, e: any) => {
      console.log("[Content][AskAi STT] ⚠️ Recognition canceled", {
        reason: e.reason,
        isError: e.reason === SpeechSDK.CancellationReason.Error,
      });
      if (e.reason === SpeechSDK.CancellationReason.Error) {
        const details = SpeechSDK.CancellationDetails.fromResult(e.result);
        console.error("[Content][AskAi STT] Cancellation error details", {
          errorCode: details.ErrorCode,
          errorDetails: details.errorDetails,
        });

        this.callbacks?.onError(`Recognition error: ${details.errorDetails}`);
        this.callbacks?.onStateChange(AskAiSpeechRecognitionState.ERROR);
      } else {
        this.callbacks?.onStateChange(AskAiSpeechRecognitionState.STOPPED);
      }

      this.isRecognizing = false;
    };

    this.speechRecognizer.sessionStarted = (_s: any, _e: any) => {
      console.log("[Content][AskAi STT] 🟢 Session started");
      this.callbacks?.onStateChange(AskAiSpeechRecognitionState.LISTENING);
    };

    this.speechRecognizer.sessionStopped = (_s: any, _e: any) => {
      console.log("[Content][AskAi STT] 🔴 Session stopped");
      this.callbacks?.onStateChange(AskAiSpeechRecognitionState.STOPPED);
      this.isRecognizing = false;
    };
  }

  public getCurrentTranscript(): string {
    return this.currentTranscript;
  }

  public dispose(): void {
    this.isDisposed = true;

    this.closeSpeechRecognizer();

    this.isRecognizing = false;
    this.isStarting = false;
    this.callbacks = null;
    this.currentTranscript = "";
    this.interimText = "";
  }

  public isServiceDisposed(): boolean {
    return this.isDisposed;
  }
}


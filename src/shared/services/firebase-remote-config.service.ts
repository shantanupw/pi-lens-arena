import {
  getRemoteConfig,
  fetchAndActivate,
  getValue,
} from "firebase/remote-config";
import { getFirebaseApp } from "@/shared/lib/firebase.lib";

const REMOTE_CONFIG_MIN_FETCH_INTERVAL_MS = 1500;
const DEFAULT_CONFIG_KEY = "pi_lens_web_experiment";
export const PI_LENS_ASK_AI_ONBOARDING_MSG_KEY = "pi_lens_ask_ai_onboarding_msg";
export const PI_LENS_WEB_ASK_AI_TOGGLE_KEY = "pi_lens_web_ask_ai_toggle";
export const PI_LENS_WEB_ASK_AI_TOGGLE_STAGE_KEY =
  "pi_lens_web_ask_ai_toggle_stage";
export const PI_LENS_WEB_ASK_AI_REPEAT_NUDGE_KEY = "pi_lens_web_ask_ai_repeat_nudge";
export const PI_LENS_WEB_ADDITIONAL_CONFIG_KEY = "pi_lens_web_additional_config";

function getAskAiToggleKey(): string {
  const env = process.env.PUBLIC_ENV ?? "development";
  const useStageKey = ["development", "staging", "system"].includes(env);
  return useStageKey
    ? PI_LENS_WEB_ASK_AI_TOGGLE_STAGE_KEY
    : PI_LENS_WEB_ASK_AI_TOGGLE_KEY;
}

type PiLensRemoteConfig = {
  key: string;
  raw: string;
  parsed: unknown;
  askAiOnboardingMessageTemplate: string;
  askAiEnabled: boolean;
  /** Delay in seconds before showing the "Stuck anywhere?" coachmark after intro dismissal. */
  askAiRepeatNudgeShowAfterIntroDelaySec: number | null;
  /**
   * Max times to show the STT "edit text" nudge (from `pi_lens_web_additional_config` JSON).
   * `null` when missing or invalid — feature disabled.
   */
  sttEditTextNudgeCount: number | null;
};

let firebaseRemoteConfigInitPromise: Promise<PiLensRemoteConfig> | null = null;

const createRemoteConfigInitPromise = (): Promise<PiLensRemoteConfig> => {
  if (typeof window === "undefined") {
    console.log("firebaseRemoteConfigInitStatus", {
      success: false,
      error: "window is not defined",
    });

    return Promise.resolve({
      key: DEFAULT_CONFIG_KEY,
      raw: "",
      parsed: null,
      askAiOnboardingMessageTemplate: "",
      askAiEnabled: true,
      askAiRepeatNudgeShowAfterIntroDelaySec: null,
      sttEditTextNudgeCount: null,
    });
  }

  const app = getFirebaseApp();
  const remoteConfig = getRemoteConfig(app);

  remoteConfig.settings.minimumFetchIntervalMillis =
    REMOTE_CONFIG_MIN_FETCH_INTERVAL_MS;

  const getValueFromFirebase = (key: string): string => {
    console.log("remoteConfig", remoteConfig);
    const raw = getValue(remoteConfig, key).asString();
    console.log("firebaseRemoteConfigValue", { key, raw });
    return raw;
  };

  return fetchAndActivate(remoteConfig)
    .then(async () => {
      console.log("firebaseRemoteConfigInitStatus", {
        success: true,
        source: "fetchAndActivate",
      });

      try {
        const rawConfig = getValueFromFirebase(DEFAULT_CONFIG_KEY);
        const askAiOnboardingMessageTemplate = getValueFromFirebase(
          PI_LENS_ASK_AI_ONBOARDING_MSG_KEY,
        );
        const askAiToggleRaw = getValueFromFirebase(getAskAiToggleKey());
        // Default to true (enabled) when key is missing or empty
        const askAiEnabled =
          askAiToggleRaw === "" ? true : askAiToggleRaw !== "false";

        const repeatNudgeRaw = getValueFromFirebase(
          PI_LENS_WEB_ASK_AI_REPEAT_NUDGE_KEY,
        );
        let askAiRepeatNudgeShowAfterIntroDelaySec: number | null = null;
        try {
          const repeatNudgeParsed = repeatNudgeRaw
            ? JSON.parse(repeatNudgeRaw)
            : null;
          if (
            repeatNudgeParsed &&
            typeof repeatNudgeParsed.showAfterIntroDelay === "number" &&
            Number.isFinite(repeatNudgeParsed.showAfterIntroDelay)
          ) {
            askAiRepeatNudgeShowAfterIntroDelaySec =
              repeatNudgeParsed.showAfterIntroDelay;
          }
        } catch {
          // Invalid JSON – fall back to null
        }

        const additionalConfigRaw = getValueFromFirebase(
          PI_LENS_WEB_ADDITIONAL_CONFIG_KEY,
        );
        let sttEditTextNudgeCount: number | null = null;
        try {
          const additionalParsed = additionalConfigRaw
            ? JSON.parse(additionalConfigRaw)
            : null;
          if (
            additionalParsed &&
            typeof additionalParsed.sttEditTextNudgeCount === "number" &&
            Number.isFinite(additionalParsed.sttEditTextNudgeCount) &&
            additionalParsed.sttEditTextNudgeCount >= 0
          ) {
            sttEditTextNudgeCount = Math.floor(
              additionalParsed.sttEditTextNudgeCount,
            );
          }
        } catch {
          // Invalid JSON – keep null
        }

        let parsedConfig: unknown = rawConfig;
        try {
          parsedConfig = JSON.parse(rawConfig);
        } catch {
          // If not JSON, keep raw string
        }

        console.log("firebaseRemoteConfigParsed", {
          key: DEFAULT_CONFIG_KEY,
          hasValue: Boolean(rawConfig),
        });

        return {
          key: DEFAULT_CONFIG_KEY,
          raw: rawConfig,
          parsed: parsedConfig,
          askAiOnboardingMessageTemplate,
          askAiEnabled,
          askAiRepeatNudgeShowAfterIntroDelaySec,
          sttEditTextNudgeCount,
        };
      } catch (error) {
        console.log("firebaseRemoteConfigReadError", {
          error: error instanceof Error ? error.message : String(error),
        });
        return {
          key: DEFAULT_CONFIG_KEY,
          raw: "",
          parsed: null,
          askAiOnboardingMessageTemplate: "",
          askAiEnabled: true,
          askAiRepeatNudgeShowAfterIntroDelaySec: null,
          sttEditTextNudgeCount: null,
        };
      }
    })
    .catch((error) => {
      console.log("firebaseRemoteConfigInitStatus", {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        key: DEFAULT_CONFIG_KEY,
        raw: "",
        parsed: null,
        askAiOnboardingMessageTemplate: "",
        askAiEnabled: true,
        askAiRepeatNudgeShowAfterIntroDelaySec: null,
        sttEditTextNudgeCount: null,
      };
    });
};

export const getPiLensRemoteConfig = async (): Promise<PiLensRemoteConfig> => {
  if (!firebaseRemoteConfigInitPromise) {
    firebaseRemoteConfigInitPromise = createRemoteConfigInitPromise();
  }

  const config = await firebaseRemoteConfigInitPromise;
  console.log("firebaseRemoteConfigResult", config);
  return config;
};

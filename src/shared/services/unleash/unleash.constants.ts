/** Unleash feature flag names (must match Unleash dashboard). */
export enum UNLEASH_FEATURE_FLAGS {
  PI_LENS_ASK_AI = "pi_lens_ask_ai",
  PI_LENS_QUIZ = "pi_lens_quiz",
}

/** Variant payload values for `pi_lens_ask_ai` (Variable-type variants). */
export const UNLEASH_VARIANTS_VALUES = {
  ASK_AI_ON: "Ask_Ai_ON",
  ASK_AI_OFF: "Ask_Ai_OFF",
} as const;

/** Minimal toggle shape from Unleash proxy (aligned with extension background). */
export type UnleashToggleLike = {
  name: string;
  enabled: boolean;
  variant?: {
    name?: string;
    enabled?: boolean;
    payload?: { type?: string; value?: string };
  };
};

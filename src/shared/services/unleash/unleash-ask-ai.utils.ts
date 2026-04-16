import {
  UNLEASH_FEATURE_FLAGS,
  UNLEASH_VARIANTS_VALUES,
  type UnleashToggleLike,
} from "./unleash.constants";

/** Shape returned by `useVariant` / proxy client for payload checks. */
export type PiLensAskAiClientVariantLike = {
  payload?: { value?: string };
};

/**
 * Combines Firebase kill-switch value from storage with Unleash `useVariant` for the sidepanel home rows.
 * Logged out: Firebase only. Logged in: Firebase AND `Ask_Ai_ON` payload (fail-closed if variant missing).
 */
export function resolvePiLensAskAiSidepanelGate(input: {
  isLoggedIn: boolean;
  firebaseAskAiEnabled: boolean;
  piLensAskAiVariant: PiLensAskAiClientVariantLike | undefined | null;
}): {
  effectiveAskAiFeatureEnabled: boolean;
  payloadValue: string | undefined;
} {
  const payloadValue = input.piLensAskAiVariant?.payload?.value;
  const unleashAskAiOn =
    payloadValue === UNLEASH_VARIANTS_VALUES.ASK_AI_ON;
  const effectiveAskAiFeatureEnabled = input.isLoggedIn
    ? input.firebaseAskAiEnabled && unleashAskAiOn
    : input.firebaseAskAiEnabled;
  return { effectiveAskAiFeatureEnabled, payloadValue };
}

/**
 * Fail-closed: only TARGET_GROUP-style payload enables Ask AI for logged-in users.
 * Missing toggle, failed fetch (empty toggles), disabled toggle, or wrong payload → false.
 */
export function isPiLensAskAiUnleashTargetGroup(
  toggles: UnleashToggleLike[] | null | undefined,
): boolean {
  if (!toggles?.length) {
    return false;
  }
  const toggle = toggles.find(
    (t) => t.name === UNLEASH_FEATURE_FLAGS.PI_LENS_ASK_AI,
  );
  if (!toggle) {
    return false;
  }
  if (!toggle.enabled) {
    return false;
  }
  return (
    toggle.variant?.payload?.value === UNLEASH_VARIANTS_VALUES.ASK_AI_ON
  );
}

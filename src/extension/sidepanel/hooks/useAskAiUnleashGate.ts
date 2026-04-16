import {
  UNLEASH_FEATURE_FLAGS,
  resolvePiLensAskAiSidepanelGate,
  useVariant,
} from "@/shared/services/unleash";
import type { SidepanelVideoEntitySnapshot } from "@/shared/utils/sidepanel-option-availability";

/**
 * Reads the `pi_lens_ask_ai` Unleash variant and combines it with the
 * Firebase kill-switch from the storage snapshot.
 *
 * - Logged out: Firebase only (Unleash skipped).
 * - Logged in: Firebase AND Unleash TARGET_GROUP payload (fail-closed).
 */
export const useAskAiUnleashGate = () => {
  const variant = useVariant(UNLEASH_FEATURE_FLAGS.PI_LENS_ASK_AI);

  const resolveAskAiEnabled = (
    snapshot: SidepanelVideoEntitySnapshot,
  ): boolean => {
    const { effectiveAskAiFeatureEnabled } =
      resolvePiLensAskAiSidepanelGate({
        isLoggedIn: snapshot.isLoggedIn,
        firebaseAskAiEnabled: snapshot.askAiFeatureEnabled,
        piLensAskAiVariant: variant,
      });
    return effectiveAskAiFeatureEnabled;
  };

  return { variant, resolveAskAiEnabled };
};

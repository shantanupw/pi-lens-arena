import { StorageKey } from "@/shared/lib/constants";

/**
 * Delay after intro dismissal before showing the "Stuck anywhere?" coachmark.
 * Used as fallback when Firebase Remote Config value is unavailable.
 */
export const STUCK_ANYWHERE_COACHMARK_DELAY_MS = 60_000;

/**
 * In-memory cache for the delay sourced from Firebase Remote Config
 * (`pi_lens_web_ask_ai_repeat_nudge.showAfterIntroDelay`).
 * `null` means no remote value has been set yet → use {@link STUCK_ANYWHERE_COACHMARK_DELAY_MS}.
 */
let remoteStuckAnywhereDelayMs: number | null = null;

/**
 * Called once after Firebase Remote Config resolves to cache the delay.
 * @param delaySec delay in **seconds** from the remote config, or `null` if absent.
 */
export const setStuckAnywhereCoachmarkDelayFromRemoteConfig = (
  delaySec: number | null,
): void => {
  remoteStuckAnywhereDelayMs =
    delaySec !== null && Number.isFinite(delaySec) ? delaySec * 1000 : null;
};

/** Returns the effective delay in ms, preferring the remote value over the hardcoded default. */
export const getStuckAnywhereCoachmarkDelayMs = (): number =>
  remoteStuckAnywhereDelayMs ?? STUCK_ANYWHERE_COACHMARK_DELAY_MS;

/** Legacy boolean key; superseded by {@link StorageKey.ASK_AI_INTRO_COACHMARK}. */
export const LEGACY_FLOATING_ICON_DROPDOWN_COACHMARK_SHOWN_KEY =
  "FLOATING_ICON_DROPDOWN_COACHMARK_SHOWN";

export type AskAiIntroCoachmarkSource =
  | "cancel"
  | "try_now"
  | "ask_ai_pill"
  | "legacy";

export interface AskAiIntroCoachmarkDismissal {
  completedAt: number;
  source: AskAiIntroCoachmarkSource;
}

const isDismissalRecord = (
  value: unknown,
): value is AskAiIntroCoachmarkDismissal => {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const o = value as Record<string, unknown>;
  return (
    typeof o.completedAt === "number" &&
    Number.isFinite(o.completedAt) &&
    typeof o.source === "string"
  );
};

/**
 * Reads Ask AI intro coachmark completion from chrome.storage.local.
 * Migrates legacy boolean key to structured record once if present.
 */
export const getAskAiIntroCoachmarkDismissal =
  async (): Promise<AskAiIntroCoachmarkDismissal | null> => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return null;
    }

    const key = StorageKey.ASK_AI_INTRO_COACHMARK;
    const result = await chrome.storage.local.get([
      key,
      LEGACY_FLOATING_ICON_DROPDOWN_COACHMARK_SHOWN_KEY,
    ]);

    const raw = result[key];
    if (isDismissalRecord(raw)) {
      return raw;
    }

    if (result[LEGACY_FLOATING_ICON_DROPDOWN_COACHMARK_SHOWN_KEY]) {
      const migrated: AskAiIntroCoachmarkDismissal = {
        completedAt: Date.now(),
        source: "legacy",
      };
      await chrome.storage.local.set({ [key]: migrated });
      await chrome.storage.local.remove(
        LEGACY_FLOATING_ICON_DROPDOWN_COACHMARK_SHOWN_KEY,
      );
      return migrated;
    }

    return null;
  };

export const persistAskAiIntroCoachmarkDismissal = async (
  source: Exclude<AskAiIntroCoachmarkSource, "legacy">,
): Promise<void> => {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return;
  }

  const existing = await getAskAiIntroCoachmarkDismissal();
  const completedAt = existing?.completedAt ?? Date.now();

  const record: AskAiIntroCoachmarkDismissal = {
    completedAt,
    source,
  };

  await chrome.storage.local.set({
    [StorageKey.ASK_AI_INTRO_COACHMARK]: record,
  });
};

const isTruthySentQueryFlag = (value: unknown): boolean => value === true;

/**
 * Whether the user has sent at least one Ask AI user message (persists in chrome.storage.local).
 */
export const getAskAiUserHasSentQuery = async (): Promise<boolean> => {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return false;
  }

  const result = await chrome.storage.local.get(
    StorageKey.ASK_AI_USER_HAS_SENT_QUERY,
  );
  return isTruthySentQueryFlag(result[StorageKey.ASK_AI_USER_HAS_SENT_QUERY]);
};

/**
 * Persists that the user has sent at least one Ask AI message. No-op if already set.
 */
export const persistAskAiUserHasSentQuery = async (): Promise<void> => {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return;
  }

  const key = StorageKey.ASK_AI_USER_HAS_SENT_QUERY;
  const existing = await chrome.storage.local.get(key);
  if (isTruthySentQueryFlag(existing[key])) {
    return;
  }

  await chrome.storage.local.set({ [key]: true });
};

const isTruthyStuckDismissedFlag = (value: unknown): boolean => value === true;

/**
 * Whether the user dismissed the "Stuck anywhere?" coachmark (Cancel or Try now).
 */
export const getAskAiStuckAnywhereCoachmarkDismissed =
  async (): Promise<boolean> => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return false;
    }

    const key = StorageKey.ASK_AI_STUCK_ANYWHERE_COACHMARK_DISMISSED;
    const result = await chrome.storage.local.get(key);
    return isTruthyStuckDismissedFlag(result[key]);
  };

/**
 * Persists that the "Stuck anywhere?" coachmark was dismissed. No-op if already set.
 */
export const persistAskAiStuckAnywhereCoachmarkDismissed =
  async (): Promise<void> => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return;
    }

    const key = StorageKey.ASK_AI_STUCK_ANYWHERE_COACHMARK_DISMISSED;
    const existing = await chrome.storage.local.get(key);
    if (isTruthyStuckDismissedFlag(existing[key])) {
      return;
    }

    await chrome.storage.local.set({ [key]: true });
  };

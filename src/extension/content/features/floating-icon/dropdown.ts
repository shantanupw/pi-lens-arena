/**
 * Dropdown menu component for floating icon
 * @deprecated this file
 */

import {
  switchLottieAnimation,
  showNotification,
  setLoadingState,
  hideNotification,
  handleFloatingIconActivity,
  startDormantTimer,
} from "./floating-icon";
import { messaging } from "@/shared/lib/messaging";
import { MessageAction, SidepanelOptionId } from "@/shared/lib/constants";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import { getExtensionUrl } from "@/shared/utils/platform.utils";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import {
  RejectionReason,
  RejectionReasonMessages,
  normalizeRejectionReason,
} from "@/shared/constants/video-rejection.constants";
import {
  getVideoState,
  getVideoType,
  getCurrentVideoId,
  mapOptionIdToTool,
  getToolAction,
} from "@/shared/utils/overlay-tracking.utils";
import {
  DropdownCoachmarkVariant,
  getDropdownCoachmarkContent,
} from "./coachmark-content";
import {
  getAskAiIntroCoachmarkDismissal,
  getAskAiStuckAnywhereCoachmarkDismissed,
  getAskAiUserHasSentQuery,
  getStuckAnywhereCoachmarkDelayMs,
  persistAskAiIntroCoachmarkDismissal,
  persistAskAiStuckAnywhereCoachmarkDismissed,
} from "@/shared/lib/ask-ai-intro-coachmark";
import { isExtensionStorageLoggedIn } from "@/shared/lib/extension-auth-status.lib";
import { getOnboardingStatus } from "@/shared/utils/storage/userStorage";
import { isAskAiFeatureEnabled, waitForAskAiFeatureToggle } from "@/shared/lib/ask-ai-kill-switch";
import { trackAskAiIntroAction, trackAskAiNudgeShown } from "@/shared/services/analytics/pi-lens-tracking";
import { pausePlayingVideoAndShowAskAiOverlayIfApplicable } from "./askai-screenshot";
import { openSidePanelFromContentScript } from "./open-side-panel-content";

export enum DropdownUiState {
  DEFAULT = "default",
  LOADING = "loading",
  DISABLED = "disabled",
  RETRY = "retry",
}

export interface DropdownOption {
  id: string;
  label: string;
  icon?: string;
  isVisible?: boolean;
  state?: DropdownUiState;
  borderColor?: string;
  backgroundColor?: string;
  textColor?: string;
  entityKey?: string;
}

// Store click handlers to allow removal
// Note: For disabled buttons, we store mousedown handlers instead of click handlers
const clickHandlers = new Map<
  string,
  (() => void) | ((e: MouseEvent) => void)
>();
const keydownHandlers = new Map<string, (e: KeyboardEvent) => void>();
const SEEKBAR_ACTION_BUTTON_ID = "pi-lens-seekbar-action-button";
const FLOATING_ICON_ID = "pi-lens-floating-icon";
let activeDropdownTrigger: HTMLElement | null = null;

const DROPDOWN_COACHMARK_ID = "pi-lens-dropdown-coachmark";
/** When true, always shows the coachmark regardless of chrome.storage (dev only). */
const DROPDOWN_COACHMARK_TEST_MODE = false;
const DROPDOWN_COACHMARK_TEST_VARIANT = DropdownCoachmarkVariant.ASK_AI_INTRO;
let dropdownCoachmarkElement: HTMLElement | null = null;
let coachmarkRafId: number | null = null;
let stuckAnywhereCoachmarkTimeoutId: number | null = null;

/**
 * Returns true when the video-entity API response includes an ASK_AI entity
 * whose state allows it to be shown in the dropdown / sidepanel.
 */
export const isAskAiVisibleInVideoEntity = async (): Promise<boolean> => {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return false;
  }
  try {
    const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
    const storedEntity = result?.CURRENT_VIDEO_ENTITY;
    const videoEntity = storedEntity?.videoEntity;
    const entities: Array<{ type?: string; state?: string }> =
      videoEntity?.data?.entities || videoEntity?.entities || [];
    const overallState: string | undefined =
      videoEntity?.data?.state || videoEntity?.state;
    const isLive: boolean =
      videoEntity?.data?.isLive || videoEntity?.isLive || false;

    if (isLive) return false;

    const normalizedOverall = overallState?.toUpperCase()?.trim();
    if (normalizedOverall === "REJECTED" || normalizedOverall === "FAILED") {
      return false;
    }

    const askAiEntity = entities.find(
      (e) => e.type?.toUpperCase()?.trim() === "ASK_AI",
    );
    if (!askAiEntity) return false;

    const s = askAiEntity.state?.toUpperCase()?.trim();
    return s !== "FAILED" && s !== "RETRY" && s !== "SKIPPED" && s !== "REJECTED";
  } catch {
    return false;
  }
};

const resolveDropdownCoachmarkVariant =
  async (): Promise<DropdownCoachmarkVariant | null> => {
    if (DROPDOWN_COACHMARK_TEST_MODE) {
      return DROPDOWN_COACHMARK_TEST_VARIANT;
    }

    const [dismissal, hasSentQuery, stuckDismissed] = await Promise.all([
      getAskAiIntroCoachmarkDismissal(),
      getAskAiUserHasSentQuery(),
      getAskAiStuckAnywhereCoachmarkDismissed(),
    ]);

    if (!dismissal) {
      return DropdownCoachmarkVariant.ASK_AI_INTRO;
    }

    if (hasSentQuery) {
      return null;
    }

    const elapsed = Date.now() - dismissal.completedAt;
    if (elapsed < getStuckAnywhereCoachmarkDelayMs()) {
      return null;
    }

    if (stuckDismissed) {
      return null;
    }

    return DropdownCoachmarkVariant.STUCK_ANYWHERE;
  };

/** Variants shown anchored to the floating icon (intro + stuck-anywhere nudge). */
const FLOATING_ICON_ASK_AI_COACHMARK_VARIANTS: ReadonlySet<DropdownCoachmarkVariant> =
  new Set([
    DropdownCoachmarkVariant.ASK_AI_INTRO,
    DropdownCoachmarkVariant.STUCK_ANYWHERE,
  ]);

const clearStuckAnywhereCoachmarkSchedule = (): void => {
  if (stuckAnywhereCoachmarkTimeoutId !== null) {
    clearTimeout(stuckAnywhereCoachmarkTimeoutId);
    stuckAnywhereCoachmarkTimeoutId = null;
  }
};

/**
 * Arms a single timeout (or immediate try) to show the "Stuck anywhere?" coachmark
 * based on intro dismissal time in storage. Survives navigation by recomputing
 * remaining delay on each content script load.
 */
async function scheduleStuckAnywhereCoachmarkFromStorage(): Promise<void> {
  if (DROPDOWN_COACHMARK_TEST_MODE) {
    return;
  }

  clearStuckAnywhereCoachmarkSchedule();

  const [dismissal, hasSentQuery, stuckDismissed] = await Promise.all([
    getAskAiIntroCoachmarkDismissal(),
    getAskAiUserHasSentQuery(),
    getAskAiStuckAnywhereCoachmarkDismissed(),
  ]);

  if (!dismissal || hasSentQuery || stuckDismissed) {
    return;
  }

  const remainingMs =
    getStuckAnywhereCoachmarkDelayMs() -
    (Date.now() - dismissal.completedAt);

  if (remainingMs <= 0) {
    void maybeShowFloatingIconAskAiCoachmark();
    return;
  }

  stuckAnywhereCoachmarkTimeoutId = window.setTimeout(() => {
    stuckAnywhereCoachmarkTimeoutId = null;
    void maybeShowFloatingIconAskAiCoachmark();
  }, remainingMs);
}

export const removeDropdownCoachmark = (): void => {
  if (coachmarkRafId !== null) {
    cancelAnimationFrame(coachmarkRafId);
    coachmarkRafId = null;
  }
  clearStuckAnywhereCoachmarkSchedule();
  if (dropdownCoachmarkElement) {
    dropdownCoachmarkElement.remove();
    dropdownCoachmarkElement = null;
  }
};

const COACHMARK_GAP = 6;
const COACHMARK_VIEWPORT_PADDING = 8;
const COACHMARK_WIDTH = 320;
const COACHMARK_BORDER = 12;
const COACHMARK_TOTAL_WIDTH = COACHMARK_WIDTH + COACHMARK_BORDER * 2;
const COACHMARK_ARROW_SIZE = 10;

/**
 * Continuously position the coachmark relative to the floating icon using
 * position: fixed and a requestAnimationFrame loop.
 */
const updateCoachmarkPosition = (
  coachmark: HTMLElement,
  anchor: HTMLElement,
): void => {
  if (!coachmark.isConnected || !anchor.isConnected) {
    removeDropdownCoachmark();
    return;
  }

  const anchorRect = anchor.getBoundingClientRect();
  if (anchorRect.width === 0 || anchorRect.height === 0) {
    coachmarkRafId = requestAnimationFrame(() =>
      updateCoachmarkPosition(coachmark, anchor),
    );
    return;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const anchorRight = anchorRect.right;
  const anchorLeft = anchorRect.left;
  const spaceRight = vw - anchorRight;
  const spaceLeft = anchorLeft;
  const neededHorizontal =
    COACHMARK_TOTAL_WIDTH + COACHMARK_GAP + COACHMARK_ARROW_SIZE + COACHMARK_VIEWPORT_PADDING;

  const openOnRight = spaceRight >= neededHorizontal || spaceRight >= spaceLeft;

  if (openOnRight) {
    coachmark.style.left = `${anchorRight + COACHMARK_GAP + COACHMARK_ARROW_SIZE}px`;
    coachmark.style.right = "auto";
    coachmark.setAttribute("data-side", "right");
  } else {
    coachmark.style.left = `${anchorLeft - COACHMARK_TOTAL_WIDTH - COACHMARK_GAP - COACHMARK_ARROW_SIZE}px`;
    coachmark.style.right = "auto";
    coachmark.setAttribute("data-side", "left");
  }

  const anchorCenterY = anchorRect.top + anchorRect.height / 2;
  const coachmarkHeight = coachmark.offsetHeight || 280;
  let top = anchorCenterY - coachmarkHeight / 2;

  if (top + coachmarkHeight + COACHMARK_VIEWPORT_PADDING > vh) {
    top = vh - coachmarkHeight - COACHMARK_VIEWPORT_PADDING;
  }
  if (top < COACHMARK_VIEWPORT_PADDING) {
    top = COACHMARK_VIEWPORT_PADDING;
  }

  coachmark.style.top = `${top}px`;

  const arrowIdealY = anchorCenterY - top;
  const arrowMin = 20;
  const arrowMax = coachmarkHeight - 20;
  const clampedArrowY = Math.max(arrowMin, Math.min(arrowMax, arrowIdealY));
  coachmark.style.setProperty("--arrow-y", `${clampedArrowY}px`);

  coachmarkRafId = requestAnimationFrame(() =>
    updateCoachmarkPosition(coachmark, anchor),
  );
};

async function maybeShowFloatingIconAskAiCoachmark(): Promise<void> {
  try {
    if (dropdownCoachmarkElement?.isConnected) {
      return;
    }

    const floatingIcon = document.getElementById(
      FLOATING_ICON_ID,
    ) as HTMLElement | null;
    if (!floatingIcon) {
      return;
    }

    const loggedIn = await isExtensionStorageLoggedIn();
    if (!loggedIn) {
      return;
    }

    const onboardingStatus = await getOnboardingStatus();
    if (onboardingStatus?.hasOnboardingData !== true) {
      return;
    }

    // Wait for Firebase Remote Config before checking the kill switch
    await waitForAskAiFeatureToggle();

    // Kill switch: suppress coachmarks when Ask AI feature is disabled
    if (!isAskAiFeatureEnabled()) {
      return;
    }

    // Gate on video-entity: only show coachmark when Ask AI is part of the API response
    if (!(await isAskAiVisibleInVideoEntity())) {
      return;
    }

    const coachmarkVariant = await resolveDropdownCoachmarkVariant();
    if (coachmarkVariant === null) {
      void scheduleStuckAnywhereCoachmarkFromStorage();
      return;
    }

    if (!FLOATING_ICON_ASK_AI_COACHMARK_VARIANTS.has(coachmarkVariant)) {
      return;
    }

    removeDropdownCoachmark();

    const coachmarkContent = getDropdownCoachmarkContent(coachmarkVariant);

    const coachmark = document.createElement("div");
    coachmark.id = DROPDOWN_COACHMARK_ID;
    coachmark.className = "pi-lens-dropdown-coachmark";

    const card = document.createElement("div");
    card.className = "pi-lens-dropdown-coachmark-card";

    const body = document.createElement("div");
    body.className = "pi-lens-dropdown-coachmark-body";
    if (!coachmarkContent.showHero) {
      body.classList.add("pi-lens-dropdown-coachmark-body-no-hero");
    }

    const title = document.createElement("div");
    title.className = "pi-lens-dropdown-coachmark-title";
    title.textContent = coachmarkContent.title;

    const description = document.createElement("div");
    description.className = "pi-lens-dropdown-coachmark-description";
    description.textContent = coachmarkContent.description;

    const dismissIntroCoachmark = async (
      source: "cancel" | "try_now",
    ): Promise<void> => {
      try {
        await persistAskAiIntroCoachmarkDismissal(source);
      } catch (error) {
        console.error(
          "[Dropdown] Failed to persist Ask AI intro coachmark dismissal:",
          error,
        );
      }
      trackAskAiIntroAction({ action: source === "cancel" ? "close" : "try_now" });
      removeDropdownCoachmark();
      void scheduleStuckAnywhereCoachmarkFromStorage();
    };

    const dismissStuckCoachmark = async (): Promise<void> => {
      try {
        await persistAskAiStuckAnywhereCoachmarkDismissed();
      } catch (error) {
        console.error(
          "[Dropdown] Failed to persist Ask AI stuck-anywhere coachmark dismissal:",
          error,
        );
      }
      removeDropdownCoachmark();
    };

    const openAskAiFromCoachmark = async (): Promise<void> => {
      try {
        const currentUrl = window.location.href;
        const videoId = getVideoIdFromUrl(currentUrl);

        pausePlayingVideoAndShowAskAiOverlayIfApplicable();

        await messaging.sendToBackground(MessageAction.OPEN_SIDE_PANEL, {
          optionId: SidepanelOptionId.ASK_AI,
          videoId,
        });

        closeDropdown();
      } catch (error) {
        console.error(
          "[Dropdown] Failed to open Ask AI from coachmark:",
          error,
        );
      }
    };

    body.appendChild(title);
    body.appendChild(description);

    if (coachmarkContent.showActions) {
      const actions = document.createElement("div");
      actions.className = "pi-lens-dropdown-coachmark-actions";

      const cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.className = "pi-lens-coachmark-button pi-lens-coachmark-button-secondary";
      cancelButton.textContent = coachmarkContent.cancelLabel || "Cancel";

      const tryNowButton = document.createElement("button");
      tryNowButton.type = "button";
      tryNowButton.className = "pi-lens-coachmark-button pi-lens-coachmark-button-primary";
      tryNowButton.textContent = coachmarkContent.primaryLabel || "Try now";

      const isStuckVariant =
        coachmarkVariant === DropdownCoachmarkVariant.STUCK_ANYWHERE;

      cancelButton.addEventListener("click", (event) => {
        event.stopPropagation();
        if (isStuckVariant) {
          trackAskAiNudgeShown({ action: "cancel" });
          void dismissStuckCoachmark();
        } else {
          void dismissIntroCoachmark("cancel");
        }
      });

      tryNowButton.addEventListener("click", async (event) => {
        event.stopPropagation();
        if (isStuckVariant) {
          trackAskAiNudgeShown({ action: "try_now" });
          await dismissStuckCoachmark();
          await openAskAiFromCoachmark();
        } else {
          await dismissIntroCoachmark("try_now");
          await openAskAiFromCoachmark();
        }
      });

      actions.appendChild(cancelButton);
      actions.appendChild(tryNowButton);
      body.appendChild(actions);
    }
    if (coachmarkContent.showHero) {
      const hero = document.createElement("div");
      hero.className = "pi-lens-dropdown-coachmark-hero";
      const heroImg = document.createElement("img");
      heroImg.className = "pi-lens-dropdown-coachmark-hero-img";
      heroImg.src = getExtensionUrl("assets/AskAiWeb.gif");
      heroImg.alt =
        "Ask AI: open the side panel, use suggested prompts, and read answers";
      hero.appendChild(heroImg);
      card.appendChild(hero);
    }
    card.appendChild(body);
    coachmark.appendChild(card);

    document.body.appendChild(coachmark);
    dropdownCoachmarkElement = coachmark;

    // Kick off the RAF-based positioning loop
    coachmarkRafId = requestAnimationFrame(() =>
      updateCoachmarkPosition(coachmark, floatingIcon),
    );
  } catch (error) {
    console.error("[Dropdown] Failed to show floating icon Ask AI coachmark:", error);
  }
}

/** Attempts to show the Ask AI intro or stuck-anywhere coachmark anchored to the floating icon. */
export const tryShowFloatingIconAskAiCoachmark = (): void => {
  void maybeShowFloatingIconAskAiCoachmark();
};

export const createDropdown = (options: DropdownOption[]): HTMLElement => {
  const dropdown = document.createElement("div");
  dropdown.id = "pi-lens-dropdown";
  dropdown.className = "pi-lens-dropdown";
  dropdown.setAttribute("role", "menu");
  dropdown.setAttribute("aria-label", "Pi Lens Menu");

  const dropdownList = document.createElement("ul");
  dropdownList.className = "pi-lens-dropdown-list";

  options.forEach((option) => {
    const listItem = document.createElement("li");
    listItem.className = "pi-lens-dropdown-item";
    listItem.setAttribute("role", "menuitem");
    listItem.setAttribute("tabindex", "0");

    // Set initial visibility
    if (option.isVisible === false) {
      listItem.style.display = "none";
      listItem.setAttribute("data-hidden", "true");
    }

    const button = document.createElement("button");
    button.className = "pi-lens-dropdown-button";
    button.setAttribute("type", "button");
    button.setAttribute("data-option-id", option.id);
    button.setAttribute("data-state", option.state || DropdownUiState.DEFAULT);
    button.setAttribute("data-entity-key", option.entityKey || "UNKNOWN");

    // Apply custom colors if provided
    if (option.borderColor) {
      button.style.borderColor = option.borderColor;
    }
    if (option.backgroundColor) {
      button.style.backgroundColor = option.backgroundColor;
    }
    if (option.textColor) {
      button.style.color = option.textColor;
    }

    if (option.icon) {
      const iconSpan = document.createElement("span");
      iconSpan.className = "pi-lens-dropdown-icon";
      iconSpan.innerHTML = option.icon;
      button.appendChild(iconSpan);
    }

    const labelSpan = document.createElement("span");
    labelSpan.className = "pi-lens-dropdown-label";
    labelSpan.textContent = option.label;
    button.appendChild(labelSpan);

    // Add loading dots if state is loading
    if (option.state === DropdownUiState.LOADING) {
      const loadingDots = document.createElement("div");
      loadingDots.className = "pi-lens-loading-dots";
      for (let i = 0; i < 3; i++) {
        const dot = document.createElement("div");
        dot.className = "pi-lens-loading-dot";
        loadingDots.appendChild(dot);
      }
      button.appendChild(loadingDots);
    }

    // Add click handlers based on state
    if (
      option.state === DropdownUiState.DISABLED ||
      option.state === DropdownUiState.RETRY
    ) {
      // For disabled options, don't set disabled=true (it prevents all events)
      // Use aria-disabled and CSS for styling instead
      button.setAttribute("aria-disabled", "true");
      button.style.pointerEvents = "auto"; // Ensure events can fire

      // Add click handler for disabled options to show notification
      // Use capture phase to intercept before outside click handler
      const disabledClickHandler = (e: MouseEvent) => {
        console.log("[Dropdown] Disabled or retry option click event fired", {
          optionId: option.id,
          target: e.target,
          currentTarget: e.currentTarget,
          state: option.state,
        });
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleDisabledOptionClick(button);
      };
      const disabledKeydownHandler = (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          console.log(
            "[Dropdown] Disabled or retry option keydown event fired",
            {
              optionId: option.id,
              key: e.key,
              state: option.state,
            },
          );
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          handleDisabledOptionClick(button);
        }
      };

      // Use click event (since button is not actually disabled=true)
      // Use capture phase to intercept before outside click handler
      button.addEventListener("click", disabledClickHandler, true);
      button.addEventListener("keydown", disabledKeydownHandler, true);

      console.log("[Dropdown] Added disabled/retry option handlers", {
        optionId: option.id,
        label: option.label,
        state: option.state,
        buttonDisabled: (button as HTMLButtonElement).disabled,
      });

      // Store handlers for cleanup
      clickHandlers.set(option.id, disabledClickHandler);
      keydownHandlers.set(option.id, disabledKeydownHandler);
    } else if (option.state !== DropdownUiState.LOADING) {
      // Add click handlers for enabled options
      const enabledClickHandler = () => {
        handleOptionClick(option.id);
      };
      const enabledKeydownHandler = (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleOptionClick(option.id);
        }
      };

      button.addEventListener("click", enabledClickHandler);
      button.addEventListener("keydown", enabledKeydownHandler);

      // Store handlers for cleanup
      clickHandlers.set(option.id, enabledClickHandler);
      keydownHandlers.set(option.id, enabledKeydownHandler);
    }

    listItem.appendChild(button);
    dropdownList.appendChild(listItem);
  });

  dropdown.appendChild(dropdownList);
  return dropdown;
};

/**
 * Handle click on disabled dropdown option
 * Shows notification with message: "${label} is not available on this video"
 * Shows loading state and keeps notification visible until clicked
 * Note: This is called from mousedown handler, so dropdown won't close automatically
 */
const handleDisabledOptionClick = async (
  button: HTMLElement,
): Promise<void> => {
  const labelElement = button.querySelector(
    ".pi-lens-dropdown-label",
  ) as HTMLElement | null;
  const label = labelElement?.textContent?.trim() || "This option";
  const optionId = button.getAttribute("data-option-id");
  const state = button.getAttribute("data-state");
  const entityKey = button.getAttribute("data-entity-key");

  console.log("[Dropdown] Disabled option click event fired", {
    optionId,
    state,
    label,
  });

  const getVideoEntityInfo = async (): Promise<{
    isLive: boolean;
    availableAfterText: string | null;
    rejectionReasons: string | string[] | null;
    entityState: string | null;
  }> => {
    try {
      const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
      const storedEntity = result?.CURRENT_VIDEO_ENTITY;

      const isLive =
        storedEntity?.videoEntity?.data?.isLive ||
        (storedEntity?.videoEntity as any)?.isLive ||
        false;

      const availableAfterRaw =
        storedEntity?.videoEntity?.data?.availableAfter ||
        (storedEntity?.videoEntity as any)?.availableAfter ||
        null;

      const rejectionReasons =
        storedEntity?.videoEntity?.data?.rejectionReasons ||
        (storedEntity?.videoEntity as any)?.rejectionReasons ||
        null;
      const entityState =
        storedEntity?.videoEntity?.data?.entities?.find(
          (entity: any) => entity.type === entityKey,
        )?.state || null;

      if (!availableAfterRaw) {
        return {
          isLive,
          availableAfterText: null,
          rejectionReasons,
          entityState,
        };
      }

      const availableDate = new Date(availableAfterRaw);
      if (Number.isNaN(availableDate.getTime())) {
        return {
          isLive,
          availableAfterText: null,
          rejectionReasons,
          entityState,
        };
      }

      const now = new Date();
      const isSameDay =
        availableDate.getFullYear() === now.getFullYear() &&
        availableDate.getMonth() === now.getMonth() &&
        availableDate.getDate() === now.getDate();

      const timeText = availableDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      if (isSameDay) {
        return {
          isLive,
          availableAfterText: `at ${timeText}`,
          rejectionReasons,
          entityState,
        };
      }

      const dateText = availableDate.toLocaleDateString([], {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      return {
        isLive,
        availableAfterText: `on ${dateText} at ${timeText}`,
        entityState,
        rejectionReasons,
      };
    } catch (error) {
      console.error(
        "[Dropdown] Failed to read video entity from storage:",
        error,
      );
      return {
        isLive: false,
        availableAfterText: null,
        entityState: null,
        rejectionReasons: null,
      };
    }
  };

  let message: string;
  const { isLive, availableAfterText, rejectionReasons, entityState } =
    await getVideoEntityInfo();

  if (entityState === "RETRY" && rejectionReasons) {
    // If state is retry, show the specific rejection reason if available
    if (
      typeof rejectionReasons === "string" &&
      !Object.values(RejectionReason).includes(
        rejectionReasons as RejectionReason,
      )
    ) {
      // It's a custom string from backend (like "Content is being generated...")
      message = rejectionReasons;
    } else {
      // Normalize and get mapping (e.g. "SHORT_VIDEO" -> "This video is too short...")
      const normalized = normalizeRejectionReason(rejectionReasons);
      message =
        RejectionReasonMessages[normalized] ||
        `${label} is temporarily unavailable`;
    }
  } else if (optionId === SidepanelOptionId.PYQS) {
    message = `${label} are not available on this video`;
  } else if (optionId === SidepanelOptionId.POLLS) {
    // Keep original message for Polls
    message = `${label} is not available on this video`;
  } else {
    // New message for Quiz and other options
    if (availableAfterText) {
      message = `Will be available on this live video ${availableAfterText}. Try a recorded video for now.`;
    } else if (isLive) {
      message =
        "Will be available on this live video soon. Try a recorded video for now.";
    } else {
      message = `${label} is not available on this video`;
    }
  }

  console.log(
    "[Dropdown] Disabled/retry option clicked, showing notification and loading state",
    {
      label,
      message,
      state,
      buttonId: button.getAttribute("data-option-id"),
    },
  );

  // Show loading state (circle-1)
  await setLoadingState(true);

  // Show notification without auto-hide (for debugging - stays until clicked)
  // When notification is clicked, it will switch to circle-2 (active state) and hide
  await showNotification(
    message,
    1000 * 3, // Duration
    async () => {
      // On notification click: switch to circle-2 (active state) and hide notification
      console.log(
        "[Dropdown] Notification clicked, switching to active state (circle-2)",
      );
      await setLoadingState(false);
      await hideNotification();
    },
    undefined,
    undefined,
  );

  // Don't close dropdown - let user see the notification
};

const handleOptionClick = async (optionId: string): Promise<void> => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  const button = dropdown?.querySelector(
    `.pi-lens-dropdown-button[data-option-id="${optionId}"]`,
  ) as HTMLElement | null;

  const state = button?.getAttribute("data-state");

  if (state === DropdownUiState.LOADING || state === DropdownUiState.DISABLED) {
    console.log("Dropdown option click ignored due to state", {
      optionId,
      state,
    });
    return;
  }

  if (optionId === SidepanelOptionId.ASK_AI) {
    try {
      await persistAskAiIntroCoachmarkDismissal("ask_ai_pill");
    } catch (error) {
      console.error(
        "[Dropdown] Failed to persist Ask AI intro coachmark dismissal:",
        error,
      );
    }
    removeDropdownCoachmark();
    void scheduleStuckAnywhereCoachmarkFromStorage();
  }

  console.log("Dropdown option clicked:", optionId);
  closeDropdown();

  // For resources and polls options, get videoId from current YouTube page URL
  let videoId: string | null = null;
  if (
    optionId === SidepanelOptionId.RESOURCES ||
    optionId === SidepanelOptionId.POLLS
  ) {
    const currentUrl = window.location.href;
    videoId = getVideoIdFromUrl(currentUrl);
    console.log("Extracted videoId from current page:", {
      videoId,
      currentUrl,
      optionId,
    });
  }

  console.log("Sending openSidePanel message to background...", {
    optionId,
    videoId,
  });
  openSidePanelFromContentScript({ optionId, videoId });

  // After open is dispatched (gesture-safe), run analytics
  void (async () => {
    try {
      const videoState = getVideoState();
      const gaVideoId = getCurrentVideoId();
      const videoType = await getVideoType(gaVideoId || undefined);
      const tool = mapOptionIdToTool(optionId);
      const action = getToolAction(optionId);

      if (tool) {
        const params: Record<string, string> = {
          video_state: videoState,
          tool,
          action,
        };

        if (gaVideoId) {
          params.videoid = gaVideoId;
        }

        if (videoType) {
          params.video_type = videoType;
        }

        await trackGaEvent(GAEventName.PI_LENS_OVERLAY_TOOL_CLICK, params);
      }
    } catch (error) {
      console.error("[Dropdown] ❌ Error tracking overlay tool click:", error);
    }
  })();

  // Open side panel when any option is clicked
  try {
    if (optionId === SidepanelOptionId.ASK_AI) {
      pausePlayingVideoAndShowAskAiOverlayIfApplicable();
    }

    // For resources and polls options, get videoId from current YouTube page URL
    let videoId: string | null = null;
    if (
      optionId === SidepanelOptionId.RESOURCES ||
      optionId === SidepanelOptionId.POLLS
    ) {
      const currentUrl = window.location.href;
      videoId = getVideoIdFromUrl(currentUrl);
      console.log("Extracted videoId from current page:", {
        videoId,
        currentUrl,
        optionId,
      });
    }

    console.log("Sending openSidePanel message to background...", {
      optionId,
      videoId,
    });
    const result = await messaging.sendToBackground(
      MessageAction.OPEN_SIDE_PANEL,
      {
        optionId,
        videoId,
      },
    );
    console.log("Sidepanel opened successfully:", result);
  } catch (error) {
    console.log("Error opening side panel:", error);
  }
};

/**
 * Programmatically trigger a dropdown option (e.g., when poll event arrives)
 */
export const triggerDropdownOption = async (
  optionId: string,
): Promise<void> => {
  console.log("[FloatingIcon] 🎯 Opening sidepanel for option:", optionId);
  const floatingIcon = document.getElementById("pi-lens-floating-icon");
  if (!floatingIcon) {
    console.log("[FloatingIcon] ⚠️ Floating icon not found");
    return;
  }

  await handleOptionClick(optionId);
};

export const toggleDropdown = (floatingIcon: HTMLElement): void => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  const isOpen = dropdown && dropdown.classList.contains("open");

  if (isOpen) {
    closeDropdown();
  } else {
    openDropdown(floatingIcon);
  }
};

export const openDropdown = (floatingIcon: HTMLElement): void => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  if (!dropdown || !floatingIcon) {
    console.log("Dropdown or floating icon not found");
    return;
  }

  const isSeekbarTrigger = floatingIcon.id === SEEKBAR_ACTION_BUTTON_ID;

  // Wake from dormant state when opening dropdown
  if (!isSeekbarTrigger) {
    handleFloatingIconActivity();
  }

  // Clear any pending close animation timeout
  if (closeDropdownTimeout) {
    clearTimeout(closeDropdownTimeout);
    closeDropdownTimeout = null;
  }

  // Ensure icon is in the DOM and visible before calculating position
  if (!document.body.contains(floatingIcon)) {
    console.log("Floating icon not in DOM");
    return;
  }

  // Position dropdown relative to floating icon
  const iconRect = floatingIcon.getBoundingClientRect();

  // Validate icon position
  if (iconRect.width === 0 || iconRect.height === 0) {
    console.log("Icon has zero dimensions, waiting for next frame");
    requestAnimationFrame(() => openDropdown(floatingIcon));
    return;
  }

  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;

  // Reset positioning
  dropdown.style.top = "";
  dropdown.style.bottom = "";
  dropdown.style.left = "";
  dropdown.style.right = "";

  // Temporarily make visible to measure
  const wasHidden = !dropdown.classList.contains("open");
  if (wasHidden) {
    dropdown.style.visibility = "hidden";
    dropdown.style.opacity = "0";
    dropdown.style.display = "block";
  }

  dropdown.classList.add("open");

  // Get measurements after making it visible
  const dropdownRect = dropdown.getBoundingClientRect();
  const estimatedHeight = dropdownRect.height || 150; // Fallback estimate

  // Position below icon by default, or above if not enough space
  const gap = 4; // Spacing between icon and dropdown
  const opensBelow = iconRect.bottom + estimatedHeight + gap <= viewportHeight;

  // Calculate vertical position
  let opensOnRight = false;
  if (opensBelow) {
    dropdown.style.top = `${Math.max(0, iconRect.bottom + gap)}px`;
    floatingIcon.setAttribute("data-dropdown-position", "below");
  } else {
    const bottomPosition = viewportHeight - iconRect.top + gap;
    dropdown.style.bottom = `${Math.max(0, bottomPosition)}px`;
    floatingIcon.setAttribute("data-dropdown-position", "above");
  }

  // Align horizontally with icon, ensuring it stays within viewport
  const rightPosition = viewportWidth - iconRect.right;
  const leftPosition = iconRect.left;

  // Check if icon is closer to right edge or left edge
  const distanceFromRight = viewportWidth - iconRect.right;
  const distanceFromLeft = iconRect.left;
  const isIconOnRightSide = distanceFromRight < distanceFromLeft;

  // Align dropdown based on icon position
  if (isIconOnRightSide) {
    // Icon on right side - align dropdown's right edge with icon's right edge
    dropdown.style.right = `${Math.max(0, rightPosition)}px`;
    dropdown.style.left = "";
    dropdown.setAttribute("data-align", "right");
    opensOnRight = false;
  } else {
    // Icon on left side - align dropdown's left edge with icon's left edge
    dropdown.style.left = `${Math.max(0, leftPosition)}px`;
    dropdown.style.right = "";
    dropdown.setAttribute("data-align", "left");
    opensOnRight = true;
  }

  // Ensure dropdown doesn't go off-screen (adjust if needed)
  const finalRect = dropdown.getBoundingClientRect();
  if (finalRect.left < 0) {
    dropdown.style.left = "8px";
    dropdown.style.right = "";
    dropdown.setAttribute("data-align", "left");
    opensOnRight = true;
  }
  if (finalRect.right > viewportWidth) {
    dropdown.style.right = "8px";
    dropdown.style.left = "";
    dropdown.setAttribute("data-align", "right");
    opensOnRight = false;
  }
  if (finalRect.top < 0) {
    dropdown.style.top = "8px";
    dropdown.style.bottom = "";
  }
  if (finalRect.bottom > viewportHeight) {
    dropdown.style.bottom = "8px";
    dropdown.style.top = "";
  }

  // Determine position string (b-right, b-left, t-right, t-left)
  // opensOnRight = false means icon is on RIGHT side of dropdown (dropdown aligned right)
  // opensOnRight = true means icon is on LEFT side of dropdown (dropdown aligned left)
  const positionStr = opensBelow
    ? opensOnRight
      ? "b-left" // Icon on left, dropdown below
      : "b-right" // Icon on right, dropdown below
    : opensOnRight
      ? "t-left" // Icon on left, dropdown above
      : "t-right"; // Icon on right, dropdown above

  // Update all dropdown buttons with the position
  const buttons = dropdown.querySelectorAll(".pi-lens-dropdown-button");
  buttons.forEach((button) => {
    button.setAttribute("data-position", positionStr);
  });

  // Clean up temporary styles and animate in
  if (wasHidden) {
    dropdown.style.display = "";
    requestAnimationFrame(() => {
      dropdown.style.visibility = "";
      dropdown.style.opacity = "";
    });
  }

  floatingIcon.classList.add("dropdown-open");
  activeDropdownTrigger = floatingIcon;

  // Switch to circle-2.json with arrow overlay and pass the position
  if (!isSeekbarTrigger) {
    switchLottieAnimation(true, !opensBelow, false).catch((error) => {
      console.error("Error switching animation on dropdown open:", error);
    });
  }
};

export const closeDropdown = (): void => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  const floatingIcon = document.getElementById("pi-lens-floating-icon");
  const seekbarActionButton = document.getElementById(SEEKBAR_ACTION_BUTTON_ID);
  const isSeekbarTrigger =
    activeDropdownTrigger?.id === SEEKBAR_ACTION_BUTTON_ID;

  if (dropdown) {
    dropdown.classList.remove("open");

    // Clear any existing timeout
    if (closeDropdownTimeout) {
      clearTimeout(closeDropdownTimeout);
    }

    // Remove data-align after transition completes (200ms)
    closeDropdownTimeout = setTimeout(() => {
      dropdown.removeAttribute("data-align");
      closeDropdownTimeout = null;
    }, 200);
  }

  if (floatingIcon) {
    floatingIcon.classList.remove("dropdown-open");
    floatingIcon.removeAttribute("data-dropdown-position");
  }

  if (seekbarActionButton) {
    seekbarActionButton.classList.remove("dropdown-open");
    seekbarActionButton.removeAttribute("data-dropdown-position");
  }

  if (activeDropdownTrigger) {
    activeDropdownTrigger.classList.remove("dropdown-open");
    activeDropdownTrigger.removeAttribute("data-dropdown-position");
  }

  activeDropdownTrigger = null;

  // Switch to default icon (circle-2.json, no arrow)
  if (!isSeekbarTrigger) {
    switchLottieAnimation(false, false, false).catch((error) => {
      console.error("Error switching animation on dropdown close:", error);
    });
  }

  // Restart dormant timer after dropdown closes
  if (!isSeekbarTrigger) {
    startDormantTimer();
  }

  onDropdownCloseCallback?.();
};

// Store the handler reference to allow cleanup
let outsideClickHandler: ((e: MouseEvent) => void) | null = null;

// Store timeout for cleanup
let closeDropdownTimeout: ReturnType<typeof setTimeout> | null = null;

/** Optional hook after dropdown closes (e.g. apply deferred video-entity UI updates). */
let onDropdownCloseCallback: (() => void) | null = null;

export const setDropdownCloseCallback = (fn: (() => void) | null): void => {
  onDropdownCloseCallback = fn;
};

/**
 * Reorder floating icon dropdown list items to match `orderedOptionIds`.
 * Only moves existing `<li>` nodes; does not create/destroy options.
 */
export const reorderFloatingDropdownList = (
  orderedOptionIds: string[],
): void => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  const list = dropdown?.querySelector(
    ".pi-lens-dropdown-list",
  ) as HTMLElement | null;
  if (!list) {
    return;
  }

  const itemsById = new Map<string, HTMLElement>();
  list.querySelectorAll(".pi-lens-dropdown-item").forEach((node) => {
    const li = node as HTMLElement;
    const button = li.querySelector(
      ".pi-lens-dropdown-button[data-option-id]",
    ) as HTMLElement | null;
    const id = button?.getAttribute("data-option-id");
    if (id) {
      itemsById.set(id, li);
    }
  });

  for (const optionId of orderedOptionIds) {
    const li = itemsById.get(optionId);
    if (li) {
      list.appendChild(li);
    }
  }
};

export const setupOutsideClickHandler = (floatingIcon: HTMLElement): void => {
  // Remove existing handler if present
  if (outsideClickHandler) {
    document.removeEventListener("click", outsideClickHandler, true);
    outsideClickHandler = null;
  }

  const handleClickOutside = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const dropdown = document.getElementById("pi-lens-dropdown");
    const currentIcon = document.getElementById("pi-lens-floating-icon");
    const seekbarActionButton = document.getElementById(
      SEEKBAR_ACTION_BUTTON_ID,
    );

    // Only handle if icon still exists in DOM
    if (!currentIcon || !floatingIcon.isSameNode(currentIcon)) {
      return;
    }

    const coachmarkEl = document.getElementById(DROPDOWN_COACHMARK_ID);

    if (
      dropdown &&
      !floatingIcon.contains(target) &&
      !(seekbarActionButton?.contains(target) ?? false) &&
      !dropdown.contains(target) &&
      !(coachmarkEl?.contains(target) ?? false) &&
      dropdown.classList.contains("open")
    ) {
      closeDropdown();
    }

    // Coachmarks with action buttons use Cancel / Try now only (no outside-click dismiss).
    const coachmarkHasActionButtons =
      coachmarkEl?.querySelector(".pi-lens-dropdown-coachmark-actions") !==
      null;
    if (
      coachmarkEl &&
      !dropdown?.classList.contains("open") &&
      !coachmarkHasActionButtons &&
      !floatingIcon.contains(target) &&
      !(coachmarkEl.contains(target) ?? false)
    ) {
      removeDropdownCoachmark();
    }
  };

  outsideClickHandler = handleClickOutside;
  // Use capture phase to catch clicks before they bubble
  document.addEventListener("click", handleClickOutside, true);
};

export const removeOutsideClickHandler = (): void => {
  if (outsideClickHandler) {
    document.removeEventListener("click", outsideClickHandler, true);
    outsideClickHandler = null;
  }
};

/**
 * Set the visibility of a specific dropdown option
 * @param optionId - The ID of the option to update
 * @param isVisible - Whether the option should be visible
 */
export const setOptionVisibility = (
  optionId: string,
  isVisible: boolean,
): void => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  if (!dropdown) {
    console.warn("[Dropdown] setOptionVisibility - Dropdown not found", {
      optionId,
      isVisible,
    });
    return;
  }

  const button = dropdown.querySelector(
    `.pi-lens-dropdown-button[data-option-id="${optionId}"]`,
  ) as HTMLElement;
  if (!button) {
    console.warn("[Dropdown] setOptionVisibility - Option button not found", {
      optionId,
      isVisible,
    });
    return;
  }

  // Get the parent list item
  const listItem = button.closest(".pi-lens-dropdown-item") as HTMLElement;
  if (!listItem) {
    console.warn("[Dropdown] setOptionVisibility - List item not found", {
      optionId,
      isVisible,
    });
    return;
  }

  console.log("[Dropdown] setOptionVisibility - Updating option visibility", {
    optionId,
    isVisible,
  });

  // Hide or show the list item
  if (isVisible) {
    listItem.style.display = "";
    listItem.removeAttribute("data-hidden");
  } else {
    listItem.style.display = "none";
    listItem.setAttribute("data-hidden", "true");
  }
};

/**
 * Set the state of a specific dropdown option
 * @param optionId - The ID of the option to update
 * @param state - The new state ('default', 'loading', 'disabled', 'retry')
 */
export const setOptionState = (
  optionId: string,
  state: DropdownUiState,
): void => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  if (!dropdown) {
    console.warn("[Dropdown] setOptionState - Dropdown not found", {
      optionId,
      state,
    });
    return;
  }

  const button = dropdown.querySelector(
    `.pi-lens-dropdown-button[data-option-id="${optionId}"]`,
  ) as HTMLElement;
  if (!button) {
    console.warn("[Dropdown] setOptionState - Option button not found", {
      optionId,
      state,
    });
    return;
  }

  console.log("[Dropdown] setOptionState - Updating option state", {
    optionId,
    state,
    previousState: button.getAttribute("data-state"),
    buttonFound: !!button,
    hasLoadingDots: !!button.querySelector(".pi-lens-loading-dots"),
  });

  // Remove existing click handlers if they exist
  const existingClickHandler = clickHandlers.get(optionId);
  const existingKeydownHandler = keydownHandlers.get(optionId);
  if (existingClickHandler) {
    // Try removing click handler with capture (disabled handlers use this)
    try {
      button.removeEventListener("click", existingClickHandler as any, true);
    } catch (e) {
      // Ignore if not registered as click with capture
    }
    // Try removing click handler without capture (enabled handlers use this)
    try {
      button.removeEventListener("click", existingClickHandler as any);
    } catch (e) {
      // Ignore if not registered as click without capture
    }
    // Try removing mousedown handlers (legacy support)
    try {
      button.removeEventListener(
        "mousedown",
        existingClickHandler as any,
        true,
      );
    } catch (e) {
      // Ignore if not registered as mousedown with capture
    }
    try {
      button.removeEventListener("mousedown", existingClickHandler as any);
    } catch (e) {
      // Ignore if not registered as mousedown without capture
    }
    clickHandlers.delete(optionId);
  }
  if (existingKeydownHandler) {
    // Try removing with capture first (disabled handlers use this)
    try {
      button.removeEventListener("keydown", existingKeydownHandler, true);
    } catch (e) {
      // Ignore if not registered with capture
    }
    // Try removing without capture (enabled handlers use this)
    try {
      button.removeEventListener("keydown", existingKeydownHandler);
    } catch (e) {
      // Ignore if not registered without capture
    }
    keydownHandlers.delete(optionId);
  }

  // Update state attribute
  button.setAttribute("data-state", state);

  // For disabled or retry state, don't set disabled=true (it prevents all events)
  // Instead use aria-disabled and CSS classes for styling
  if (state === DropdownUiState.DISABLED || state === DropdownUiState.RETRY) {
    // Don't set disabled=true - it prevents click/mousedown events
    // Use aria-disabled for accessibility and CSS for styling
    button.setAttribute("aria-disabled", "true");
    button.style.pointerEvents = "auto"; // Ensure events can fire
    button.style.cursor = "not-allowed"; // Visual feedback
  } else {
    (button as HTMLButtonElement).disabled = false;
    button.removeAttribute("aria-disabled");
    button.style.pointerEvents = "";
    button.style.cursor = "";
  }

  // Add click handlers based on state
  if (state === DropdownUiState.DEFAULT) {
    // Add click handlers for enabled options
    const clickHandler = () => {
      handleOptionClick(optionId);
    };
    const keydownHandler = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleOptionClick(optionId);
      }
    };

    button.addEventListener("click", clickHandler);
    button.addEventListener("keydown", keydownHandler);

    // Store handlers for later removal
    clickHandlers.set(optionId, clickHandler);
    keydownHandlers.set(optionId, keydownHandler);
  } else if (
    state === DropdownUiState.DISABLED ||
    state === DropdownUiState.RETRY
  ) {
    // Add click handlers for disabled or retry options to show notification
    // Use capture phase to intercept before outside click handler
    const disabledClickHandler = (e: MouseEvent) => {
      console.log(
        "[Dropdown] Disabled/retry option click event fired (setOptionState)",
        {
          optionId,
          target: e.target,
          currentTarget: e.currentTarget,
          state,
        },
      );
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      handleDisabledOptionClick(button);
    };
    const disabledKeydownHandler = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        console.log(
          "[Dropdown] Disabled/retry option keydown event fired (setOptionState)",
          {
            optionId,
            key: e.key,
            state,
          },
        );
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleDisabledOptionClick(button);
      }
    };

    // Use click event (since button is not actually disabled=true)
    // Use capture phase to intercept before outside click handler
    button.addEventListener("click", disabledClickHandler, true);
    button.addEventListener("keydown", disabledKeydownHandler, true);

    console.log(
      "[Dropdown] Added disabled/retry option handlers (setOptionState)",
      {
        optionId,
        state,
        buttonFound: !!button,
        buttonDisabled: (button as HTMLButtonElement).disabled,
      },
    );

    // Store handlers for cleanup
    clickHandlers.set(optionId, disabledClickHandler);
    keydownHandlers.set(optionId, disabledKeydownHandler);
  }

  // Always remove loading dots first (for any state change)
  const existingDots = button.querySelectorAll(".pi-lens-loading-dots");
  existingDots.forEach((dots) => {
    dots.remove();
  });

  // Only add loading dots if state is explicitly "loading"
  if (state === DropdownUiState.LOADING) {
    const loadingDots = document.createElement("div");
    loadingDots.className = "pi-lens-loading-dots";
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("div");
      dot.className = "pi-lens-loading-dot";
      loadingDots.appendChild(dot);
    }
    button.appendChild(loadingDots);
  }
};

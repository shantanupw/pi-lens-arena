import { MessageAction, SidepanelOptionId } from "@/shared/lib/constants";
import { messaging } from "@/shared/lib/messaging";
import {
  RejectionReason,
  RejectionReasonMessages,
  normalizeRejectionReason,
} from "@/shared/constants/video-rejection.constants";
import { getExtensionUrl } from "@/shared/utils/platform.utils";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import {
  computeSidepanelOptionStates,
  getSidepanelVideoEntitySnapshot,
} from "@/shared/utils/sidepanel-option-availability";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import {
  getVideoState,
  getVideoType,
  getCurrentVideoId,
  mapOptionIdToTool,
  getToolAction,
} from "@/shared/utils/overlay-tracking.utils";

const SEEKBAR_ACTION_BUTTON_ID = "pi-lens-seekbar-action-button";
const SEEKBAR_DROPDOWN_ID = "pi-lens-seekbar-dropdown";
const SEEKBAR_TOOLTIP_ID = "pi-lens-seekbar-tooltip";

type SeekbarUiState = "default" | "loading" | "disabled" | "retry";

interface SeekbarOption {
  id: SidepanelOptionId;
  label: string;
  iconPath: string;
  entityKey: "SCHEDULE" | "RESOURCE" | "PYQ" | "QUIZ" | "ASK_AI";
}

interface OptionVisualState {
  visible: boolean;
  state: SeekbarUiState;
}

interface RowRefs {
  item: HTMLButtonElement;
  status: HTMLSpanElement;
}

const SEEKBAR_OPTIONS: SeekbarOption[] = [
  {
    id: SidepanelOptionId.ASK_AI,
    label: "Ask AI",
    iconPath: "icons/Seekbar/AskAi_Seekbar.svg",
    entityKey: "ASK_AI",
  },
  {
    id: SidepanelOptionId.RESOURCES,
    label: "Resources",
    iconPath: "icons/Seekbar/Resources_Seekbar.svg",
    entityKey: "RESOURCE",
  },
  {
    id: SidepanelOptionId.PYQS,
    label: "PYQs",
    iconPath: "icons/Seekbar/Pyq_Seekbar.svg",
    entityKey: "PYQ",
  },
  {
    id: SidepanelOptionId.QUIZ,
    label: "Quiz",
    iconPath: "icons/Seekbar/Quiz_Seekbar.svg",
    entityKey: "QUIZ",
  },
  {
    id: SidepanelOptionId.POLLS,
    label: "Polls",
    iconPath: "icons/Seekbar/Polls_Seekbar.svg",
    entityKey: "SCHEDULE",
  },
];

const defaultOptionState: Record<SidepanelOptionId, OptionVisualState> = {
  [SidepanelOptionId.ASK_AI]: { visible: false, state: "loading" },
  [SidepanelOptionId.RESOURCES]: { visible: true, state: "loading" },
  [SidepanelOptionId.PYQS]: { visible: true, state: "loading" },
  [SidepanelOptionId.QUIZ]: { visible: true, state: "loading" },
  [SidepanelOptionId.POLLS]: { visible: false, state: "loading" },
};

const optionState: Record<SidepanelOptionId, OptionVisualState> = {
  [SidepanelOptionId.ASK_AI]: {
    ...defaultOptionState[SidepanelOptionId.ASK_AI],
  },
  [SidepanelOptionId.RESOURCES]: { ...defaultOptionState.resources },
  [SidepanelOptionId.PYQS]: { ...defaultOptionState.pyqs },
  [SidepanelOptionId.QUIZ]: { ...defaultOptionState.quiz },
  [SidepanelOptionId.POLLS]: { ...defaultOptionState.polls },
};

const rowRefs = new Map<SidepanelOptionId, RowRefs>();
const optionMeta = new Map<
  SidepanelOptionId,
  {
    label: string;
    entityKey: SeekbarOption["entityKey"];
  }
>();

let outsideClickHandler: ((event: MouseEvent) => void) | null = null;

const isOpen = (): boolean => {
  const dropdown = document.getElementById(SEEKBAR_DROPDOWN_ID);
  return Boolean(dropdown?.classList.contains("open"));
};

const ensureTooltip = (): HTMLElement => {
  let tooltip = document.getElementById(SEEKBAR_TOOLTIP_ID);
  if (!tooltip) {
    tooltip = document.createElement("div");
    tooltip.id = SEEKBAR_TOOLTIP_ID;
    tooltip.className = "pi-lens-seekbar-tooltip";
    document.body.appendChild(tooltip);
  }
  return tooltip;
};

const hideTooltip = (): void => {
  const tooltip = document.getElementById(SEEKBAR_TOOLTIP_ID);
  if (!tooltip) {
    return;
  }

  tooltip.classList.remove("show");
};

const showTooltip = (anchor: HTMLElement, message: string): void => {
  const tooltip = ensureTooltip();
  tooltip.textContent = message;

  const anchorRect = anchor.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();

  let top = anchorRect.top - tooltipRect.height - 8;
  if (top < 8) {
    top = anchorRect.bottom + 8;
  }

  let left = anchorRect.left + anchorRect.width / 2 - tooltipRect.width / 2;
  if (left < 8) {
    left = 8;
  }

  const maxLeft = window.innerWidth - tooltipRect.width - 8;
  left = Math.min(left, maxLeft);

  tooltip.style.top = `${Math.round(top)}px`;
  tooltip.style.left = `${Math.round(left)}px`;
  tooltip.classList.add("show");
};

const getStoredEntityInfo = async (
  entityKey: SeekbarOption["entityKey"],
): Promise<{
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
      rejectionReasons,
      entityState,
    };
  } catch (error) {
    console.error("[SeekbarDropdown] Failed to read video entity:", error);
    return {
      isLive: false,
      availableAfterText: null,
      rejectionReasons: null,
      entityState: null,
    };
  }
};

const getDisabledMessage = async (
  optionId: SidepanelOptionId,
): Promise<string> => {
  const meta = optionMeta.get(optionId);
  if (!meta) {
    return "This option is not available on this video";
  }

  const { label, entityKey } = meta;
  const { isLive, availableAfterText, rejectionReasons, entityState } =
    await getStoredEntityInfo(entityKey);

  if (entityState === "RETRY" && rejectionReasons) {
    if (
      typeof rejectionReasons === "string" &&
      !Object.values(RejectionReason).includes(
        rejectionReasons as RejectionReason,
      )
    ) {
      return rejectionReasons;
    }

    const normalized = normalizeRejectionReason(rejectionReasons);
    return (
      RejectionReasonMessages[normalized] ||
      `${label} is temporarily unavailable`
    );
  }

  if (optionId === SidepanelOptionId.POLLS) {
    return `${label} is not available on this video`;
  }
  if (optionId === SidepanelOptionId.PYQS) {
    return `${label} are not available on this video`;
  }

  if (availableAfterText) {
    return `Will be available on this live video ${availableAfterText}. Try a recorded video for now.`;
  }

  if (isLive) {
    return "Will be available on this live video soon. Try a recorded video for now.";
  }

  return `${label} is not available on this video`;
};

const applyRowState = (optionId: SidepanelOptionId): void => {
  const refs = rowRefs.get(optionId);
  const state = optionState[optionId];

  if (!refs || !state) {
    return;
  }

  refs.item.style.display = state.visible ? "" : "none";
  refs.item.setAttribute("data-state", state.state);

  refs.status.innerHTML = "";

  if (state.state === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "pi-lens-seekbar-row-loader";
    refs.status.appendChild(spinner);
    return;
  }

  if (state.state === "disabled" || state.state === "retry") {
    const info = document.createElement("span");
    info.className = "pi-lens-seekbar-info-icon";
    info.textContent = "i";
    info.setAttribute("role", "button");
    info.setAttribute("tabindex", "0");

    const showInfoTooltip = async () => {
      const message = await getDisabledMessage(optionId);
      showTooltip(info, message);
    };

    info.addEventListener("mouseenter", () => {
      showInfoTooltip().catch((error) => {
        console.error("[SeekbarDropdown] Failed to show tooltip:", error);
      });
    });

    info.addEventListener("mouseleave", () => {
      hideTooltip();
    });

    info.addEventListener("focus", () => {
      showInfoTooltip().catch((error) => {
        console.error(
          "[SeekbarDropdown] Failed to show tooltip on focus:",
          error,
        );
      });
    });

    info.addEventListener("blur", () => {
      hideTooltip();
    });

    refs.status.appendChild(info);
  }
};

const applyAllRowStates = (): void => {
  SEEKBAR_OPTIONS.forEach((option) => {
    applyRowState(option.id);
  });
};

const openSidePanelFromSeekbar = async (
  optionId: SidepanelOptionId,
): Promise<void> => {
  try {
    const shouldIncludeVideoId =
      optionId === SidepanelOptionId.RESOURCES ||
      optionId === SidepanelOptionId.POLLS;

    const videoId = shouldIncludeVideoId
      ? getVideoIdFromUrl(window.location.href)
      : null;

    await messaging.sendToBackground(MessageAction.OPEN_SIDE_PANEL, {
      optionId,
      videoId,
    });
  } catch (error) {
    console.error("[SeekbarDropdown] Failed to open sidepanel:", error);
  }
};

const createSeekbarDropdown = (): HTMLElement => {
  const dropdown = document.createElement("div");
  dropdown.id = SEEKBAR_DROPDOWN_ID;
  dropdown.className = "pi-lens-seekbar-dropdown";
  dropdown.setAttribute("role", "menu");
  dropdown.setAttribute("aria-label", "Pi Lens Seekbar Menu");

  const list = document.createElement("div");
  list.className = "pi-lens-seekbar-dropdown-list";

  SEEKBAR_OPTIONS.forEach((option) => {
    optionMeta.set(option.id, {
      label: option.label,
      entityKey: option.entityKey,
    });

    const button = document.createElement("button");
    button.type = "button";
    button.className = "pi-lens-seekbar-dropdown-item";
    button.setAttribute("data-option-id", option.id);

    const icon = document.createElement("img");
    icon.className = "pi-lens-seekbar-dropdown-icon";
    icon.src = getExtensionUrl(option.iconPath);
    icon.alt = "";
    icon.decoding = "async";
    icon.loading = "eager";
    icon.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.className = "pi-lens-seekbar-dropdown-label";
    label.textContent = option.label;

    const status = document.createElement("span");
    status.className = "pi-lens-seekbar-item-status";

    button.appendChild(icon);
    button.appendChild(label);
    button.appendChild(status);

    button.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();

      const current = optionState[option.id];
      if (
        current.state === "loading" ||
        current.state === "disabled" ||
        current.state === "retry"
      ) {
        return;
      }

      // Track overlay tool click event from seekbar
      (async () => {
        try {
          const videoState = getVideoState();
          const videoId = getCurrentVideoId();
          const videoType = await getVideoType(videoId || undefined);
          const tool = mapOptionIdToTool(option.id);
          const action = getToolAction(option.id);

          if (tool) {
            const params: Record<string, string> = {
              video_state: videoState,
              tool,
              action,
              source: "seekbar",
            };

            if (videoId) {
              params.videoid = videoId;
            }

            if (videoType) {
              params.video_type = videoType;
            }

            await trackGaEvent(GAEventName.PI_LENS_OVERLAY_TOOL_CLICK, params);
          }
        } catch (error) {
          console.error(
            "[SeekbarDropdown] ❌ Error tracking overlay tool click:",
            error,
          );
        }
      })();

      await openSidePanelFromSeekbar(option.id);
      closeSeekbarDropdown();
    });

    list.appendChild(button);
    rowRefs.set(option.id, { item: button, status });
  });

  dropdown.appendChild(list);
  applyAllRowStates();
  return dropdown;
};

const attachOutsideClickHandler = (): void => {
  if (outsideClickHandler) {
    document.removeEventListener("click", outsideClickHandler, true);
  }

  outsideClickHandler = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    const dropdown = document.getElementById(SEEKBAR_DROPDOWN_ID);
    const trigger = document.getElementById(SEEKBAR_ACTION_BUTTON_ID);

    if (!dropdown || !trigger || !dropdown.classList.contains("open")) {
      return;
    }

    if (!dropdown.contains(target) && !trigger.contains(target)) {
      closeSeekbarDropdown();
    }
  };

  document.addEventListener("click", outsideClickHandler, true);
};

const positionDropdown = (
  trigger: HTMLElement,
  dropdown: HTMLElement,
): void => {
  const triggerRect = trigger.getBoundingClientRect();

  dropdown.style.top = "";
  dropdown.style.bottom = "";
  dropdown.style.left = "";
  dropdown.style.right = "";

  dropdown.classList.add("open");
  dropdown.style.visibility = "hidden";
  dropdown.style.opacity = "0";
  dropdown.style.display = "block";

  const dropdownRect = dropdown.getBoundingClientRect();
  const gap = 8;

  let placement: "top" | "bottom" = "top";
  let top = triggerRect.top - dropdownRect.height - gap;
  if (top < 8) {
    placement = "bottom";
    top = triggerRect.bottom + gap;
  }

  let left = triggerRect.right - dropdownRect.width;
  if (left < 8) {
    left = 8;
  }

  const maxLeft = window.innerWidth - dropdownRect.width - 8;
  left = Math.min(left, maxLeft);

  dropdown.setAttribute("data-placement", placement);
  dropdown.style.top = `${Math.round(top)}px`;
  dropdown.style.left = `${Math.round(left)}px`;

  requestAnimationFrame(() => {
    dropdown.style.visibility = "";
    dropdown.style.opacity = "";
    dropdown.style.display = "";
  });
};

export const syncSeekbarDropdownState = async (): Promise<void> => {
  try {
    const snapshot = await getSidepanelVideoEntitySnapshot();
    const computed = computeSidepanelOptionStates(snapshot);
    (Object.keys(computed) as SidepanelOptionId[]).forEach((id) => {
      optionState[id] = computed[id];
    });
    applyAllRowStates();
  } catch (error) {
    console.error("[SeekbarDropdown] Failed to sync state:", error);
  }
};

export const resetSeekbarDropdownOnLogout = (): void => {
  optionState[SidepanelOptionId.RESOURCES] = {
    visible: true,
    state: "default",
  };
  optionState[SidepanelOptionId.PYQS] = { visible: true, state: "default" };
  optionState[SidepanelOptionId.QUIZ] = { visible: true, state: "default" };
  optionState[SidepanelOptionId.POLLS] = {
    visible: optionState[SidepanelOptionId.POLLS].visible,
    state: "default",
  };
  optionState[SidepanelOptionId.ASK_AI] = {
    visible: true,
    state: "default",
  };
  applyAllRowStates();
};

export const injectSeekbarDropdown = (): void => {
  if (document.getElementById(SEEKBAR_DROPDOWN_ID)) {
    return;
  }

  const dropdown = createSeekbarDropdown();
  document.body.appendChild(dropdown);
  attachOutsideClickHandler();

  syncSeekbarDropdownState().catch((error) => {
    console.error("[SeekbarDropdown] Initial sync failed:", error);
  });
};

export const toggleSeekbarDropdown = (trigger: HTMLElement): void => {
  const dropdown = document.getElementById(
    SEEKBAR_DROPDOWN_ID,
  ) as HTMLElement | null;
  if (!dropdown) {
    return;
  }

  if (isOpen()) {
    closeSeekbarDropdown();
    return;
  }

  // Track seekbar icon dropdown open event
  (async () => {
    try {
      const videoState = getVideoState();
      const videoId = getCurrentVideoId();
      const videoType = await getVideoType(videoId || undefined);

      const params: Record<string, string> = {
        video_state: videoState,
      };

      if (videoId) {
        params.videoid = videoId;
      }

      if (videoType) {
        params.video_type = videoType;
      }

      await trackGaEvent(
        GAEventName.PI_LENS_SEEKBAR_ICON_DROPDOWN_OPEN,
        params,
      );
    } catch (error) {
      console.error(
        "[SeekbarDropdown] ❌ Error tracking seekbar dropdown open:",
        error,
      );
    }
  })();

  hideTooltip();
  positionDropdown(trigger, dropdown);
  trigger.classList.add("dropdown-open");
};

export const closeSeekbarDropdown = (): void => {
  const dropdown = document.getElementById(SEEKBAR_DROPDOWN_ID);
  const trigger = document.getElementById(SEEKBAR_ACTION_BUTTON_ID);

  if (dropdown) {
    dropdown.classList.remove("open");
    dropdown.removeAttribute("data-placement");
  }

  if (trigger) {
    trigger.classList.remove("dropdown-open");
  }

  hideTooltip();
};

export const removeSeekbarDropdown = (): void => {
  closeSeekbarDropdown();

  if (outsideClickHandler) {
    document.removeEventListener("click", outsideClickHandler, true);
    outsideClickHandler = null;
  }

  const dropdown = document.getElementById(SEEKBAR_DROPDOWN_ID);
  if (dropdown) {
    dropdown.remove();
  }

  const tooltip = document.getElementById(SEEKBAR_TOOLTIP_ID);
  if (tooltip) {
    tooltip.remove();
  }

  rowRefs.clear();
  optionMeta.clear();
};

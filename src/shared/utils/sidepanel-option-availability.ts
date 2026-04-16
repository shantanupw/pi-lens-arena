import { SidepanelOptionId, StorageKey } from "@/shared/lib/constants";
import { getAskAiFeatureEnabledFromStorage } from "@/shared/lib/ask-ai-kill-switch";

export type SidepanelOptionUiState =
  | "default"
  | "loading"
  | "disabled"
  | "retry";

export interface SidepanelOptionAvailability {
  visible: boolean;
  state: SidepanelOptionUiState;
}

export interface SidepanelVideoEntitySnapshot {
  isLoggedIn: boolean;
  entities: Array<{ type?: string; state?: string }>;
  overallEntityState: string | null;
  isLive: boolean;
  askAiFeatureEnabled: boolean;
}

const typeToOptionIdMap: Record<string, SidepanelOptionId> = {
  PYQ: SidepanelOptionId.PYQS,
  RESOURCE: SidepanelOptionId.RESOURCES,
  QUIZ: SidepanelOptionId.QUIZ,
  SCHEDULE: SidepanelOptionId.POLLS,
};

const mapEntityStateToUiState = (state?: string): SidepanelOptionUiState => {
  const normalizedState = state?.toUpperCase()?.trim();

  if (normalizedState === "PENDING" || normalizedState === "IN_PROCESS") {
    return "loading";
  }

  if (normalizedState === "COMPLETED") {
    return "default";
  }

  if (
    normalizedState === "FAILED" ||
    normalizedState === "SKIPPED" ||
    normalizedState === "REJECTED"
  ) {
    return "disabled";
  }

  if (normalizedState === "RETRY") {
    return "retry";
  }

  return "loading";
};

/**
 * Matches floating-icon `mapEntityStateToDropdownState` DISABLED branch for ASK_AI:
 * dropdown omits the option → sidepanel hub hides the row.
 */
const isAskAiHiddenByEntityState = (state?: string): boolean => {
  const normalizedState = state?.toUpperCase()?.trim();
  return (
    normalizedState === "FAILED" ||
    normalizedState === "RETRY" ||
    normalizedState === "SKIPPED" ||
    normalizedState === "REJECTED"
  );
};

const defaultStates = (): Record<
  SidepanelOptionId,
  SidepanelOptionAvailability
> => ({
  [SidepanelOptionId.ASK_AI]: { visible: false, state: "loading" },
  [SidepanelOptionId.RESOURCES]: { visible: true, state: "loading" },
  [SidepanelOptionId.PYQS]: { visible: true, state: "loading" },
  [SidepanelOptionId.QUIZ]: { visible: true, state: "loading" },
  [SidepanelOptionId.POLLS]: { visible: false, state: "loading" },
});

/**
 * Reads chrome.storage snapshot used by seekbar + sidepanel home (same shape).
 */
export const getSidepanelVideoEntitySnapshot =
  async (): Promise<SidepanelVideoEntitySnapshot> => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return {
        isLoggedIn: false,
        entities: [],
        overallEntityState: null,
        isLive: false,
        askAiFeatureEnabled: true,
      };
    }

    const storageResult = await chrome.storage.local.get([
      StorageKey.TOKEN_CONTEXT,
      StorageKey.USER_DETAILS,
      "CURRENT_VIDEO_ENTITY",
    ]);

    const hasTokenContext = !!storageResult[StorageKey.TOKEN_CONTEXT];
    const hasUserDetails = !!storageResult[StorageKey.USER_DETAILS];
    const isLoggedIn = hasTokenContext && hasUserDetails;

    const currentVideoEntity = storageResult.CURRENT_VIDEO_ENTITY?.videoEntity;
    const entities =
      currentVideoEntity?.data?.entities || currentVideoEntity?.entities || [];
    const overallEntityState =
      currentVideoEntity?.data?.state || currentVideoEntity?.state || null;
    const isLive =
      currentVideoEntity?.data?.isLive || currentVideoEntity?.isLive || false;

    const askAiFeatureEnabled = await getAskAiFeatureEnabledFromStorage();

    return {
      isLoggedIn,
      entities: Array.isArray(entities) ? entities : [],
      overallEntityState,
      isLive,
      askAiFeatureEnabled,
    };
  };

/**
 * Mirrors seekbar / floating dropdown option visibility for sidepanel home rows.
 * Ask AI row tracks `CURRENT_VIDEO_ENTITY` (video-entity API snapshot), same as the dropdown.
 */
export const computeSidepanelOptionStates = (
  snapshot: SidepanelVideoEntitySnapshot,
): Record<SidepanelOptionId, SidepanelOptionAvailability> => {
  const optionState = defaultStates();
  const {
    isLoggedIn,
    entities,
    overallEntityState,
    isLive,
    askAiFeatureEnabled,
  } = snapshot;

  // Kill switch: force-hide Ask AI regardless of entity state
  if (!askAiFeatureEnabled) {
    optionState[SidepanelOptionId.ASK_AI] = {
      visible: false,
      state: "default",
    };
  }

  const entitiesByType = new Map<string, { type?: string; state?: string }>();
  entities.forEach((entity) => {
    if (entity?.type) {
      const key = entity.type.toUpperCase().trim();
      entitiesByType.set(key, entity);
    }
  });

  const scheduleEntity = entitiesByType.get("SCHEDULE");
  const normalizedPollState = scheduleEntity?.state?.toUpperCase()?.trim();
  const isPollVisible =
    normalizedPollState === "IN_PROCESS" || normalizedPollState === "COMPLETED";

  const finalPollVisibility =
    overallEntityState !== "REJECTED" &&
    overallEntityState !== "FAILED" &&
    isPollVisible;

  if (!isLoggedIn) {
    optionState[SidepanelOptionId.ASK_AI] = {
      visible: askAiFeatureEnabled && !isLive,
      state: "default",
    };
    optionState[SidepanelOptionId.RESOURCES] = {
      visible: true,
      state: "default",
    };
    optionState[SidepanelOptionId.PYQS] = { visible: true, state: "default" };
    optionState[SidepanelOptionId.QUIZ] = { visible: true, state: "default" };
    optionState[SidepanelOptionId.POLLS] = {
      visible: finalPollVisibility,
      state: "default",
    };
    return optionState;
  }

  optionState[SidepanelOptionId.POLLS].visible = finalPollVisibility;

  if (overallEntityState === "REJECTED" || overallEntityState === "FAILED") {
    optionState[SidepanelOptionId.ASK_AI] = {
      visible: false,
      state: "default",
    };
    optionState[SidepanelOptionId.RESOURCES].state = "disabled";
    optionState[SidepanelOptionId.PYQS].state = "disabled";
    optionState[SidepanelOptionId.QUIZ].state = "disabled";
    optionState[SidepanelOptionId.POLLS].state = "disabled";
    optionState[SidepanelOptionId.RESOURCES].visible = true;
    optionState[SidepanelOptionId.PYQS].visible = true;
    optionState[SidepanelOptionId.QUIZ].visible = true;
    return optionState;
  }

  if (isLive) {
    optionState[SidepanelOptionId.PYQS] = {
      visible: true,
      state: "disabled",
    };
    optionState[SidepanelOptionId.QUIZ] = {
      visible: true,
      state: "disabled",
    };

    const resourceEntity = entitiesByType.get("RESOURCE");
    if (resourceEntity) {
      const normalizedResourceState =
        resourceEntity.state?.toUpperCase()?.trim() || "";

      optionState[SidepanelOptionId.RESOURCES] = {
        visible: true,
        state:
          normalizedResourceState === "PENDING"
            ? "disabled"
            : mapEntityStateToUiState(resourceEntity.state),
      };
    } else {
      optionState[SidepanelOptionId.RESOURCES] = {
        visible: true,
        state: "loading",
      };
    }

    if (scheduleEntity) {
      optionState[SidepanelOptionId.POLLS].state = mapEntityStateToUiState(
        scheduleEntity.state,
      );
    } else {
      optionState[SidepanelOptionId.POLLS].state = "loading";
    }

    optionState[SidepanelOptionId.ASK_AI] = {
      visible: false,
      state: "default",
    };

    return optionState;
  }

  Object.entries(typeToOptionIdMap).forEach(([entityType, optionId]) => {
    const entity = entitiesByType.get(entityType);

    if (!entity) {
      optionState[optionId] = {
        ...optionState[optionId],
        state: "loading",
      };
      return;
    }

    optionState[optionId] = {
      ...optionState[optionId],
      state: mapEntityStateToUiState(entity.state),
    };
  });

  optionState[SidepanelOptionId.RESOURCES].visible = true;
  optionState[SidepanelOptionId.PYQS].visible = true;
  optionState[SidepanelOptionId.QUIZ].visible = true;

  const askAiEntity = entitiesByType.get("ASK_AI");
  if (
    !askAiFeatureEnabled ||
    !askAiEntity ||
    isAskAiHiddenByEntityState(askAiEntity.state)
  ) {
    optionState[SidepanelOptionId.ASK_AI] = {
      visible: false,
      state: "default",
    };
  } else {
    optionState[SidepanelOptionId.ASK_AI] = {
      visible: true,
      state: mapEntityStateToUiState(askAiEntity.state),
    };
  }

  return optionState;
};

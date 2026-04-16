import { useCallback, useEffect, useState } from "react";
import { SidepanelOptionId, StorageKey } from "@/shared/lib/constants";
import {
  computeSidepanelOptionStates,
  getSidepanelVideoEntitySnapshot,
  type SidepanelOptionAvailability,
} from "@/shared/utils/sidepanel-option-availability";
import { useAskAiUnleashGate } from "./useAskAiUnleashGate";

const emptyStates: Record<SidepanelOptionId, SidepanelOptionAvailability> = {
  [SidepanelOptionId.ASK_AI]: { visible: false, state: "loading" },
  [SidepanelOptionId.RESOURCES]: { visible: true, state: "loading" },
  [SidepanelOptionId.PYQS]: { visible: true, state: "loading" },
  [SidepanelOptionId.QUIZ]: { visible: true, state: "loading" },
  [SidepanelOptionId.POLLS]: { visible: false, state: "loading" },
};

/**
 * Keeps "For this video" row states in sync with chrome.storage (same rules as seekbar).
 */
export const useSidepanelHomeOptionStates = () => {
  const [optionStates, setOptionStates] =
    useState<Record<SidepanelOptionId, SidepanelOptionAvailability>>(
      emptyStates,
    );

  const { variant, resolveAskAiEnabled } = useAskAiUnleashGate();

  const refresh = useCallback(async () => {
    try {
      const snapshot = await getSidepanelVideoEntitySnapshot();
      setOptionStates(
        computeSidepanelOptionStates({
          ...snapshot,
          askAiFeatureEnabled: resolveAskAiEnabled(snapshot),
        }),
      );
    } catch {
      setOptionStates(emptyStates);
    }
  }, [variant]);

  useEffect(() => {
    void refresh();

    if (
      typeof chrome === "undefined" ||
      !chrome.storage?.onChanged?.addListener
    ) {
      return undefined;
    }

    const onStorageChanged = (
      changes: { [key: string]: chrome.storage.StorageChange },
      area: string,
    ) => {
      if (
        area === "local" &&
        (changes.CURRENT_VIDEO_ENTITY ||
          changes[StorageKey.ASK_AI_FEATURE_ENABLED])
      ) {
        void refresh();
      }
    };

    chrome.storage.onChanged.addListener(onStorageChanged);
    return () => {
      chrome.storage.onChanged.removeListener(onStorageChanged);
    };
  }, [refresh]);

  return { optionStates, refresh };
};

import { create } from "zustand";
import { messaging } from "@/shared/lib/messaging";
import { MessageAction } from "@/shared/lib/constants";
import type { PiLensGlobalState } from "@/shared/types/global-state.types";

interface PiLensGlobalStateStore {
  state: PiLensGlobalState | null;
  isHydrated: boolean;
  setStateFromBackground: (state: PiLensGlobalState) => void;
}

export const usePiLensGlobalStateStore = create<PiLensGlobalStateStore>(
  (set) => ({
    state: null,
    isHydrated: false,
    setStateFromBackground: (state: PiLensGlobalState) =>
      set(() => ({
        state,
        isHydrated: true,
      })),
  }),
);

let isSyncInitialized = false;

export const setupPiLensGlobalStateSync = (): void => {
  if (isSyncInitialized) {
    return;
  }

  isSyncInitialized = true;

  // Initial hydrate from background
  messaging
    .sendToBackground<void, PiLensGlobalState | undefined>(
      MessageAction.GET_GLOBAL_STATE,
    )
    .then((state) => {
      if (state) {
        console.log("piLensGlobalStateInit", { state });
        usePiLensGlobalStateStore
          .getState()
          .setStateFromBackground(state);
      }
    })
    .catch((error) => {
      console.log("piLensGlobalStateInitError", {
        error: error instanceof Error ? error.message : String(error),
      });
    });

  // Listen for broadcasted changes from background
  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((message) => {
      if (message?.action === MessageAction.GLOBAL_STATE_CHANGED) {
        const nextState =
          (message.payload?.state ||
            message.payload) as PiLensGlobalState;

        console.log("piLensGlobalStateChanged", { state: nextState });

        usePiLensGlobalStateStore
          .getState()
          .setStateFromBackground(nextState);
      }
    });
  }
};


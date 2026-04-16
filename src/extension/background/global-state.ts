import { StorageKey, MessageAction } from "@/shared/lib/constants";
import type { PiLensGlobalState } from "@/shared/types/global-state.types";
import { messaging } from "@/shared/lib/messaging";
import { getFirebaseApp } from "@/shared/lib/firebase.lib";

const DEFAULT_GLOBAL_STATE: PiLensGlobalState = {
  firebase: {
    initialized: false,
  },
};

const getStoredGlobalState = async (): Promise<PiLensGlobalState> => {
  return new Promise((resolve) => {
    chrome.storage.local.get(StorageKey.PI_LENS_GLOBAL_STATE, (result) => {
      const stored = result[StorageKey.PI_LENS_GLOBAL_STATE] as
        | PiLensGlobalState
        | undefined;

      if (!stored) {
        console.log("[GlobalState] ⚠️ No existing state, using default");
        resolve(DEFAULT_GLOBAL_STATE);
        return;
      }

      console.log("[GlobalState] ✅ Loaded existing state", stored);
      resolve(stored);
    });
  });
};

const setStoredGlobalState = async (
  partialState: Partial<PiLensGlobalState>,
): Promise<PiLensGlobalState> => {
  const current = await getStoredGlobalState();
  const next: PiLensGlobalState = {
    ...current,
    ...partialState,
    firebase: {
      ...(current.firebase || DEFAULT_GLOBAL_STATE.firebase),
      ...(partialState.firebase || {}),
      initialized:
        partialState.firebase?.initialized ??
        current.firebase?.initialized ??
        DEFAULT_GLOBAL_STATE.firebase?.initialized ??
        false,
    },
  };

  return new Promise((resolve) => {
    chrome.storage.local.set(
      { [StorageKey.PI_LENS_GLOBAL_STATE]: next },
      () => {
        console.log("[GlobalState] 💾 State updated", next);
        resolve(next);
      },
    );
  });
};

const broadcastGlobalStateChanged = async (
  state: PiLensGlobalState,
): Promise<void> => {
  try {
    await chrome.runtime.sendMessage({
      action: MessageAction.GLOBAL_STATE_CHANGED,
      payload: {
        state,
      },
    });
  } catch (error) {
    console.log("[GlobalState] ⚠️ Error broadcasting state", error);
  }
};

export const initializeGlobalState = async (): Promise<void> => {
  try {
    const current = await getStoredGlobalState();

    if (!current.firebase?.initialized) {
      console.log("[GlobalState] 🔄 Initializing Firebase for global state");
      getFirebaseApp();

      const updated = await setStoredGlobalState({
        firebase: {
          ...(current.firebase || {}),
          initialized: true,
          lastInitializedAt: Date.now(),
        },
      });

      await broadcastGlobalStateChanged(updated);
    }
  } catch (error) {
    console.log("[GlobalState] ❌ Error initializing global state", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

export const registerGlobalStateMessageHandlers = (): void => {
  messaging.on<void, PiLensGlobalState>(MessageAction.GET_GLOBAL_STATE, async () => {
    const state = await getStoredGlobalState();
    console.log("[GlobalState] 📨 GET_GLOBAL_STATE", state);
    return state;
  });

  messaging.on<Partial<PiLensGlobalState>, PiLensGlobalState>(
    MessageAction.UPDATE_GLOBAL_STATE,
    async (message) => {
      const partial = (message.payload ||
        {}) as Partial<PiLensGlobalState>;

      const updated = await setStoredGlobalState(partial);

      await broadcastGlobalStateChanged(updated);

      console.log("[GlobalState] 📨 UPDATE_GLOBAL_STATE", {
        partial,
        updated,
      });

      return updated;
    },
  );
};


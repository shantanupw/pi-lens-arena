import { create } from "zustand";
import { getUser, isLoggedIn } from "@/shared/utils/storage.utils";
import type { User } from "@/shared/types/auth.types";

/**
 * Web UI source of truth for auth. Persistence remains localStorage / chrome.storage
 * via existing storage utils; extension bridge updates this store after sync events.
 */
export interface AuthStoreState {
  user: User | null;
  loggedIn: boolean;
  /** False until first hydrateFromStorage completes (avoid wrong first paint). */
  authHydrated: boolean;
  hydrateFromStorage: () => Promise<void>;
  clearSession: () => void;
}

export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  loggedIn: false,
  authHydrated: false,

  hydrateFromStorage: async () => {
    try {
      const authenticated = await isLoggedIn();
      const userData = authenticated ? await getUser() : null;
      set({
        loggedIn: authenticated,
        user: userData,
        authHydrated: true,
      });
    } catch {
      set({ loggedIn: false, user: null, authHydrated: true });
    }
  },

  clearSession: () => set({ user: null, loggedIn: false }),
}));

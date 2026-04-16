/**
 * Pi Lens Global State Types
 * Shared types for extension-wide cross-context state.
 */

export interface FirebaseGlobalState {
  initialized: boolean;
  lastInitializedAt?: number;
  remoteConfig?: unknown;
}

export interface PiLensGlobalState {
  firebase?: FirebaseGlobalState;
  // Future slices can be added here (e.g. user, featureFlags, settings)
}


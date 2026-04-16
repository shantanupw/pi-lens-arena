/**
 * Storage utilities - Barrel export
 * Re-exports all storage functions for backward compatibility
 */

// Base storage operations
export {
  generateUUID,
  getStorageItem,
  setStorageItem,
  removeStorageItem,
  clearStorage,
} from "./baseStorage";

// Token storage operations
export {
  setTokenContext,
  getTokenFromStorage,
  getTokenContextFromStorage,
  getAccessToken,
  getRefreshToken,
} from "./tokenStorage";

// User storage operations
export { getUser, setUser, isLoggedIn, clearAuthData, getOnboardingStatus, setOnboardingStatus } from "./userStorage";

// Path storage operations
export {
  setIntendedPath,
  getIntendedPath,
  clearIntendedPath,
} from "./pathStorage";

// ID storage operations
export { getOrCreateRandomId, getDeviceId } from "./idStorage";


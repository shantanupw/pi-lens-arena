/**
 * ID storage operations
 * Handles random ID and device ID management
 */

import { StorageKeysTypes } from "@/shared/types/auth.types";
import { getStorageItem, setStorageItem, generateUUID } from "./baseStorage";

/**
 * Get or create random ID
 */
export const getOrCreateRandomId = async (): Promise<string> => {
  let randomId = await getStorageItem<string>(StorageKeysTypes.RANDOM_ID);
  if (!randomId) {
    randomId = generateUUID();
    await setStorageItem(StorageKeysTypes.RANDOM_ID, randomId);
  }
  return randomId;
};

/**
 * Get device ID
 */
export const getDeviceId = async (): Promise<string> => {
  let deviceId = await getStorageItem<string>(StorageKeysTypes.DEVICE_ID);
  if (!deviceId) {
    deviceId = generateUUID();
    await setStorageItem(StorageKeysTypes.DEVICE_ID, deviceId);
  }
  return deviceId;
};


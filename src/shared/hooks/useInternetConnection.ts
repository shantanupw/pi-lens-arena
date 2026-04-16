import { useState, useEffect } from "react";

/**
 * Hook to check internet connectivity status
 * Uses browser's navigator.onLine API and listens to online/offline events
 *
 * @returns {boolean} isOnline - true if internet is available, false otherwise
 *
 * @example
 * ```tsx
 * const isOnline = useInternetConnection();
 *
 * if (!isOnline) {
 *   return <div>No internet connection</div>;
 * }
 * ```
 */
export const useInternetConnection = (): boolean => {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    // Initialize with current online status
    if (typeof navigator !== "undefined") {
      return navigator.onLine;
    }
    return true; // Default to true if navigator is not available
  });

  useEffect(() => {
    // Handler for online event
    const handleOnline = () => {
      console.log("[Internet] ✅ Connection restored");
      setIsOnline(true);
    };

    // Handler for offline event
    const handleOffline = () => {
      console.log("[Internet] ❌ Connection lost");
      setIsOnline(false);
    };

    // Add event listeners
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Cleanup: remove event listeners on unmount
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
};

/**
 * Hook to check internet connectivity with additional details
 *
 * @returns {object} Connection status and metadata
 *
 * @example
 * ```tsx
 * const { isOnline, wasOffline, lastOnlineTime } = useInternetConnectionDetailed();
 * ```
 */
export const useInternetConnectionDetailed = () => {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator !== "undefined") {
      return navigator.onLine;
    }
    return true;
  });

  const [wasOffline, setWasOffline] = useState<boolean>(false);
  const [lastOnlineTime, setLastOnlineTime] = useState<Date | null>(null);
  const [lastOfflineTime, setLastOfflineTime] = useState<Date | null>(null);

  useEffect(() => {
    const handleOnline = () => {
      console.log("[Internet] ✅ Connection restored");
      setIsOnline(true);
      setWasOffline(true);
      setLastOnlineTime(new Date());
    };

    const handleOffline = () => {
      console.log("[Internet] ❌ Connection lost");
      setIsOnline(false);
      setLastOfflineTime(new Date());
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Initialize last online time if currently online
    if (isOnline && !lastOnlineTime) {
      setLastOnlineTime(new Date());
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [isOnline, lastOnlineTime]);

  return {
    isOnline,
    wasOffline,
    lastOnlineTime,
    lastOfflineTime,
  };
};

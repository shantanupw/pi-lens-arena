import { useEffect, useState } from "react";
import { tokenListener } from "../utils/tokenListener";
import { getUser } from "../utils/storage/userStorage";
import { User } from "../types/auth.types";

/**
 * React hook to listen for token changes
 * Automatically subscribes/unsubscribes on mount/unmount
 */
export const useTokenListener = () => {
  const [token, setToken] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    console.log("[useTokenListener] 🚀 Hook mounted, initializing...");

    // Get initial token
    const initialToken = tokenListener.getCurrentToken();
    console.log(
      "[useTokenListener] 🔑 Initial token from getCurrentToken():",
      initialToken ? `✅ ${initialToken.substring(0, 20)}...` : "❌ null",
    );
    setToken(initialToken);

    // Subscribe to token changes
    const unsubscribe = tokenListener.subscribe((newToken) => {
      console.log(
        "[useTokenListener] 🔔 Token change notification:",
        newToken ? `✅ ${newToken.substring(0, 20)}...` : "❌ null",
      );
      setToken(newToken);
    });

    // Refresh token on mount to ensure we have latest (await initial load)
    console.log("[useTokenListener] 🔄 Calling tokenListener.refresh()...");
    tokenListener
      .refresh()
      .then((refreshedToken) => {
        console.log(
          "[useTokenListener] ✅ Token refresh completed, marking as initialized",
          refreshedToken
            ? `token preview: ${refreshedToken.substring(0, 20)}...`
            : "no token",
        );
        setToken(refreshedToken ?? null);
      })
      .catch((error) => {
        console.error(
          "[useTokenListener] ❌ Token refresh failed, proceeding with initialization:",
          error,
        );
      })
      .finally(() => {
        setIsInitialized(true);
      });

    // Cleanup subscription on unmount
    return () => {
      console.log("[useTokenListener] 🧹 Cleaning up subscription");
      unsubscribe();
    };
  }, []);

  console.log("[useTokenListener] 📊 Current state:", {
    hasToken: !!token,
    isInitialized,
    tokenPreview: token ? `${token.substring(0, 20)}...` : "null",
  });

  return { token, isInitialized };
};

/**
 * Hook to check if user is logged in (has token and user)
 * Returns object with hasToken, hasUser, and isInitialized flags
 */
export const useIsLoggedIn = (): {
  hasToken: boolean;
  hasUser: boolean;
  isInitialized: boolean;
} => {
  const { token, isInitialized } = useTokenListener();
  const [user, setUser] = useState<User | null>(null);
  const [isUserChecked, setIsUserChecked] = useState(false);
  const hasToken = !!token;

  // Fetch user when token is available and initialized
  useEffect(() => {
    const fetchUser = async () => {
      if (hasToken && isInitialized) {
        try {
          const userData = await getUser();
          console.log("[useIsLoggedIn] 👤 User fetched:", {
            hasUser: !!userData,
            userId: userData?._id,
          });
          setUser(userData);
          setIsUserChecked(true);
        } catch (error) {
          console.error("[useIsLoggedIn] ❌ Error fetching user:", error);
          setUser(null);
          setIsUserChecked(true);
        }
      } else if (!hasToken && isInitialized) {
        // No token, so no user
        setUser(null);
        setIsUserChecked(true);
      }
    };

    fetchUser();
  }, [hasToken, isInitialized]);

  // Extension UI: TOKEN_CONTEXT unchanged but `user` in chrome.storage updated (e.g. profile sync)
  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.storage?.onChanged) {
      return;
    }
    const onUserStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if (areaName !== "local" || !changes.user) return;
      void (async () => {
        try {
          const userData = await getUser();
          setUser(userData);
        } catch {
          setUser(null);
        }
        setIsUserChecked(true);
      })();
    };
    chrome.storage.onChanged.addListener(onUserStorageChange);
    return () => {
      chrome.storage.onChanged.removeListener(onUserStorageChange);
    };
  }, []);

  // Fallback: re-check user from storage when sidepanel becomes visible,
  // in case chrome.storage.onChanged was missed while panel was suspended.
  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) return;
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      void (async () => {
        try {
          const userData = await getUser();
          const freshHasUser = !!userData;
          const freshHasToken = !!(await tokenListener.refresh());
          if (freshHasToken !== hasToken || freshHasUser !== !!user) {
            setUser(userData);
            setIsUserChecked(true);
          }
        } catch {
          // ignore
        }
      })();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [hasToken, user]);

  const hasUser = !!user;
  const isFullyInitialized = isInitialized && isUserChecked;

  console.log("[useIsLoggedIn] 🎯 Login status:", {
    hasToken,
    hasUser,
    isInitialized: isFullyInitialized,
    willShowLogin: (!hasToken || !hasUser) && isFullyInitialized,
  });

  return { hasToken, hasUser, isInitialized: isFullyInitialized };
};

import {
  isPiLensAllowedOrigin,
  isSameWindowMessage,
  isValidWebToExtensionMessage,
  parseAllowedOriginsFromEnv,
  PI_LENS_EXTENSION_TO_WEB_TYPES,
  PI_LENS_WEB_TO_EXTENSION_TYPES,
  postExtensionToWebBridge,
} from "@/shared/messaging/web-extension-protocol";

const allowedOrigins = parseAllowedOriginsFromEnv(
  process.env.PUBLIC_ALLOWED_ORIGIN,
);

function isTrustedPageOrigin(origin: string): boolean {
  if (allowedOrigins.length > 0) {
    return isPiLensAllowedOrigin(origin, allowedOrigins);
  }
  return origin === window.location.origin;
}

function isCurrentOriginAllowedForSync(): boolean {
  if (allowedOrigins.length === 0) return true;
  return allowedOrigins.includes(window.location.origin);
}

// Inject a marker to indicate extension is installed
document.documentElement.setAttribute("data-pi-lens-extension", "true");

// Set global variable to indicate extension is installed
(window as any).__PI_LENS_EXTENSION_INSTALLED__ = true;

console.log("[AuthSync] 🔧 BUILD v2 — onboarding_status sync enabled");

// ── Direct deep-link detection for /redirect page ──────────────────────
// auth-sync runs at document_idle, BEFORE React hydrates. If the URL
// contains /redirect with video_id params, relay to background immediately
// so PENDING_DEEP_LINK is stored well before the 500ms redirect fires.
(() => {
  try {
    if (window.location.pathname === "/redirect") {
      const params = new URLSearchParams(window.location.search);
      const videoId = params.get("video_id");
      if (videoId) {
        const redirectionType = params.get("redirection_type") || undefined;
        console.log("[AuthSync] 🔗 Direct deep link detection on /redirect", {
          videoId,
          redirectionType,
        });
        chrome.runtime.sendMessage({
          action: "deepLinkPending",
          payload: { videoId, redirectionType },
        });
      }
    }
  } catch (e) {
    // Ignore — extension context may be invalidated
  }
})();

// Single flag to prevent sync loops
let isSyncing = false;
let isLoggingOut = false;

/**
 * Extract token from various formats (string, object, JSON string)
 * Validates that token is not the literal string "token"
 */
const extractToken = (value: unknown): string | null => {
  if (!value) return null;

  // If it's just the string "token", ignore it
  if (
    value === "token" ||
    (typeof value === "string" && value.trim() === "token")
  ) {
    return null;
  }

  // Note: typeof null === "object" in JavaScript, so we need to check for null
  if (typeof value === "object" && value !== null && "token" in value) {
    const token = ((value as { token?: string }).token ?? null) || null;
    // Ensure we don't return the literal string "token"
    if (
      token &&
      token !== "token" &&
      typeof token === "string" &&
      token.length > 0
    ) {
      return token;
    }
    return null;
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object" && "token" in parsed) {
        const token = ((parsed as { token?: string }).token ?? null) || null;
        // Ensure we don't return the literal string "token"
        if (
          token &&
          token !== "token" &&
          typeof token === "string" &&
          token.length > 0
        ) {
          return token;
        }
        return null;
      }
    } catch {
      // not JSON; no token
    }
  }

  return null;
};

/**
 * Normalize token context to match background/storage.ts format
 * Ensures TOKEN_CONTEXT is always a JSON string of an object
 */
const normalizeTokenContext = (tokenContext: unknown): string | null => {
  if (!tokenContext) return null;

  try {
    if (typeof tokenContext === "string") {
      try {
        const parsed = JSON.parse(tokenContext);
        if (parsed && typeof parsed === "object") {
          return JSON.stringify(parsed);
        }
        return JSON.stringify({ token: tokenContext });
      } catch {
        return JSON.stringify({ token: tokenContext });
      }
    }

    if (typeof tokenContext === "object") {
      return JSON.stringify(tokenContext);
    }

    return null;
  } catch (error) {
    console.error("[AuthSync] Error normalizing token context:", error);
    return null;
  }
};

/**
 * Sync from extension storage to page localStorage
 * This handles: Extension login → Website auto-login
 */
const syncFromExtensionToPage = async (
  tokenContext: unknown,
  user: unknown,
): Promise<void> => {
  console.log("[AuthSync] syncFromExtensionToPage called", {
    hasTokenContext: !!tokenContext,
    hasUser: !!user,
    isSyncing,
    isLoggingOut,
  });

  if (isSyncing || isLoggingOut) {
    console.log(
      "[AuthSync] Skipping sync to page - already syncing or logging out",
    );
    return;
  }

  if (!tokenContext || !user) {
    console.log("[AuthSync] Missing tokenContext or user");
    return;
  }

  const incomingToken = extractToken(tokenContext);
  const existingToken = extractToken(localStorage.getItem("TOKEN_CONTEXT"));
  const userString = typeof user === "string" ? user : JSON.stringify(user);
  const existingUserRaw = localStorage.getItem("user");

  console.log("[AuthSync] Token comparison:", {
    hasIncomingToken: !!incomingToken,
    hasExistingToken: !!existingToken,
    tokensMatch: incomingToken === existingToken,
  });

  // Skip only when token and serialized user both match (profile updates same session)
  if (
    incomingToken &&
    existingToken === incomingToken &&
    existingUserRaw === userString
  ) {
    console.log("[AuthSync] Tokens already synced, skipping");
    return;
  }

  try {
    isSyncing = true;

    const tokenString =
      typeof tokenContext === "string"
        ? tokenContext
        : JSON.stringify(tokenContext);

    localStorage.setItem("TOKEN_CONTEXT", tokenString);
    localStorage.setItem("user", userString);

    // Sync onboarding_status so the web app's cache-first check
    // (ProtectedRoute, LandingPage) sees completed onboarding
    // without hitting the API that returns 400.
    try {
      const extraResult = await new Promise<{
        onboarding_status?: string;
      }>((resolve) => {
        chrome.storage.local.get(["onboarding_status"], (r) =>
          resolve(r as { onboarding_status?: string }),
        );
      });
      console.log("[AuthSync] chrome.storage onboarding_status raw:", {
        exists: !!extraResult.onboarding_status,
        type: typeof extraResult.onboarding_status,
        preview: String(extraResult.onboarding_status).substring(0, 200),
      });
      if (extraResult.onboarding_status) {
        // Only sync if extension says onboarding is COMPLETE.
        // Never overwrite a potentially-correct localStorage value with "false"
        // from a stale chrome.storage cache.
        try {
          const parsed =
            typeof extraResult.onboarding_status === "string"
              ? JSON.parse(extraResult.onboarding_status)
              : extraResult.onboarding_status;
          if (parsed && parsed.hasOnboardingData === true) {
            localStorage.setItem(
              "onboarding_status",
              typeof extraResult.onboarding_status === "string"
                ? extraResult.onboarding_status
                : JSON.stringify(extraResult.onboarding_status),
            );
            console.log(
              "[AuthSync] ✅ Wrote onboarding_status (complete) to localStorage",
            );
          } else {
            console.log(
              "[AuthSync] ⏭️ Skipping onboarding_status sync — extension has incomplete status",
            );
          }
        } catch {
          // ignore parse errors
        }
      }
    } catch (e) {
      console.error("[AuthSync] onboarding_status sync error:", e);
    }

    // If user is stuck on /onboarding but onboarding is actually complete,
    // navigate to /home so ProtectedRoute re-checks with the now-cached status.
    const obCache = localStorage.getItem("onboarding_status");
    if (obCache && window.location.pathname === "/onboarding") {
      try {
        const parsed = JSON.parse(obCache);
        if (parsed && parsed.hasOnboardingData === true) {
          console.log(
            "[AuthSync] Onboarding complete but user on /onboarding — redirecting to /home",
          );
          window.location.href = "/";
          return;
        }
      } catch {
        // ignore parse errors
      }
    }

    // Emit sync message to update UI without reload
    postExtensionToWebBridge(
      {
        type: PI_LENS_EXTENSION_TO_WEB_TYPES.AUTH_SYNC,
        payload: { token: tokenString, user: userString },
      },
      window.location.origin,
    );

    console.log("[AuthSync] ✅ Synced from extension to page");
  } catch (error) {
    console.error("[AuthSync] Failed to sync from extension to page", error);
  } finally {
    // Reset flag after a short delay
    setTimeout(() => {
      isSyncing = false;
    }, 100);
  }
};

/**
 * Sync from page localStorage to extension storage
 * This handles: Website login → Extension auto-login
 */
const syncFromPageToExtension = async (
  tokenContext: unknown,
  user: unknown,
): Promise<void> => {
  // Allow sync even if isLoggingOut is true, as long as we have new tokens
  // This handles the case where user logs in immediately after logout
  if (isSyncing) {
    console.log("[AuthSync] Skipping sync to extension - already syncing");
    return;
  }

  if (!tokenContext || !user) return;

  const incomingToken = extractToken(tokenContext);
  if (!incomingToken) {
    console.log("[AuthSync] No valid token found in tokenContext");
    return;
  }

  try {
    // Get existing token and IS_LOGGING_OUT flag from chrome.storage.local
    const userString = typeof user === "string" ? user : JSON.stringify(user);

    const existingStorage = await new Promise<{
      TOKEN_CONTEXT?: string;
      user?: string;
      IS_LOGGING_OUT?: boolean;
    }>((resolve) => {
      chrome.storage.local.get(
        ["TOKEN_CONTEXT", "user", "IS_LOGGING_OUT"],
        (result) => {
          resolve(result);
        },
      );
    });

    const existingToken = extractToken(existingStorage.TOKEN_CONTEXT);
    const existingUserSerialized =
      existingStorage.user === undefined || existingStorage.user === null
        ? null
        : typeof existingStorage.user === "string"
          ? existingStorage.user
          : JSON.stringify(existingStorage.user);

    if (
      incomingToken &&
      existingToken === incomingToken &&
      existingUserSerialized === userString
    ) {
      return;
    }

    // If we have new tokens and IS_LOGGING_OUT is set, clear it
    // This means user logged in after logout
    if (existingStorage.IS_LOGGING_OUT && incomingToken) {
      console.log(
        "[AuthSync] New tokens detected after logout - clearing IS_LOGGING_OUT flag",
      );
      isLoggingOut = false; // Reset the flag
      await chrome.storage.local.remove("IS_LOGGING_OUT");
    }

    // If isLoggingOut is still true and we don't have new tokens, skip
    if (isLoggingOut && !incomingToken) {
      console.log(
        "[AuthSync] Skipping sync - logout in progress and no new tokens",
      );
      return;
    }

    isSyncing = true;

    // Normalize token context
    const normalizedTokenContext = normalizeTokenContext(tokenContext);
    if (!normalizedTokenContext) {
      console.error("[AuthSync] Failed to normalize token context");
      return;
    }

    // Write to chrome.storage.local
    await chrome.storage.local.set({
      TOKEN_CONTEXT: normalizedTokenContext,
      user: userString,
    });

    console.log("[AuthSync] ✅ Synced from page to extension");
  } catch (error) {
    console.error("[AuthSync] Failed to sync from page to extension", error);
  } finally {
    setTimeout(() => {
      isSyncing = false;
    }, 100);
  }
};

/**
 * Handle logout - clear both storages
 */
const handleLogout = async (): Promise<void> => {
  if (isLoggingOut) {
    console.log("[AuthSync] Logout already in progress");
    return;
  }

  try {
    isLoggingOut = true;
    console.log("[AuthSync] Clearing storage (logout)");

    // Clear localStorage
    const keysToRemove = [
      "TOKEN_CONTEXT",
      "user",
      "token",
      "refresh_token",
      "randomId",
      "deviceId",
      "onboarding_status",
    ];

    keysToRemove.forEach((key) => {
      localStorage.removeItem(key);
    });

    // Clear chrome.storage.local
    await chrome.storage.local.set({ IS_LOGGING_OUT: true });
    await chrome.storage.local.remove(keysToRemove);

    // Notify background script
    try {
      await chrome.runtime.sendMessage({ action: "logout" });
      console.log("[AuthSync] Notified background about logout");
    } catch (error) {
      console.log("[AuthSync] Could not notify background:", error);
    }

    // Emit logout complete message
    postExtensionToWebBridge(
      {
        type: PI_LENS_EXTENSION_TO_WEB_TYPES.LOGOUT_COMPLETE,
        payload: { cleared: true },
      },
      window.location.origin,
    );

    console.log("[AuthSync] ✅ Logout complete");
  } catch (error) {
    console.error("[AuthSync] Failed to handle logout", error);
  } finally {
    // Reset flag after a delay
    setTimeout(async () => {
      isLoggingOut = false;
      try {
        await chrome.storage.local.remove("IS_LOGGING_OUT");
      } catch (error) {
        // Ignore
      }
    }, 2000);
  }
};

/**
 * Listen for messages from the webpage
 */
const listenForWebpageMessages = () => {
  window.addEventListener("message", async (event) => {
    if (!isTrustedPageOrigin(event.origin)) return;
    if (!isSameWindowMessage(event)) return;

    const data = event.data;

    if (data?.type === PI_LENS_WEB_TO_EXTENSION_TYPES.EXTENSION_PING) {
      if (!isValidWebToExtensionMessage(data)) return;
      postExtensionToWebBridge(
        { type: PI_LENS_EXTENSION_TO_WEB_TYPES.EXTENSION_PING_RESPONSE },
        event.origin,
      );
      return;
    }

    if (!isValidWebToExtensionMessage(data)) return;

    // Handle logout request
    if (data?.type === PI_LENS_WEB_TO_EXTENSION_TYPES.LOGOUT_REQUEST) {
      console.log("[AuthSync] Received logout request from webpage");
      await handleLogout();
      return;
    }

    // Handle sync request from webpage (for same-tab token updates)
    if (data?.type === PI_LENS_WEB_TO_EXTENSION_TYPES.SYNC_REQUEST) {
      console.log("[AuthSync] Received sync request from webpage");
      const tokenContext = localStorage.getItem("TOKEN_CONTEXT");
      const user = localStorage.getItem("user");

      if (tokenContext && user) {
        await syncFromPageToExtension(tokenContext, user);
      } else {
        console.log("[AuthSync] No tokens found in localStorage for sync");
      }
      return;
    }

    // Handle video activity from watch history
    if (
      data?.type === PI_LENS_WEB_TO_EXTENSION_TYPES.VIDEO_ACTIVITY_FROM_HISTORY
    ) {
      const { videoId, activityId } =
        (data.payload as { videoId?: string; activityId?: string }) || {};

      if (videoId && activityId) {
        console.log("[AuthSync] Received video activity from watch history", {
          videoId,
          activityId,
        });

        try {
          const response = await chrome.runtime.sendMessage({
            action: "storePendingActivityId",
            payload: {
              videoId,
              activityId,
            },
          });

          if (response && response.success) {
            console.log("[AuthSync] Forwarded video activity to background", {
              videoId,
              activityId,
            });
          } else {
            console.error(
              "[AuthSync] Background rejected video activity:",
              response,
            );
          }
        } catch (error) {
          console.error(
            "[AuthSync] Error forwarding video activity to background:",
            error,
          );
        }
      }
    }

    // Handle deep link relay from the /redirect page
    if (data?.type === PI_LENS_WEB_TO_EXTENSION_TYPES.DEEP_LINK) {
      const { videoId, redirectionType } =
        (data.payload as { videoId?: string; redirectionType?: string }) || {};

      if (videoId) {
        console.log("[AuthSync] Received deep link from webpage", {
          videoId,
          redirectionType,
        });

        try {
          await chrome.runtime.sendMessage({
            action: "deepLinkPending",
            payload: {
              videoId,
              redirectionType: redirectionType || undefined,
            },
          });
          console.log("[AuthSync] Forwarded deep link to background");
        } catch (error) {
          console.error(
            "[AuthSync] Error forwarding deep link to background:",
            error,
          );
        }
      }
    }
  });
};

/**
 * Listen for localStorage changes (cross-tab sync)
 * This catches when website writes tokens in another tab
 */
const listenForLocalStorageChanges = () => {
  if (!isCurrentOriginAllowedForSync()) return;

  window.addEventListener("storage", async (event) => {
    if (isSyncing || isLoggingOut) return;

    if (event.key === "TOKEN_CONTEXT" || event.key === "user") {
      // Wait a bit to ensure both keys are updated
      setTimeout(async () => {
        const tokenContext = localStorage.getItem("TOKEN_CONTEXT");
        const user = localStorage.getItem("user");

        if (tokenContext && user) {
          console.log(
            "[AuthSync] Detected localStorage change (cross-tab) - syncing to extension",
          );
          await syncFromPageToExtension(tokenContext, user);
        }
      }, 50);
    }
  });
};

let extensionToPageSyncTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Extension login often does `setTokenContext` then `setUser` (two chrome.storage writes).
 * `onChanged` may include only one key per event, so requiring both in `changes` misses sync.
 * Debounce + read full snapshot so web localStorage + AUTH_SYNC stay aligned.
 */
const scheduleExtensionStorageToPageSync = (): void => {
  if (extensionToPageSyncTimer !== null) {
    clearTimeout(extensionToPageSyncTimer);
  }
  extensionToPageSyncTimer = setTimeout(() => {
    extensionToPageSyncTimer = null;
    void (async () => {
      if (isSyncing || isLoggingOut) return;
      try {
        const result = await new Promise<{
          TOKEN_CONTEXT?: string;
          user?: string;
        }>((resolve) => {
          chrome.storage.local.get(["TOKEN_CONTEXT", "user"], (r) => {
            resolve(r as { TOKEN_CONTEXT?: string; user?: string });
          });
        });
        if (result.TOKEN_CONTEXT && result.user) {
          await syncFromExtensionToPage(result.TOKEN_CONTEXT, result.user);
        }
      } catch {
        // ignore
      }
    })();
  }, 75);
};

/**
 * Listen for chrome.storage changes (extension → page sync)
 */
const listenForStorageChanges = () => {
  chrome.storage.local.onChanged.addListener((changes) => {
    const tokenContextChange = changes.TOKEN_CONTEXT;
    const userChange = changes.user;

    // Handle deletion (logout)
    const isTokenDeleted =
      tokenContextChange?.oldValue !== undefined &&
      tokenContextChange?.newValue === undefined;
    const isUserDeleted =
      userChange?.oldValue !== undefined && userChange?.newValue === undefined;

    if (isTokenDeleted || isUserDeleted) {
      if (extensionToPageSyncTimer !== null) {
        clearTimeout(extensionToPageSyncTimer);
        extensionToPageSyncTimer = null;
      }
      // Avoid re-entrant handleLogout while this tab is already clearing (same tab logout)
      if (isLoggingOut) return;
      console.log("[AuthSync] Detected logout - clearing page storage");
      handleLogout();
      return;
    }

    // Login / token refresh: one or both keys updated
    const tokenTouched =
      tokenContextChange !== undefined &&
      tokenContextChange.newValue !== undefined;
    const userTouched =
      userChange !== undefined && userChange.newValue !== undefined;

    if (tokenTouched || userTouched) {
      if (isLoggingOut) return;
      scheduleExtensionStorageToPageSync();
    }

    // Sync onboarding_status live — when extension completes onboarding,
    // immediately push it to localStorage so the web app sees it.
    const obChange = changes.onboarding_status;
    if (obChange?.newValue !== undefined) {
      const raw = obChange.newValue;
      console.log("[AuthSync] onboarding_status changed in chrome.storage:", {
        preview: String(raw).substring(0, 200),
      });
      try {
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (parsed && parsed.hasOnboardingData === true) {
          localStorage.setItem(
            "onboarding_status",
            typeof raw === "string" ? raw : JSON.stringify(raw),
          );
          console.log(
            "[AuthSync] ✅ Live-synced onboarding_status (complete) to localStorage",
          );
          // Also sync the updated user object (may have firstName now)
          scheduleExtensionStorageToPageSync();
          // If web is stuck on /onboarding, redirect to /home
          if (window.location.pathname === "/onboarding") {
            console.log(
              "[AuthSync] User on /onboarding — redirecting to /home",
            );
            window.location.href = "/";
          }
        }
      } catch {
        // ignore parse errors
      }
    }
  });
};

/**
 * Periodic check for missed syncs (runs every 2 seconds when page is visible)
 * This catches cases where tokens were set but sync didn't trigger
 */
const setupPeriodicSyncCheck = () => {
  if (!isCurrentOriginAllowedForSync()) return;

  let checkInterval: number | null = null;

  const performPeriodicCheck = async () => {
    if (isSyncing || isLoggingOut) return;
    if (document.visibilityState !== "visible") return;

    try {
      const pageTokenContext = localStorage.getItem("TOKEN_CONTEXT");
      const pageUser = localStorage.getItem("user");

      const result = await new Promise<{
        TOKEN_CONTEXT?: string;
        user?: string;
        IS_LOGGING_OUT?: boolean;
      }>((resolve) => {
        chrome.storage.local.get(
          ["TOKEN_CONTEXT", "user", "IS_LOGGING_OUT"],
          (storageResult) => {
            resolve(
              storageResult as {
                TOKEN_CONTEXT?: string;
                user?: string;
                IS_LOGGING_OUT?: boolean;
              },
            );
          },
        );
      });

      if (result.IS_LOGGING_OUT) {
        // If IS_LOGGING_OUT is set but page has new tokens, clear it and sync
        if (pageTokenContext && pageUser) {
          console.log(
            "[AuthSync] Periodic check: New tokens found after logout - syncing",
          );
          isLoggingOut = false;
          await chrome.storage.local.remove("IS_LOGGING_OUT");
          await syncFromPageToExtension(pageTokenContext, pageUser);
        }
        return;
      }

      const pageToken = extractToken(pageTokenContext);
      const extensionToken = extractToken(result.TOKEN_CONTEXT);

      // Page has tokens but extension doesn't (or they differ) → sync page → extension
      if (
        pageToken &&
        pageTokenContext &&
        pageUser &&
        (!extensionToken || pageToken !== extensionToken)
      ) {
        console.log(
          "[AuthSync] Periodic check: Syncing page tokens to extension",
        );
        await syncFromPageToExtension(pageTokenContext, pageUser);
      }

      // Extension has tokens but page doesn't (or they differ) → sync extension → page
      if (
        extensionToken &&
        result.TOKEN_CONTEXT &&
        result.user &&
        (!pageToken || extensionToken !== pageToken)
      ) {
        console.log(
          "[AuthSync] Periodic check: Syncing extension tokens to page",
        );
        await syncFromExtensionToPage(result.TOKEN_CONTEXT, result.user);
      } else if (
        extensionToken &&
        pageToken &&
        extensionToken === pageToken &&
        !localStorage.getItem("onboarding_status")
      ) {
        // Tokens match but onboarding_status missing — back-fill only if complete
        try {
          const obResult = await new Promise<{
            onboarding_status?: string;
          }>((resolve) => {
            chrome.storage.local.get(["onboarding_status"], (r) =>
              resolve(r as { onboarding_status?: string }),
            );
          });
          if (obResult.onboarding_status) {
            const parsed =
              typeof obResult.onboarding_status === "string"
                ? JSON.parse(obResult.onboarding_status)
                : obResult.onboarding_status;
            if (parsed && parsed.hasOnboardingData === true) {
              localStorage.setItem(
                "onboarding_status",
                typeof obResult.onboarding_status === "string"
                  ? obResult.onboarding_status
                  : JSON.stringify(obResult.onboarding_status),
              );
              console.log(
                "[AuthSync] Periodic check: Back-filled onboarding_status (complete)",
              );
            }
          }
        } catch {
          // non-critical
        }
      }
    } catch (error) {
      // Silently fail - don't spam console
    }
  };

  // Start periodic check when page becomes visible
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      // Perform immediate check
      performPeriodicCheck();

      // Set up interval for periodic checks (every 2 seconds)
      if (checkInterval) {
        clearInterval(checkInterval);
      }
      checkInterval = window.setInterval(performPeriodicCheck, 2000);
    } else {
      // Clear interval when page is hidden
      if (checkInterval) {
        clearInterval(checkInterval);
        checkInterval = null;
      }
    }
  });

  // Initial check if page is already visible
  if (document.visibilityState === "visible") {
    setTimeout(performPeriodicCheck, 1000);
    checkInterval = window.setInterval(performPeriodicCheck, 2000);
  }
};

/**
 * Sync when tab becomes visible (fixes already-open tab issue)
 * This handles: Extension login → Already-open website tab auto-login
 */
const setupVisibilityListener = () => {
  if (!isCurrentOriginAllowedForSync()) return;

  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState === "visible" && !isSyncing && !isLoggingOut) {
      console.log("[AuthSync] Tab became visible - checking for auth sync");

      // Small delay to ensure storage is ready
      setTimeout(async () => {
        try {
          const result = await new Promise<{
            TOKEN_CONTEXT?: string;
            user?: string;
            IS_LOGGING_OUT?: boolean;
          }>((resolve) => {
            chrome.storage.local.get(
              ["TOKEN_CONTEXT", "user", "IS_LOGGING_OUT"],
              (storageResult) => {
                resolve(
                  storageResult as {
                    TOKEN_CONTEXT?: string;
                    user?: string;
                    IS_LOGGING_OUT?: boolean;
                  },
                );
              },
            );
          });

          // If IS_LOGGING_OUT is set but page has tokens, clear it and sync
          const pageTokenContext = localStorage.getItem("TOKEN_CONTEXT");
          const pageUser = localStorage.getItem("user");

          if (result.IS_LOGGING_OUT && pageTokenContext && pageUser) {
            console.log(
              "[AuthSync] Visibility change: New tokens found after logout - syncing",
            );
            isLoggingOut = false;
            await chrome.storage.local.remove("IS_LOGGING_OUT");
            await syncFromPageToExtension(pageTokenContext, pageUser);
            return;
          }

          if (result.IS_LOGGING_OUT) {
            return;
          }

          const extensionToken = extractToken(result.TOKEN_CONTEXT);
          const pageToken = extractToken(localStorage.getItem("TOKEN_CONTEXT"));

          console.log("[AuthSync] Visibility sync decision:", {
            hasExtToken: !!result.TOKEN_CONTEXT,
            hasExtUser: !!result.user,
            extensionToken: extensionToken?.substring(0, 20),
            pageToken: pageToken?.substring(0, 20),
            tokensMatch: extensionToken === pageToken,
            hasOnboardingInLS: !!localStorage.getItem("onboarding_status"),
            pathname: window.location.pathname,
          });

          // If extension has token but page doesn't, or tokens differ, sync
          if (result.TOKEN_CONTEXT && result.user) {
            if (!pageToken || extensionToken !== pageToken) {
              console.log(
                "[AuthSync] Syncing on visibility change — tokens differ",
              );
              await syncFromExtensionToPage(result.TOKEN_CONTEXT, result.user);
            } else if (!localStorage.getItem("onboarding_status")) {
              console.log(
                "[AuthSync] Tokens match but onboarding_status missing — back-filling",
              );
              try {
                const obResult = await new Promise<{
                  onboarding_status?: string;
                }>((resolve) => {
                  chrome.storage.local.get(["onboarding_status"], (r) =>
                    resolve(r as { onboarding_status?: string }),
                  );
                });
                if (obResult.onboarding_status) {
                  const parsed =
                    typeof obResult.onboarding_status === "string"
                      ? JSON.parse(obResult.onboarding_status)
                      : obResult.onboarding_status;
                  // Only back-fill if extension confirms onboarding is complete
                  if (parsed && parsed.hasOnboardingData === true) {
                    localStorage.setItem(
                      "onboarding_status",
                      typeof obResult.onboarding_status === "string"
                        ? obResult.onboarding_status
                        : JSON.stringify(obResult.onboarding_status),
                    );
                    console.log(
                      "[AuthSync] Back-filled onboarding_status (complete) on visibility change",
                    );
                    if (window.location.pathname === "/onboarding") {
                      console.log(
                        "[AuthSync] User on /onboarding with completed status — redirecting",
                      );
                      window.location.href = "/";
                    }
                  }
                }
              } catch {
                // non-critical
              }
            }
          }
        } catch (error) {
          console.error("[AuthSync] Error in visibility listener:", error);
        }
      }, 200);
    }
  });
};

/**
 * Initial sync on page load
 */
const syncOnce = () => {
  console.log("[AuthSync] syncOnce called", {
    origin: window.location.origin,
    isAllowedForSync: isCurrentOriginAllowedForSync(),
    allowedOrigins,
  });

  if (!isCurrentOriginAllowedForSync()) {
    console.log(
      "[AuthSync] Origin NOT allowed for sync:",
      window.location.origin,
    );
    postExtensionToWebBridge(
      {
        type: PI_LENS_EXTENSION_TO_WEB_TYPES.AUTH_SYNC_COMPLETE,
        payload: { synced: false, reason: "origin_not_allowed" },
      },
      window.location.origin,
    );
    return;
  }

  chrome.storage.local.get(
    ["TOKEN_CONTEXT", "user", "IS_LOGGING_OUT"],
    async (result) => {
      console.log("[AuthSync] chrome.storage.local data:", {
        hasTokenContext: !!result.TOKEN_CONTEXT,
        hasUser: !!result.user,
        isLoggingOut: result.IS_LOGGING_OUT,
        tokenContextPreview: result.TOKEN_CONTEXT?.substring(0, 50),
      });

      // If IS_LOGGING_OUT is set but page has tokens, clear the flag and sync
      // This handles the case where user logged in after logout
      const pageTokenContext = localStorage.getItem("TOKEN_CONTEXT");
      const pageUser = localStorage.getItem("user");

      if (result.IS_LOGGING_OUT && pageTokenContext && pageUser) {
        console.log(
          "[AuthSync] New tokens found after logout - clearing IS_LOGGING_OUT and syncing",
        );
        isLoggingOut = false;
        await chrome.storage.local.remove("IS_LOGGING_OUT");
        // Continue with sync below
      } else if (result.IS_LOGGING_OUT) {
        console.log(
          "[AuthSync] Skipping syncOnce - logout in progress and no new tokens",
        );
        postExtensionToWebBridge(
          {
            type: PI_LENS_EXTENSION_TO_WEB_TYPES.AUTH_SYNC_COMPLETE,
            payload: { synced: false, reason: "logout_in_progress" },
          },
          window.location.origin,
        );
        return;
      }

      const tokenContext = result.TOKEN_CONTEXT;
      const user = result.user;

      let syncPerformed = false;

      // Sync extension → page if extension has tokens
      if (tokenContext && user) {
        const extensionToken = extractToken(tokenContext);
        const existingPageToken = extractToken(pageTokenContext);

        console.log("[AuthSync] Extension → Page sync check:", {
          hasExtensionToken: !!extensionToken,
          hasExistingPageToken: !!existingPageToken,
          needsSync: !existingPageToken || extensionToken !== existingPageToken,
        });

        if (!existingPageToken || extensionToken !== existingPageToken) {
          await syncFromExtensionToPage(tokenContext, user);
          syncPerformed = true;

          // Log what was written to localStorage
          console.log("[AuthSync] After sync - localStorage contents:", {
            TOKEN_CONTEXT: localStorage
              .getItem("TOKEN_CONTEXT")
              ?.substring(0, 50),
            user: localStorage.getItem("user")?.substring(0, 100),
          });
        } else if (!localStorage.getItem("onboarding_status")) {
          // Tokens match but onboarding_status is missing — back-fill it
          // Only if extension has hasOnboardingData: true
          try {
            const obResult = await new Promise<{
              onboarding_status?: string;
            }>((resolve) => {
              chrome.storage.local.get(["onboarding_status"], (r) =>
                resolve(r as { onboarding_status?: string }),
              );
            });
            if (obResult.onboarding_status) {
              const parsed =
                typeof obResult.onboarding_status === "string"
                  ? JSON.parse(obResult.onboarding_status)
                  : obResult.onboarding_status;
              if (parsed && parsed.hasOnboardingData === true) {
                localStorage.setItem(
                  "onboarding_status",
                  typeof obResult.onboarding_status === "string"
                    ? obResult.onboarding_status
                    : JSON.stringify(obResult.onboarding_status),
                );
                console.log(
                  "[AuthSync] Back-filled onboarding_status (complete) from extension",
                );
              }
            }
          } catch {
            // non-critical
          }
        }
      }

      // Sync page → extension if page has tokens
      if (pageTokenContext && pageUser) {
        const pageToken = extractToken(pageTokenContext);
        const extensionToken = extractToken(tokenContext);

        if (!extensionToken || (pageToken && pageToken !== extensionToken)) {
          console.log(
            "[AuthSync] Page has tokens, syncing to extension storage",
          );
          await syncFromPageToExtension(pageTokenContext, pageUser);
          syncPerformed = true;
        }
      }

      const hasToken = !!(tokenContext || pageTokenContext);

      // Emit sync complete signal
      const delay = syncPerformed ? 150 : 50;
      setTimeout(() => {
        postExtensionToWebBridge(
          {
            type: PI_LENS_EXTENSION_TO_WEB_TYPES.AUTH_SYNC_COMPLETE,
            payload: { synced: syncPerformed, hasToken },
          },
          window.location.origin,
        );
        console.log("[AuthSync] ✅ Auth sync complete signal emitted", {
          synced: syncPerformed,
          hasToken,
        });
      }, delay);
    },
  );
};

// Initialize all listeners
syncOnce();
listenForStorageChanges();
listenForWebpageMessages();
listenForLocalStorageChanges();
setupVisibilityListener();
setupPeriodicSyncCheck();

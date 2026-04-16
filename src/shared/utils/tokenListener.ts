/**
 * Token Listener Utility
 * Centralized token change listener that notifies all subscribers
 */

import { getTokenFromStorage } from "./storage.utils";

type TokenChangeCallback = (token: string | null) => void;

class TokenListener {
  private subscribers: Set<TokenChangeCallback> = new Set();
  private currentToken: string | null = null;
  private isListening: boolean = false;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  /**
   * Subscribe to token changes
   */
  subscribe(callback: TokenChangeCallback): () => void {
    this.subscribers.add(callback);

    // Start listening when first subscriber is added
    if (!this.isListening) {
      this.startListening();
    }

    // Return unsubscribe function
    return () => {
      this.subscribers.delete(callback);

      // Stop listening when no more subscribers
      if (this.subscribers.size === 0) {
        this.stopListening();
      }
    };
  }

  /**
   * Notify all subscribers of token change
   */
  private notifySubscribers(token: string | null): void {
    this.subscribers.forEach((callback) => {
      try {
        callback(token);
      } catch (error) {
        console.error("[TokenListener] Error in subscriber callback:", error);
      }
    });
  }

  /**
   * Extract token from TOKEN_CONTEXT
   * Uses the unified getTokenFromStorage function
   * Validates that token is not the literal string "token"
   */
  private extractToken(tokenContext: any): string | null {
    if (!tokenContext) return null;

    // If it's just the string "token", ignore it
    if (
      tokenContext === "token" ||
      (typeof tokenContext === "string" && tokenContext.trim() === "token")
    ) {
      return null;
    }

    // TOKEN_CONTEXT can be a string (JSON) or already parsed object
    let tokenData: any;

    if (typeof tokenContext === "string") {
      try {
        tokenData = JSON.parse(tokenContext);
      } catch {
        // If it's a plain string token (and not "token"), use it directly
        if (tokenContext !== "token" && tokenContext.length > 0) {
          return tokenContext;
        }
        return null;
      }
    } else {
      tokenData = tokenContext;
    }

    // Extract the actual token from the object
    const token = tokenData?.token;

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

  /**
   * Start listening for TOKEN_CONTEXT changes
   */
  private startListening(): void {
    if (this.isListening) return;

    console.log("[TokenListener] Starting to listen for TOKEN_CONTEXT changes");
    this.isListening = true;

    // Listen for chrome.storage changes
    if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(this.handleStorageChange);
    }

    // Listen for localStorage changes (for cross-window)
    if (typeof window !== "undefined") {
      window.addEventListener("storage", this.handleLocalStorageChange);
      window.addEventListener("visibilitychange", this.handleVisibilityChange);
    }

    // In extension UI contexts (sidepanel), poll chrome.storage as a fallback
    // because chrome.storage.onChanged can be missed when the panel is
    // backgrounded or suspended by Chrome.
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      this.startPolling();
    }

    // Get initial token
    this.updateCurrentToken();
  }

  /**
   * Stop listening for TOKEN_CONTEXT changes
   */
  private stopListening(): void {
    if (!this.isListening) return;

    console.log("[TokenListener] Stopping TOKEN_CONTEXT listener");
    this.isListening = false;

    // Remove chrome.storage listener
    if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
      chrome.storage.onChanged.removeListener(this.handleStorageChange);
    }

    // Remove localStorage listener
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", this.handleLocalStorageChange);
      window.removeEventListener(
        "visibilitychange",
        this.handleVisibilityChange,
      );
    }

    this.stopPolling();
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "visible"
      ) {
        this.updateCurrentToken();
      }
    }, 2000);
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === "visible") {
      this.updateCurrentToken();
    }
  };

  /**
   * Handle chrome.storage changes
   */
  private handleStorageChange = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string,
  ): void => {
    if (areaName === "local" && changes.TOKEN_CONTEXT) {
      console.log("[TokenListener] TOKEN_CONTEXT changed in chrome.storage");
      const newTokenContext = changes.TOKEN_CONTEXT.newValue;
      console.log(
        "[TokenListener] New value type:",
        typeof newTokenContext,
        "Value:",
        newTokenContext,
      );
      const newToken = this.extractToken(newTokenContext);
      console.log(
        "[TokenListener] Extracted token:",
        newToken ? `✅ ${newToken.substring(0, 20)}...` : "❌ null",
      );

      if (newToken !== this.currentToken) {
        console.log(
          "[TokenListener] Token changed:",
          this.currentToken ? "✅" : "❌",
          "→",
          newToken ? "✅" : "❌",
        );
        this.currentToken = newToken;
        this.notifySubscribers(newToken);
      }
    }
  };

  /**
   * Handle localStorage changes
   */
  private handleLocalStorageChange = (event: StorageEvent): void => {
    if (event.key === "TOKEN_CONTEXT") {
      console.log("[TokenListener] TOKEN_CONTEXT changed in localStorage");
      const newToken = this.extractToken(event.newValue);

      if (newToken !== this.currentToken) {
        this.currentToken = newToken;
        this.notifySubscribers(newToken);
      }
    }
  };

  /**
   * Update current token from storage
   * Uses the unified getTokenFromStorage function
   */
  private async updateCurrentToken(): Promise<string | null> {
    try {
      const token = (await getTokenFromStorage(true)) as string | null;
      if (token !== this.currentToken) {
        this.currentToken = token;
        this.notifySubscribers(token);
      }
      return token;
    } catch (error) {
      console.error("[TokenListener] Error updating current token:", error);
    }

    return this.currentToken;
  }

  /**
   * Get current token
   */
  getCurrentToken(): string | null {
    return this.currentToken;
  }

  /**
   * Manually trigger token update (useful for forcing refresh)
   */
  async refresh(): Promise<string | null> {
    return this.updateCurrentToken();
  }
}

// Export singleton instance
export const tokenListener = new TokenListener();

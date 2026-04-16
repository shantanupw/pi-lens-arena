/**
 * Shared messaging utilities for Chrome extension communication
 * Works in both content scripts and background service workers
 */

/**
 * Message action types
 */
export type MessageAction =
  | "getToken"
  | "getUserDetails"
  | "openSidePanel"
  | "closeSidePanel"
  | "toggleExtension"
  | "userDetailsUpdate"
  | "connectSocket"
  | "disconnectSocket"
  | "checkSocketStatus"
  | "socketEvent"
  | "logout"
  | string; // Allow custom actions

/**
 * Base message structure
 */
export interface BaseMessage {
  action: MessageAction;
  [key: string]: unknown;
}

/**
 * Request message with optional payload
 */
export interface RequestMessage<T = unknown> extends BaseMessage {
  payload?: T;
}

/**
 * Response message structure
 */
export interface ResponseMessage<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  [key: string]: unknown;
}

/**
 * Message handler function type
 */
export type MessageHandler<TRequest = unknown, TResponse = unknown> = (
  message: RequestMessage<TRequest>,
  sender: chrome.runtime.MessageSender
) => Promise<TResponse> | TResponse;

/**
 * Message handlers registry
 */
type MessageHandlers = Map<MessageAction, MessageHandler<unknown, unknown>>;

/**
 * Messaging client for sending and receiving messages
 */
class MessagingClient {
  private handlers: MessageHandlers = new Map();

  /**
   * Send message to background script
   */
  async sendToBackground<TRequest = unknown, TResponse = unknown>(
    action: MessageAction,
    payload?: TRequest
  ): Promise<TResponse> {
    try {
      const message: RequestMessage<TRequest> = {
        action,
        ...(payload !== undefined && { payload }),
      };

      const response = await chrome.runtime.sendMessage<
        RequestMessage<TRequest>,
        ResponseMessage<TResponse>
      >(message);

      if (!response) {
        throw new Error("No response from background script");
      }

      if (!response.success) {
        throw new Error(response.error || "Request failed");
      }

      return response.data as TResponse;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.log("Error sending message to background:", errorMessage);
      throw error;
    }
  }

  /**
   * Send message to specific tab (from background script)
   */
  async sendToTab<TRequest = unknown, TResponse = unknown>(
    tabId: number,
    action: MessageAction,
    payload?: TRequest
  ): Promise<TResponse> {
    try {
      const message: RequestMessage<TRequest> = {
        action,
        ...(payload !== undefined && { payload }),
      };

      const response = await chrome.tabs.sendMessage<
        RequestMessage<TRequest>,
        ResponseMessage<TResponse>
      >(tabId, message);

      if (!response) {
        throw new Error("No response from content script");
      }

      if (!response.success) {
        throw new Error(response.error || "Request failed");
      }

      return response.data as TResponse;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.log("Error sending message to tab:", errorMessage);
      throw error;
    }
  }

  /**
   * Send message to all tabs matching URL pattern (from background script)
   */
  async sendToAllTabs<TRequest = unknown>(
    urlPattern: string,
    action: MessageAction,
    payload?: TRequest
  ): Promise<void> {
    try {
      const tabs = await chrome.tabs.query({ url: urlPattern });
      const message: RequestMessage<TRequest> = {
        action,
        ...(payload !== undefined && { payload }),
      };

      await Promise.allSettled(
        tabs.map((tab) => {
          if (tab.id) {
            return chrome.tabs.sendMessage(tab.id, message).catch((error) => {
              console.log("Could not send message to tab:", tab.id, error);
            });
          }
          return Promise.resolve();
        })
      );
    } catch (error) {
      console.log("Error querying tabs:", error);
      throw error;
    }
  }

  /**
   * Register a message handler
   */
  on<TRequest = unknown, TResponse = unknown>(
    action: MessageAction,
    handler: MessageHandler<TRequest, TResponse>
  ): void {
    this.handlers.set(action, handler as MessageHandler<unknown, unknown>);
  }

  /**
   * Setup message listener (call this once in background or content script)
   */
  setupListener(): void {
    chrome.runtime.onMessage.addListener(
      (
        message: RequestMessage | BaseMessage,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: ResponseMessage) => void
      ) => {
        // Handle backward compatibility: if message has properties directly (old format),
        // convert to new format with payload
        let normalizedMessage: RequestMessage = message as RequestMessage;

        // Check if this is old format (properties directly on message, not in payload)
        if (message.action && !("payload" in message)) {
          const { action, ...rest } = message;
          normalizedMessage = {
            action,
            payload: rest,
          };
        }

        const handler = this.handlers.get(normalizedMessage.action);

        if (!handler) {
          sendResponse({
            success: false,
            error: `No handler found for action: ${normalizedMessage.action}`,
          });
          return false;
        }

        // Handle async handlers
        Promise.resolve(handler(normalizedMessage, sender))
          .then((data) => {
            sendResponse({
              success: true,
              data,
            });
          })
          .catch((error) => {
            const errorMessage =
              error instanceof Error ? error.message : "Unknown error";
            sendResponse({
              success: false,
              error: errorMessage,
            });
          });

        // Return true to indicate we'll send response asynchronously
        return true;
      }
    );
  }

  /**
   * Remove a message handler
   */
  off(action: MessageAction): void {
    this.handlers.delete(action);
  }
}

// Export singleton instance
export const messaging = new MessagingClient();

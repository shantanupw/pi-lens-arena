import { useEffect } from "react";
import { pubSub } from "../lib/pubsub";
import { EmitContext } from "../lib/constants/socketEnum";
import { MessageAction } from "../lib/constants";

/**
 * Hook to receive socket events from background script via chrome.runtime messages
 * and publish them to PubSub so useSocketEvents can work
 *
 * This acts as a bridge between chrome.runtime messages and PubSub
 *
 * @example
 * ```tsx
 * // In sidepanel component
 * useSocketEventsFromBackground(); // Setup bridge
 *
 * // Then use useSocketEvents to handle events
 * useSocketEvents({
 *   [EmitContext.POLL]: (data) => {
 *     console.log("Poll received", data);
 *   },
 * });
 * ```
 */
export const useSocketEventsFromBackground = (): void => {
  useEffect(() => {
    console.log(
      "[useSocketEventsFromBackground] 🎧 Setting up message bridge..."
    );

    const messageListener = (
      message: any,
      _sender: chrome.runtime.MessageSender,
      _sendResponse: (response?: any) => void
    ) => {
      if (message.action === MessageAction.SOCKET_EVENT) {
        const { eventType, data } = message.payload || message;

        // Validate eventType is a valid EmitContext
        if (Object.values(EmitContext).includes(eventType as EmitContext)) {
          console.log(
            `[useSocketEventsFromBackground] 📨 Received ${eventType}, publishing to PubSub`
          );

          // Publish to PubSub so useSocketEvents can catch it
          pubSub.publish(eventType as EmitContext, data);
        } else {
          console.warn(
            `[useSocketEventsFromBackground] ⚠️ Unknown event type: ${eventType}`
          );
        }
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);
    console.log(
      "[useSocketEventsFromBackground] ✅ Message bridge setup complete"
    );

    // Cleanup
    return () => {
      chrome.runtime.onMessage.removeListener(messageListener);
      console.log("[useSocketEventsFromBackground] 🧹 Message bridge removed");
    };
  }, []);
};

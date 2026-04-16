import { useEffect, DependencyList } from "react";
import { pubSub } from "../lib/pubsub";
import { EmitContext } from "../lib/constants/socketEnum";

type SocketEventHandler = (data: any) => void;

type SocketEventConfig = {
  [K in EmitContext]?: SocketEventHandler;
};

export const useSocketEvents = (config: SocketEventConfig): void => {
  useEffect(() => {
    Object.entries(config).forEach(([eventType, handler]) => {
      if (handler) {
        pubSub.subscribe(eventType as EmitContext, handler);
        console.log(`[useSocketEvents] ✅ Subscribed to: ${eventType}`);
      }
    });

    return () => {
      Object.entries(config).forEach(([eventType, handler]) => {
        if (handler) {
          pubSub.unsubscribe(eventType as EmitContext, handler);
          console.log(`[useSocketEvents] 🧹 Unsubscribed from: ${eventType}`);
        }
      });
    };
  }, [config]);
};

/**
 * Hook to subscribe to a single socket event
 * Convenience wrapper for single event subscriptions
 *
 * @param eventType - The socket event type to subscribe to
 * @param handler - The event handler function
 *
 * @example
 * ```tsx
 * useSocketEvent(EmitContext.POLL, (data) => {
 *   console.log("Poll received", data);
 * });
 * ```
 */
export const useSocketEvent = (
  eventType: EmitContext,
  handler: SocketEventHandler
): void => {
  useEffect(() => {
    pubSub.subscribe(eventType, handler);
    console.log(`[useSocketEvent] ✅ Subscribed to: ${eventType}`);

    return () => {
      pubSub.unsubscribe(eventType, handler);
      console.log(`[useSocketEvent] 🧹 Unsubscribed from: ${eventType}`);
    };
  }, [eventType, handler]);
};

/**
 * Hook to subscribe to multiple socket events with dependency array
 * Useful when handlers depend on component state/props
 *
 * @param config - Object mapping event types to their handlers
 * @param deps - Dependency array (same as useEffect)
 *
 * @example
 * ```tsx
 * useSocketEventsWithDeps({
 *   [EmitContext.POLL]: (data) => {
 *     setPollData(data);
 *   },
 * }, [setPollData]);
 * ```
 */
export const useSocketEventsWithDeps = (
  config: SocketEventConfig,
  deps: DependencyList
): void => {
  useEffect(() => {
    Object.entries(config).forEach(([eventType, handler]) => {
      if (handler) {
        pubSub.subscribe(eventType as EmitContext, handler);
      }
    });

    return () => {
      Object.entries(config).forEach(([eventType, handler]) => {
        if (handler) {
          pubSub.unsubscribe(eventType as EmitContext, handler);
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};

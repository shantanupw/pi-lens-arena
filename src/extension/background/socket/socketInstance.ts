/**
 * Socket instance for background script
 * Provides wrapper functions to connect/disconnect socket with background-specific utilities
 */
import { SocketService } from "@/shared/lib/socket";
import { getTokenFromStorage, getUserDetailsFromStorage } from "../storage";

// SocketService instance (singleton)
const socketService = new SocketService();

/**
 * Socket connection parameters (without storageUtils - added internally)
 */
export type SocketConnectParams = {
  scheduleId: string;
  userId: string;
  batchId: string;
};

/**
 * Connect socket with provided parameters
 * Automatically adds background-specific storage utilities
 * Socket client library handles connection state and reconnection automatically
 */
export const connectSocket = async (params: SocketConnectParams) => {
  console.log("[Socket] 🔌 Connecting socket with params:", {
    scheduleId: params.scheduleId,
    userId: params.userId,
  });

  try {
    await socketService.connect({
      ...params,
      storageUtils: {
        getTokenFromStorage,
        getUserDetailsFromStorage,
      },
    });
    console.log("[Socket] ✅ Socket connection initiated");
  } catch (error) {
    console.error("[Socket] ❌ Socket connection failed:", error);
    throw error;
  }
};

/**
 * Disconnect socket
 */
export const disconnectSocket = () => {
  console.log("[Socket] 🔌 Disconnecting socket...");
  socketService.disconnect();
  console.log("[Socket] ✅ Socket disconnected");
};

/**
 * Emit socket event
 */
export const emitSocket = (
  event: string,
  data: any,
  cb?: any
): Promise<any> => {
  return socketService.emit(event, data, cb);
};

/**
 * Emit socket event and await response
 */
export const emitAndAwaitSocket = (
  event: string,
  data: any,
  options?: any
): Promise<any> => {
  return socketService.emitAndAwait(event, data, options);
};

/**
 * Check if socket is currently connected
 * Verifies both the flag and actual WebSocket readyState for more reliable checking
 */
export const isSocketConnected = (): boolean => {
  const socket = (socketService as any).socket;
  if (!socket) {
    return false;
  }

  // Check the isConnected/connected flag
  const isConnectedFlag =
    (socket.isConnected as boolean) || (socket.connected as boolean);

  // Also check the underlying WebSocket readyState if available
  // WebSocket.CONNECTING = 0, OPEN = 1, CLOSING = 2, CLOSED = 3
  let wsReadyState = null;
  try {
    // Try to access the underlying WebSocket instance
    const ws =
      (socket as any).ws || (socket as any).socket || (socket as any)._ws;
    if (ws && typeof ws.readyState === "number") {
      wsReadyState = ws.readyState;
    }
  } catch (error) {
    // If we can't access readyState, that's okay - we'll rely on the flag
  }

  // Socket is connected if:
  // 1. The flag says it's connected AND
  // 2. Either we can't check readyState OR readyState is OPEN (1)
  const isActuallyConnected =
    isConnectedFlag && (wsReadyState === null || wsReadyState === 1);

  console.log("[Socket] 🔍 Connection check:", {
    isConnectedFlag,
    wsReadyState,
    isActuallyConnected,
  });

  return isActuallyConnected;
};

// Export socketService instance for direct access if needed
export default socketService;

import { EmitContext } from "../constants/socketEnum";
import { ConnectOptions, SocketClient } from "@pw-tech/socket-client";
import { socketListener } from "./SocketListener";
import { pubSub } from "../pubsub";
import { tokenListener } from "../../utils/tokenListener";
import { trackSocketEvent, SocketEventType } from "./socket-analytics";

// =============================================================================
// TYPES
// =============================================================================

interface StorageUtils {
  getTokenFromStorage: () => Promise<string | null>;
  getUserDetailsFromStorage: () => Promise<unknown | null>;
}

interface ConnectionParams {
  scheduleId: string;
  userId: string;
  batchId: string;
  storageUtils: StorageUtils;
}

interface SocketQuery {
  scheduleId: string;
  userId: string;
  token: string;
  batchId: string;
  roomContext: string;
  "client-type": string;
  [key: string]: string;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const CONFIG = {
  KEEPALIVE_ALARM_NAME: "socket-keepalive",
  KEEPALIVE_INTERVAL_MINUTES: 1, // Chrome minimum is 1 minute
  STATE_MONITOR_INTERVAL_MS: 5000, // Check connection state every 5 seconds
  RECONNECT_DELAY_MS: 100,
} as const;

// =============================================================================
// SOCKET SERVICE
// =============================================================================

class SocketService {
  private socket!: SocketClient;
  private storageUtils!: StorageUtils;
  private connectionParams: ConnectionParams | null = null;
  private lastToken: string | null = null;

  // State tracking
  private wasConnected = false;
  private isConnecting = false;
  private connectionPromise: Promise<void> | null = null;

  // Intervals
  private stateMonitorInterval: ReturnType<typeof setInterval> | null = null;

  // Event handlers (stored for cleanup)
  private tokenUnsubscribe: (() => void) | null = null;
  private alarmHandler: ((alarm: chrome.alarms.Alarm) => void) | null = null;
  private onlineHandler: (() => void) | null = null;
  private offlineHandler: (() => void) | null = null;

  constructor() {
    this.setupNetworkListeners();
    this.setupKeepaliveAlarm();
  }

  // ===========================================================================
  // PUBLIC API
  // ===========================================================================

  /**
   * Connect to socket server with mutex protection
   */
  async connect(params: ConnectionParams): Promise<void> {
    // Mutex: prevent concurrent connection attempts
    if (this.isConnecting && this.connectionPromise) {
      return this.connectionPromise;
    }

    // Skip if already connected with same params
    if (this.isAlreadyConnected(params)) {
      return;
    }

    this.isConnecting = true;
    this.connectionPromise = this.doConnect(params).finally(() => {
      this.isConnecting = false;
      this.connectionPromise = null;
    });

    return this.connectionPromise;
  }

  /**
   * Disconnect and cleanup all resources
   */
  disconnect = (): void => {
    console.log("[Socket] Disconnecting");

    // Track socket closed event (capture userId before clearing connectionParams)
    const wsUrl = process.env.PUBLIC_U_WEB_SOCKET_URL as string;
    const userId = this.connectionParams?.userId;
    if (wsUrl) {
      trackSocketEvent(SocketEventType.CLOSED, wsUrl, undefined, userId).catch(
        () => {
          // Tracking error already logged in trackSocketEvent
        },
      );
    }

    this.stopAllMonitors();
    this.removeNetworkListeners();
    this.removeKeepaliveAlarm();

    this.socket?.disconnect();

    if (this.tokenUnsubscribe) {
      this.tokenUnsubscribe();
      this.tokenUnsubscribe = null;
    }

    this.connectionParams = null;
    this.lastToken = null;
    this.wasConnected = false;
  };

  /**
   * Emit event to server
   */
  emit(
    event: string,
    data: Record<string, unknown>,
    cb?: (response: unknown) => void,
  ): Promise<unknown> {
    if (!this.socket) {
      return Promise.reject(new Error("Socket not connected"));
    }
    return this.socket.emit(event, data, cb);
  }

  /**
   * Emit event and wait for server response (with timeout)
   */
  emitAndAwait(
    event: string,
    data: Record<string, unknown>,
    options?: { timeoutInMS?: number },
  ): Promise<unknown> {
    if (!this.socket) {
      return Promise.reject(new Error("Socket not connected"));
    }
    return this.socket.emitAndAwait(event, data, options);
  }

  /**
   * Check if socket is connected
   */
  get isConnected(): boolean {
    return this.socket?.isConnected ?? false;
  }

  // ===========================================================================
  // CONNECTION LOGIC
  // ===========================================================================

  private isAlreadyConnected(params: ConnectionParams): boolean {
    return (
      this.socket?.isConnected &&
      this.connectionParams?.scheduleId === params.scheduleId &&
      this.connectionParams?.userId === params.userId &&
      this.connectionParams?.batchId === params.batchId
    );
  }

  private async doConnect(params: ConnectionParams): Promise<void> {
    this.connectionParams = params;

    // Disconnect existing socket first
    if (this.socket?.isConnected) {
      this.socket.disconnect();
      await this.delay(CONFIG.RECONNECT_DELAY_MS);
    }

    // Create new socket
    this.socket = new SocketClient();
    this.storageUtils = params.storageUtils;

    // Get auth token - REQUIRED for socket connection
    const token = (await params.storageUtils.getTokenFromStorage()) ?? "";

    // Validate token exists and is not the literal placeholder "token"
    if (!token || token.trim() === "" || token === "token") {
      console.warn(
        "[Socket] ❌ Cannot connect: Invalid or missing token. Socket connection requires a valid authentication token.",
      );
      throw new Error(
        "Socket connection requires a valid authentication token",
      );
    }

    // Validate scheduleId exists - REQUIRED for socket connection
    if (!params.scheduleId || params.scheduleId.trim() === "") {
      console.warn(
        "[Socket] ❌ Cannot connect: No scheduleId provided. Socket connection requires scheduleId.",
      );
      throw new Error("Socket connection requires scheduleId");
    }

    // Validate userId exists - REQUIRED for socket connection
    if (!params.userId || params.userId.trim() === "") {
      console.warn(
        "[Socket] ❌ Cannot connect: No userId provided. Socket connection requires userId.",
      );
      throw new Error("Socket connection requires userId");
    }

    // Validate batchId exists - REQUIRED for socket connection
    if (!params.batchId || params.batchId.trim() === "") {
      console.warn(
        "[Socket] ❌ Cannot connect: No batchId provided. Socket connection requires batchId.",
      );
      throw new Error("Socket connection requires batchId");
    }

    this.lastToken = token;

    // Subscribe to token changes
    this.subscribeToTokenChanges();

    // Build connection query
    const query: SocketQuery = {
      scheduleId: params.scheduleId,
      userId: params.userId,
      token,
      batchId: params.batchId,
      roomContext: EmitContext.POLL,
      "client-type": process.env.PUBLIC_CLIENT_TYPE as string,
    };

    const options: ConnectOptions = {
      query,
      reconnectionDelay: 100,
      reconnectionDelayMax: 500,
      reconnectionAttempts: 3000,
      closeOnBeforeunload: false,
    };

    // Connect
    const wsUrl = process.env.PUBLIC_U_WEB_SOCKET_URL as string;
    console.log(
      "[Socket] Connecting to:",
      wsUrl,
      "with token length:",
      token.length,
      "characters",
    );

    // Track socket connecting event
    trackSocketEvent(
      SocketEventType.CONNECTING,
      wsUrl,
      undefined,
      params.userId,
    ).catch(() => {
      // Tracking error already logged in trackSocketEvent
    });

    this.socket.connect(wsUrl, options);
    this.setupSocketListeners();
    this.startStateMonitor();
  }

  private subscribeToTokenChanges(): void {
    if (this.tokenUnsubscribe) return;

    this.tokenUnsubscribe = tokenListener.subscribe((newToken) => {
      // Skip if token hasn't changed
      if (newToken === this.lastToken) return;

      // Handle token change with forced reconnect if needed
      this.handleTokenChange(newToken).catch((error) => {
        console.error("[Socket] Error handling token change:", error);
      });
    });
  }

  private async handleTokenChange(newToken: string | null): Promise<void> {
    // If a connection is in-flight, wait for it to settle before deciding
    if (this.isConnecting && this.connectionPromise) {
      console.log(
        "[Socket] Token changed during in-flight connection, awaiting completion",
      );
      await this.connectionPromise.catch(() => undefined);
    }

    const isCurrentlyConnected = this.socket?.isConnected ?? false;
    const connectionParams = this.connectionParams;

    // After awaiting in-flight connection, check if token still differs
    // (it might have changed again while we were waiting)
    if (this.lastToken === newToken) {
      console.log(
        "[Socket] Token already matches after awaiting in-flight connection",
      );
      return;
    }

    // If socket is connected and token differs, force disconnect and reconnect
    if (isCurrentlyConnected && this.lastToken !== null && newToken) {
      console.log("[Socket] Token changed while connected, forcing reconnect");
      // Disconnect the socket directly without clearing connectionParams
      this.socket?.disconnect();
      // Reset connection state to allow reconnect
      this.wasConnected = false;
      // Wait for disconnect to complete
      await this.delay(100);
    }

    // Update lastToken to the new token AFTER handling reconnect
    this.lastToken = newToken;

    if (newToken && connectionParams) {
      // Token is available - connect or reconnect
      console.log("[Socket] Connecting with new token");
      this.connect(connectionParams).catch((error) => {
        console.error("[Socket] Failed to connect with new token:", error);
      });
    } else if (!newToken) {
      // Token removed - disconnect
      console.log("[Socket] Token removed, disconnecting");
      this.disconnect();
    }
  }

  // ===========================================================================
  // SOCKET EVENT LISTENERS
  // ===========================================================================

  private setupSocketListeners(): void {
    this.socket.on("connected", (data: { id?: string }) => {
      if (!data?.id) return;

      console.log("[Socket] Connected:", data.id);
      this.wasConnected = true;
      pubSub.publish(EmitContext.CONNECTED, data);

      // Track socket connected event
      const wsUrl = process.env.PUBLIC_U_WEB_SOCKET_URL as string;
      if (wsUrl) {
        trackSocketEvent(
          SocketEventType.CONNECTED,
          wsUrl,
          undefined,
          this.connectionParams?.userId,
        ).catch(() => {
          // Tracking error already logged in trackSocketEvent
        });
      }
    });

    this.socket.on("disconnect", (reason?: string) => {
      console.log("[Socket] Disconnected", reason ? `: ${reason}` : "");
      this.wasConnected = false;
      pubSub.publish(EmitContext.DISCONNECT);

      // Track socket disconnected event
      const wsUrl = process.env.PUBLIC_U_WEB_SOCKET_URL as string;
      if (wsUrl) {
        trackSocketEvent(
          SocketEventType.DISCONNECTED,
          wsUrl,
          reason,
          this.connectionParams?.userId,
        ).catch(() => {
          // Tracking error already logged in trackSocketEvent
        });
      }
    });

    this.socket.on("reconnect", () => {
      console.log("[Socket] Reconnected");
      this.wasConnected = true;
      pubSub.publish(EmitContext.RECONNECT);
    });

    this.socket.on("reconnect_attempt", () => {
      console.log("[Socket] Reconnect attempt");

      // Track socket reconnecting event
      const wsUrl = process.env.PUBLIC_U_WEB_SOCKET_URL as string;
      if (wsUrl) {
        trackSocketEvent(
          SocketEventType.RECONNECTING,
          wsUrl,
          undefined,
          this.connectionParams?.userId,
        ).catch(() => {
          // Tracking error already logged in trackSocketEvent
        });
      }
    });

    this.socket.on("connect_error", (error: unknown) => {
      console.error("[Socket] Connection error:", error);

      // Track socket failed event
      const wsUrl = process.env.PUBLIC_U_WEB_SOCKET_URL as string;
      if (wsUrl) {
        trackSocketEvent(
          SocketEventType.FAILED,
          wsUrl,
          error,
          this.connectionParams?.userId,
        ).catch(() => {
          // Tracking error already logged in trackSocketEvent
        });
      }
    });

    this.socket.on("error", (error: unknown) => {
      console.error("[Socket] Error:", error);

      // @pw-tech/socket-client dispatches "error" (not "connect_error") for WebSocket failures
      // e.g. HTTP Authentication failed, connection refused
      const wsUrl = process.env.PUBLIC_U_WEB_SOCKET_URL as string;
      if (wsUrl) {
        trackSocketEvent(
          SocketEventType.FAILED,
          wsUrl,
          error,
          this.connectionParams?.userId,
        ).catch(() => {
          // Tracking error already logged in trackSocketEvent
        });
      }
    });

    // Route all EmitContext events to socketListener
    Object.values(EmitContext).forEach((context) => {
      this.socket.on(context, (event: unknown) => {
        socketListener.route(context, event);
      });
    });
  }

  // ===========================================================================
  // STATE MONITOR (Polling fallback for missed events)
  // ===========================================================================

  private startStateMonitor(): void {
    this.stopStateMonitor();
    this.wasConnected = this.socket?.isConnected ?? false;

    this.stateMonitorInterval = setInterval(() => {
      this.checkConnectionState();
    }, CONFIG.STATE_MONITOR_INTERVAL_MS);
  }

  private stopStateMonitor(): void {
    if (this.stateMonitorInterval) {
      clearInterval(this.stateMonitorInterval);
      this.stateMonitorInterval = null;
    }
  }

  private checkConnectionState(): void {
    if (!this.socket) return;

    const isConnected = this.socket.isConnected;
    const isOnline = navigator?.onLine ?? true;

    // Detect disconnect
    if (this.wasConnected && (!isConnected || !isOnline)) {
      console.log("[Socket] State monitor: disconnected");
      this.wasConnected = false;
      pubSub.publish(EmitContext.DISCONNECT);
    }
    // Detect reconnect
    else if (!this.wasConnected && isConnected && isOnline) {
      console.log("[Socket] State monitor: reconnected");
      this.wasConnected = true;
      pubSub.publish(EmitContext.RECONNECT);
    }
  }

  // ===========================================================================
  // NETWORK LISTENERS (Online/Offline)
  // ===========================================================================

  private setupNetworkListeners(): void {
    const isServiceWorker =
      typeof self !== "undefined" && typeof window === "undefined";
    if (!isServiceWorker) return;

    this.onlineHandler = () => {
      console.log("[Socket] Network online");
      if (this.connectionParams && !this.socket?.isConnected) {
        this.connect(this.connectionParams);
      }
    };

    this.offlineHandler = () => {
      console.log("[Socket] Network offline");
      if (this.wasConnected) {
        this.wasConnected = false;
        pubSub.publish(EmitContext.DISCONNECT);
      }
    };

    self.addEventListener("online", this.onlineHandler);
    self.addEventListener("offline", this.offlineHandler);
  }

  private removeNetworkListeners(): void {
    const isServiceWorker =
      typeof self !== "undefined" && typeof window === "undefined";
    if (!isServiceWorker) return;

    if (this.onlineHandler) {
      self.removeEventListener("online", this.onlineHandler);
      this.onlineHandler = null;
    }
    if (this.offlineHandler) {
      self.removeEventListener("offline", this.offlineHandler);
      this.offlineHandler = null;
    }
  }

  // ===========================================================================
  // KEEPALIVE ALARM (Service Worker wake)
  // ===========================================================================

  private setupKeepaliveAlarm(): void {
    const isServiceWorker =
      typeof self !== "undefined" && typeof window === "undefined";
    if (!isServiceWorker || typeof chrome?.alarms === "undefined") return;

    this.alarmHandler = (alarm) => {
      if (alarm.name === CONFIG.KEEPALIVE_ALARM_NAME) {
        this.onKeepaliveAlarm();
      }
    };

    chrome.alarms.onAlarm.addListener(this.alarmHandler);
    chrome.alarms.create(CONFIG.KEEPALIVE_ALARM_NAME, {
      periodInMinutes: CONFIG.KEEPALIVE_INTERVAL_MINUTES,
    });
  }

  private removeKeepaliveAlarm(): void {
    if (typeof chrome?.alarms === "undefined") return;

    chrome.alarms.clear(CONFIG.KEEPALIVE_ALARM_NAME);
    if (this.alarmHandler) {
      chrome.alarms.onAlarm.removeListener(this.alarmHandler);
      this.alarmHandler = null;
    }
  }

  private onKeepaliveAlarm(): void {
    if (!this.connectionParams) return;

    const isOnline = navigator?.onLine ?? true;
    const isConnected = this.socket?.isConnected ?? false;

    if (!isConnected && isOnline) {
      console.log("[Socket] Keepalive: reconnecting");
      this.connect(this.connectionParams);
    }
  }

  // ===========================================================================
  // UTILITIES
  // ===========================================================================

  private stopAllMonitors(): void {
    this.stopStateMonitor();
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default SocketService;

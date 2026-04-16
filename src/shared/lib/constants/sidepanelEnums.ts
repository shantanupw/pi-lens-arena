/**
 * Sidepanel Option IDs
 * Enum for all available sidepanel options
 */
export enum SidepanelOptionId {
  POLLS = "polls",
  RESOURCES = "resources",
  QUIZ = "quiz",
  PYQS = "pyqs",
  ASK_AI = "ask-ai",
}

/**
 * Chrome Runtime Message Actions
 * Enum for all message actions used in chrome.runtime.sendMessage
 */
export enum MessageAction {
  GET_TOKEN = "getToken",
  GET_USER_DETAILS = "getUserDetails",
  GET_VIDEO_ENTITY = "getVideoEntity",
  REQUEST_VIDEO_ENTITY = "requestVideoEntity",
  VIDEO_ENTITY_UPDATE = "videoEntityUpdate",
  OPEN_SIDE_PANEL = "openSidePanel",
  CLOSE_SIDE_PANEL = "closeSidePanel",
  GET_SIDEPANEL_STATE = "getSidepanelState",
  TOGGLE_EXTENSION = "toggleExtension",
  USER_DETAILS_UPDATE = "userDetailsUpdate",
  CONNECT_SOCKET = "connectSocket",
  DISCONNECT_SOCKET = "disconnectSocket",
  CHECK_SOCKET_STATUS = "checkSocketStatus",
  SOCKET_EVENT = "socketEvent",
  VIDEO_RESOURCES = "videoResources",
  GET_VIDEO_CURRENT_TIME = "getVideoCurrentTime",
  VIDEO_ACTIVITY_CREATED = "videoActivityCreated",
  SYNC_VIDEO_ACTIVITY_FROM_URL = "syncVideoActivityFromUrl",
  STORE_PENDING_ACTIVITY_ID = "storePendingActivityId",
  SHOW_RESUME_POLL_NOTIFICATION = "showResumePollNotification",
  TRACK_GA_EVENT = "trackGaEvent",
  HIDE_NOTIFICATION = "hideNotification",
  CLOSE_DROPDOWN = "closeDropdown",
  REQUEST_MIC_PERMISSION = "requestMicPermission",
  // AskAi voice input
  ASKAI_VOICE_START = "askAiVoiceStart",
  ASKAI_VOICE_STOP = "askAiVoiceStop",
  ASKAI_VOICE_TRANSCRIPT_UPDATE = "askAiVoiceTranscriptUpdate",
  ASKAI_VOICE_ERROR = "askAiVoiceError",
  ASKAI_CAPTURE_SCREENSHOT = "askAiCaptureScreenshot",
  PAUSE_VIDEO_FOR_ASK_AI = "pauseVideoForAskAi",
  // Video Activity events (POST only: on play, seek, navigate/destroy)
  VIDEO_PLAYED = "videoPlayed",
  VIDEO_SEEKED = "videoSeeked",
  VIDEO_ACTIVITY_LEAVE = "videoActivityLeave",
  // Unleash feature flags
  GET_UNLEASH_FLAGS = "getUnleashFlags",
  // Global state (pi_lens_global_state)
  GET_GLOBAL_STATE = "getGlobalState",
  UPDATE_GLOBAL_STATE = "updateGlobalState",
  GLOBAL_STATE_CHANGED = "globalStateChanged",
}

/**
 * Chrome Storage Keys
 * Enum for all chrome.storage.local keys used in the extension
 */
export enum StorageKey {
  TOKEN_CONTEXT = "TOKEN_CONTEXT",
  USER_DETAILS = "user",
  SIDEPANEL_OPTION = "SIDEPANEL_OPTION",
  SIDEPANEL_VIDEO_ID = "SIDEPANEL_VIDEO_ID",
  EXTENSION_ENABLED = "EXTENSION_ENABLED",
  SIDEPANEL_ACTIVE_OPTION = "SIDEPANEL_ACTIVE_OPTION",
  SIDEPANEL_ACTIVE_HASH_PATH = "SIDEPANEL_ACTIVE_HASH_PATH",
  PI_LENS_GLOBAL_STATE = "PI_LENS_GLOBAL_STATE",
  ASKAI_SCREENSHOT = "ASKAI_SCREENSHOT",
  ASKAI_SCREENSHOT_TIME = "ASKAI_SCREENSHOT_TIME",
  /** Ask AI floating-dropdown intro coachmark completion (structured: completedAt + source) */
  ASK_AI_INTRO_COACHMARK = "ASK_AI_INTRO_COACHMARK",
  /** True once the user has sent at least one Ask AI user message (chrome.storage.local boolean) */
  ASK_AI_USER_HAS_SENT_QUERY = "ASK_AI_USER_HAS_SENT_QUERY",
  /** True once the user dismissed the "Stuck anywhere?" coachmark (chrome.storage.local boolean) */
  ASK_AI_STUCK_ANYWHERE_COACHMARK_DISMISSED = "ASK_AI_STUCK_ANYWHERE_COACHMARK_DISMISSED",
  /** Firebase kill switch for the Ask AI feature (chrome.storage.local boolean, default true) */
  ASK_AI_FEATURE_ENABLED = "ASK_AI_FEATURE_ENABLED",
  /** True once the user has clicked the Ask AI option at least once (chrome.storage.local boolean) */
  ASK_AI_HAS_CLICKED = "ASK_AI_HAS_CLICKED",
  /** Persisted Resources sub-view state so nested views survive sidepanel close/reopen */
  RESOURCES_SUB_VIEW_STATE = "RESOURCES_SUB_VIEW_STATE",
  /** Number of times the STT "edit text" nudge has been shown (chrome.storage.local number) */
  STT_EDIT_NUDGE_SHOWN_COUNT = "STT_EDIT_NUDGE_SHOWN_COUNT",
}

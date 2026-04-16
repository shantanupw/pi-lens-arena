enum EmitContext {
  WHITEBOARD = "whiteboard",
  CHAT = "chat",
  POLL = "poll",
  PREMIUM_COHORT = "premium_cohort",
  PATHSHALA = "pathshala",
  ONSTAGE = "onstage",
  USER_CONFIG = "user_config",
  CONNECTED = "connected",
  RECONNECT = "reconnect",
  RECONNECT_ATTEMPT = "reconnect_attempt",
  DISCONNECT = "disconnect",
  CHANGE_LOADING_SCREEN = "changeLoadingScreen",
  META = "meta",
  HANDRAISE = "handraise",
  USER_SESSION = "user_session",
  ERROR = "error",
  CUSTOM_EVENT = "custom_event",
  EMOJI = "emoji",
  ANIMATION = "animation",
  BADGE = "badge",
  RECOMMENDATION = "recommendation",
  USER_NOTIFICATION = "user_notification",
  MIC_CAM_INFO = "mic-cam-info",
  USER_KICKOUT = "user_kickout",
}

enum StudentList {
  CONNECT = "CONNECT",
  DISCONNECT = "DISCONNECT",
  RECEIVE_STUDENT_CONFIG = "RECEIVE_STUDENT_CONFIG",
  MULTIPLE_CONNECTION = "MULTIPLE_CONNECTION",
  USER_INFO = "USER_INFO",
}

enum KickoutEventType {
  USER_WARN = "USER_WARN",
  USER_KICKOUT = "USER_KICKOUT",
}

enum SCREEN_SHARE {
  START = "SCREENSHARE_START",
  STOP = "SCREENSHARE_STOP",
}

enum OnStage {
  ONSTAGE_REQUEST = "ONSTAGE_REQUEST",
  ONSTAGE_STUDENT_ACCEPTED = "ONSTAGE_STUDENT_ACCEPTED",
  ONSTAGE_STUDENT_DENIED = "ONSTAGE_STUDENT_DENIED",
  ONSTAGE_TEACHER_ACCEPTED = "ONSTAGE_TEACHER_ACCEPTED",
  CAMERA_ENABLED = "CAMERA_ENABLED",
  MIC_ENABLED = "MIC_ENABLED",
  ONSTAGE_REMOVE = "ONSTAGE_REMOVE",
  ONSTAGE_LEAVE = "ONSTAGE_LEAVE",
  ONSTAGE_TEACHER_DENIED = "ONSTAGE_TEACHER_DENIED",
  MIC_ENABLED_ALL_CLASS = "MIC_ENABLED_ALL_CLASS",
  TEACHER_VIDEO_POSTION_UPDATE = "TEACHER_VIDEO_POSITION_UPDATE",
  ONSTAGE_REQUEST_ALL = "ONSTAGE_REQUEST_ALL",
  ONSTAGE_REMOVE_ALL = "ONSTAGE_REMOVE_ALL",
  MIC_ENABLED_RESPONSE = "MIC_ENABLED_RESPONSE",
}

enum metaType {
  CLASS_START = "CLASS_START",
  CLASS_STOP = "CLASS_STOP",
  USER_COUNT = "USER_COUNT",
}

enum PremiumCohortType {
  MULTIPLE_CONNECTION = "MULTIPLE_CONNECTION",
}

enum USER_CONFIG {
  PERMISSION_UPDATE = "PERMISSION_UPDATE",
  RECEIVE_USER_CONFIG = "RECEIVE_USER_CONFIG",
  CONFIG_VIEW_REQUEST = "CONFIG_VIEW_REQUEST",
  CONFIG_VIEW_RESPONSE = "CONFIG_VIEW_RESPONSE",
  REMOTE_CONFIG_UPDATE_REQUEST = "REMOTE_CONFIG_UPDATE_REQUEST",
}

enum ChatEvents {
  ADD = "add",
  ENABLE = "enable",
  DISABLE = "disable",
  DELETE = "delete",
  SCHEDULE_CHAT_BLOCK = "schedule_chat_block",
  SCHEDULE_CHAT_UNBLOCK = "schedule_chat_unblock",
  BATCH_CHAT_BLOCK = "batch_chat_block",
  BATCH_CHAT_UNBLOCK = "batch_chat_unblock",
  USER_BLOCK = "block",
  PIN_CHAT = "pin",
  UNPIN_CHAT = "unpin",
  PROFANE_WARN = "profane_warn",
}

enum TabOptions {
  LIVE_CHAT = "Live chat",
  STUDENTS = "Students",
}

enum SentimentsMeta {
  CONFIG = "CONFIG",
  HIDE_SECTION = "HIDE_SECTION",
  RESET_COUNTS = "RESET_COUNTS",
  SHOW_SECTION = "SHOW_SECTION",
  RECEIVE = "RECEIVE",
  TEXT = "TEXT",
  YES = "Yes",
  NO = "No",
  TRUE = "true",
  FALSE = "false",
  INCREMENT_YES = "INCREMENT_YES",
  INCREMENT_NO = "INCREMENT_NO",
  MACHINE_USER = "MACHINE_USER",
  TRENDING = "TRENDING",
}
enum ChatsStates {
  BLOCK = "block",
  PROFANE = "profane",
  PROFANE_WARN = "profane_warn",
  PERMANENT_BLOCK = "permanent_block",
  DISABLE = "disable",
  CLOSED = "closed",
}

enum ReportMessages {
  REPORT_ISSUE = "Tell us about the issue",
  FOLLOW_STEPS = "Please follow the below steps to get your issue fixed:",
  DOWNLOAD = "Download the latest version of your Browser",
  NETWORK = "Check your network connectivity",
  REFRESH = "Refresh the page",
  CACHE_CLEAR = "Clear cache/data of your browser",
  LOG = "Log out & Log in",
  NOTE = "Note: To hard refresh, press CTRL/CMD + SHIFT + R",
}

enum HandraiseTypes {
  HANDRAISE_REQUEST = "HANDRAISE_REQUEST", //
  HANDRAISE_REMOVE_REQUEST = "HANDRAISE_REMOVE_REQUEST",
  HANDRAISE_ACCEPT = "HANDRAISE_ACCEPT",
  HANDRAISE_REJECT = "HANDRAISE_REJECT",
  HANDRAISE_REMOVE_ALL_REQUEST = "HANDRAISE_REMOVE_ALL_REQUEST",
}

enum SentimentTypes {
  DISABLE = "false",
  ENABLE = "true",
}

enum OnStageRecommendTypes {
  ADD_TO_RECOMMENDATION = "ADD_TO_RECOMMENDATION",
  REMOVE_FROM_RECOMMENDATION = "REMOVE_FROM_RECOMMENDATION",
  UPDATION_IN_RECOMMENDATION = "UPDATION_IN_RECOMMENDATION",
  REMOVE_ALL_FROM_RECOMMENDATION = "REMOVE_ALL_FROM_RECOMMENDATION",
}

enum NotificationTypes {
  ERROR_NOTIFICATION = "ERROR_NOTIFICATION",
}

export {
  ChatEvents,
  ChatsStates,
  EmitContext,
  HandraiseTypes,
  KickoutEventType,
  metaType,
  NotificationTypes,
  OnStage,
  OnStageRecommendTypes,
  PremiumCohortType,
  ReportMessages,
  SCREEN_SHARE,
  SentimentsMeta,
  SentimentTypes,
  StudentList,
  TabOptions,
  USER_CONFIG,
};

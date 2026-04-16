// Pi Lens Specific Google Analytics Events
// All custom events as per the specification

import { GAEventParams } from "./types";

/**
 * ============================================
 * PI LENS CUSTOM EVENT NAMES
 * ============================================
 */

export enum PiLensEventName {
  // Page Navigation
  PAGE_NAVIGATE = "pi_lens_page_navigate",

  // Phone Number Page
  PHONE_NUMBER_PAGE_ACTION = "pi_lens_phone_number_page_action",
  SIGNUP_SUCCESS = "pi_lens_signup_success",

  // Onboarding
  ONBOARDING_PAGE_ACTION = "pi_lens_onboarding_page_action",
  ONBOARDING_COMPLETED = "pi_lens_onboarding_completed",

  // Permissions
  PERMISSIONS_ACTION = "pi_lens_permissions_action",

  // Launch
  LAUNCH = "pi_lens_launch",

  // Home Page
  HOME_PAGE_ACTION = "pi_lens_home_page_action",
  HOME_VIEW_HISTORY_ACTION = "pi_lens_home_view_history_action",

  // Account
  ACCOUNT_ACTION = "pi_lens_account_action",
  LOGOUT = "pi_lens_logout",

  // Overlay
  OVERLAY_TRANSITIONS = "pi_lens_overlay_transitions",
  OVERLAY_TOOL_CLICK = "pi_lens_overlay_tool_click",
  OVERLAY_NOTIFICATIONS = "pi_lens_overlay_notifications",

  // Polls
  POLLS = "pi_lens_polls",
  POLL_ACTION = "pi_lens_poll_action",

  // Resources
  RESOURCES_PAGE_NAVIGATE = "pi_lens_resources_page_navigate",
  RESOURCES_PAGE_ACTION = "pi_lens_resources_page_action",

  // Video Content
  VIDEO_PYQ_ACTIONS = "pi_lens_video_pyq_actions",
  VIDEO_QUIZ_ACTIONS = "pi_lens_video_quiz_actions",

  // Ask AI
  ASKAI_CLICK = "pilens_askai_click",
  ASKAI_INTRO_ACTION = "pilens_askai_intro_action",
  ASKAI_STOP_STREAMING = "pilens_askai_stop_streaming",
  ASKAI_HOW_IT_WORKS_OPENED = "pilens_askai_howItWorks_opened",
  ASKAI_OFFLINE_SHOWN = "pilens_askai_offline_shown",
  ASKAI_NUDGE_SHOWN = "pilens_askai_nudge_shown",
  ASKAI_STT_EDIT = "pilens_askai_stt_edit",
  ASKAI_PANEL_CLOSED = "pilens_askai_panel_closed",
}

/**
 * ============================================
 * EVENT PARAMETER TYPES
 * ============================================
 */

// Page Navigate Event
export interface PiLensPageNavigateParams extends GAEventParams {
  pseudoid?: string; // only for phone no page
  userid?: string; // all pages except phone no page
  auth_type?: "signup" | "login";
  page_name:
    | "phone_number_page"
    | "onboarding_page"
    | "permissions_page"
    | "home_page"
    | "view_history_page"
    | "account_page";
  watch_history_count?: number; // for home_page & view_history_page
  default_video_url?: string; // for home_page
  default_video_id?: string; // for home_page
  platform: "app" | "web";
}

// Phone Number Page Action
export interface PiLensPhoneNumberPageActionParams extends GAEventParams {
  action:
    | "entered_phone"
    | "submitted_phone"
    | "verification_method_click"
    | "otp_requested"
    | "otp_submitted"
    | "otp_help_click";
  user_pseudoid: string;
  auth_type: "signup" | "login";
  country_code: string; // +91 & other
  method?: "normal" | "truecaller" | "google_auth"; // for action otp_help_click
  otp_request_type?: "send" | "resend"; // for action otp_requested
  otp_source?: "auto" | "whatsapp"; // for action otp_requested
  otp_request_status?: "success" | "failed"; // for action otp_requested
  otp_request_failure_reason?: string; // for action otp_requested
  otp_submission_status?: "success" | "failed"; // for action otp_submitted
  otp_submission_failure_reason?: string; // for action otp_submitted
}

// Signup Success
export interface PiLensSignupSuccessParams extends GAEventParams {
  userid: string;
  new_user: boolean;
  login_source: "standard" | "whatsapp" | "truecaller" | "google_auth";
}

// Onboarding Page Action
export interface PiLensOnboardingPageActionParams extends GAEventParams {
  action: "name_submit" | "class_submit" | "goal_submit";
  userid: string;
  selection_type: "name" | "class" | "goal" | "subgoal";
  selected_value: string; // entered name/ entered_class / entered goal/ entered subgoal
}

// Onboarding Completed
export interface PiLensOnboardingCompletedParams extends GAEventParams {
  userid: string;
  new_user: boolean; // new to pw platform
  name: string;
  class: string;
  goal: string;
  subgoal?: string;
}

// Permissions Action
export interface PiLensPermissionsActionParams extends GAEventParams {
  userid: string;
  permission_name:
    | "notifications"
    | "background_run"
    | "display_over_other_apps"
    | "usage";
  action: "allowed" | "not_allowed" | "revoked";
}

// Launch
export interface PiLensLaunchParams extends GAEventParams {
  userid: string;
  redirection_url: string; // url of the video where a user is redirected upon launching
  target_video_id: string;
  class: string;
  goal: string;
  subgoal?: string;
}

// Home Page Action
export interface PiLensHomePageActionParams extends GAEventParams {
  action:
    | "launch_yt_click"
    | "view_history_click"
    | "home_click"
    | "account_click";
  userid: string;
  default_video_url?: string; // for action launch_yt_click
  default_video_id?: string; // for action launch_yt_click
  source?: string; // for action launch_yt_click
  watch_history_count?: number; // for action view_history_click
}

// Home View History Action
export interface PiLensHomeViewHistoryActionParams extends GAEventParams {
  userid: string;
  action: "video_click" | "quiz_played_click" | "pyqs_started_click";
  video_id: string;
  section: "today" | "yesterday" | "thisweek";
}

// Account Action
export interface PiLensAccountActionParams extends GAEventParams {
  userid: string;
  action:
    | "personal_info_click"
    | "rate_app_click"
    | "privacy_policy_click"
    | "settings_click"
    | "logout_click"
    | "share_now_click"
    | "stop_pi_lens_click";
}

// Logout
export interface PiLensLogoutParams extends GAEventParams {
  userid: string;
}

// Overlay Transitions
export interface PiLensOverlayTransitionsParams extends GAEventParams {
  userid: string;
  event: "appear" | "disappear" | "hide" | "show" | "expanded" | "collapsed";
  position: "left" | "right";
  mode: "half" | "full";
  video_state: "playing" | "paused" | "no_video";
  video_type: "live" | "recorded";
  screen_orientation: "portrait" | "landscape";
  dormant_duration?: number; // if overlay_state is hide, time till the overlay was hidden
  hide_reason?:
    | "yt_background"
    | "extension_disabled"
    | "app_killed"
    | "user_drag_hide"
    | "dormant";
  prev_state?: string; // for expand/collapse
}

// Overlay Tool Click
export interface PiLensOverlayToolClickParams extends GAEventParams {
  userid: string;
  videoid: string;
  video_state: "playing" | "paused" | "no_video";
  video_type: "live" | "recorded";
  mode: "half" | "full";
  tool: "quiz" | "notes" | "pyqs" | "resources" | "polls";
  action: "open_in_overlay" | "open_in_app" | "redirect";
}

// Overlay Notifications
export interface PiLensOverlayNotificationsParams extends GAEventParams {
  userid: string;
  videoid: string;
  video_state: "playing" | "paused" | "no_video";
  video_type: "live" | "recorded";
  notification: string; // "poll_started" | "resume_poll" | "video not eligible" | etc.
  poll_expiry_reason?: "organic_time_expiry" | "paused_time_expiry";
}

// Polls
export interface PiLensPollsParams extends GAEventParams {
  userid: string;
  poll_type: "live" | "recorded";
  options: string;
}

// Poll Action
export interface PiLensPollActionParams extends GAEventParams {
  userid: string;
  poll_type: "live" | "recorded";
  poll: string; // questions asked
  options: string; // poll options
  action:
    | "viewed"
    | "option_selected"
    | "submitted"
    | "result_page_viewed"
    | "leaderboard_viewed"
    | "back_button_click";
  option_selected?: string; // option selected by the user
  result?: "correct" | "incorrect" | "partially_correct"; // for action result_page_viewed
  platform: "dweb" | "mweb" | "app";
}

// Resources Page Navigate
export interface PiLensResourcesPageNavigateParams extends GAEventParams {
  userid: string;
  page_name:
    | "video_details_page"
    | "video_summary_page"
    | "mind_map_notes"
    | "short_notes"
    | "formula_chart"
    | "ncert_solutions"
    | "alakh_sir_notes"
    | "lecture_slides"
    | "other_contents"
    | "pyqs_page"
    | "quiz_page";
  videoid: string;
  video_state: "playing" | "paused" | "no_video";
  video_type: "live" | "recorded";
  playback_speed: string; // 1x/2x etc
  playback_quality: string;
  orientation: "portrait" | "landscape";
  mode: "half" | "full";
}

// Resources Page Action
export interface PiLensResourcesPageActionParams extends GAEventParams {
  userid: string;
  page_name:
    | "video_details_page"
    | "video_summary_page"
    | "mind_map_notes_page"
    | "short_notes_page"
    | "formula_chart_page"
    | "ncert_solutions_page"
    | "alakh_sir_notes_page"
    | "lecture_slides_page"
    | "other_contents_page";
  action: string; // various actions based on page
  section?: "related_content" | "additional_resources";
  feedback?: "upvote" | "downvote"; // for action upvote_downvote_click
  chapter?: string; // for action chapter_selected
}

// Video PYQ Actions
export interface PiLensVideoPyqActionsParams extends GAEventParams {
  userid: string;
  pyq_type: "single_exam" | "multiple_exam";
  action:
    | "view_pyq"
    | "practice_pyq_click"
    | "resume_pyq_click"
    | "reattempt_pyq_click"
    | "exam_select_click"
    | "feedback_click"
    | "download_pyq";
  feedback?: "upvote" | "downvote"; // for action upvote_downvote_click
  chapter?: string; // for action chapter_selected
  exams_shown?: string; // exams shown on top
  exam_selected?: string; // exam selected by user
  rating?: number; // for_feedback_click
}

// Video Quiz Actions
export interface PiLensVideoQuizActionsParams extends GAEventParams {
  userid: string;
  pyq_type?: "single_exam" | "multiple_exam";
  action:
    | "start_quiz_click"
    | "resume_quiz_click"
    | "reattempt_quiz_click"
    | "feedback_click";
  feedback?: "upvote" | "downvote";
  questions_count?: number;
  attempted_count?: number; // exams shown on top
  correct_count?: number; // exam selected by user
  rating?: number; // for_feedback_click
}

// Common event properties reusable across future events
export interface PiLensCommonEventParams extends GAEventParams {
  video_url: string;
  platform: string;
  session_id: string;
  user_id: string;
}

// Ask AI Click
export interface PiLensAskAiClickParams extends PiLensCommonEventParams {
  has_transcript: boolean;
  is_first_time: boolean;
}

// Ask AI Intro Action (coachmark dismiss)
export interface PiLensAskAiIntroActionParams extends PiLensCommonEventParams {
  action: "close" | "try_now";
}

// Ask AI Stop Streaming
export interface PiLensAskAiStopStreamingParams extends PiLensCommonEventParams {
  conversation_turn: number;
}

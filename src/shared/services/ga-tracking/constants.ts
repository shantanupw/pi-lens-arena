// GA Tracking Constants

// Read from environment variables with fallback
export const GA_MEASUREMENT_ID = process.env.PUBLIC_GA_MEASUREMENT_ID as string;
export const GA_API_KEY = process.env.PUBLIC_GA_API_KEY as string;
export const GA_COLLECT_ENDPOINT = "https://www.google-analytics.com/g/collect";
export const GA_CID_STORAGE_KEY = "PI_LENS_GA_CID";

// Event Names
export enum GAEventName {
  FLOATING_ICON_DROPDOWN_OPEN = "floating_icon_dropdown_open",
  FLOATING_ICON_CLICK = "floating_icon_click",
  SIDEPANEL_OPEN = "sidepanel_open",
  SIDEPANEL_OPTION_CLICK = "sidepanel_option_click",
  PI_LENS_APP_INSTALL = "pi_lens_app_install",
  PI_LENS_WEB_EXTENSION_INSTALL = "pi_lens_web_extension_install",
  PI_LENS_PAGE_NAVIGATE = "pi_lens_page_navigate",
  PI_LENS_PHONE_NUMBER_PAGE = "pi_lens_phone_number_page",
  PI_LENS_PHONE_NUMBER_ENTERED = "pi_lens_phone_number_entered",
  PI_LENS_PHONE_NUMBER_SUBMIT = "pi_lens_phone_number_submit",
  PI_LENS_PHONE_NUMBER_VERIFICATION_METHOD_CLICKED = "pi_lens_phone_number_verification_method_clicked",
  PI_LENS_OTP_REQUESTED = "pi_lens_otp_requested",
  PI_LENS_OTP_REQUEST_RESULTS = "pi_lens_otp_request_results",
  PI_LENS_OTP_SUBMITTED = "pi_lens_otp_submitted",
  PI_LENS_OTP_HELP_CLICK = "pi_lens_otp_help_click",
  PI_LENS_SIGNUP_SUCCESS = "pi_lens_signup_success",
  PI_LENS_ONBOARDING_PAGE = "pi_lens_onboarding_page",
  PI_LENS_NAME_SUBMIT = "pi_lens_name_submit",
  PI_LENS_CLASS_SUBMIT = "pi_lens_class_submit",
  PI_LENS_GOAL_SUBMIT = "pi_lens_goal_submit",
  PI_LENS_ONBOARDING_COMPLETED = "pi_lens_onboarding_completed",
  PI_LENS_PERMISSIONS_ACTION = "pi_lens_permissions_action",
  PI_LENS_LAUNCH = "pi_lens_launch",
  PI_LENS_HOME_PAGE_VIEW = "pi_lens_home_page_view",
  PI_LENS_HOME_LAUNCH_YT_CLICK = "pi_lens_home_launch_yt_click",
  PI_LENS_HOME_VIEW_HISTORY_CLICK = "pi_lens_home_view_history_click",
  PI_LENS_HOME_VIEW_HISTORY_ACTION = "pi_lens_home_view_history_action",
  PI_LENS_HOME_BUTTON_CLICK = "pi_lens_home_button_click",
  PI_LENS_ACCOUNT_BUTTON_CLICK = "pi_lens_account_button_click",
  PI_LENS_ACCOUNT_ACTION = "pi_lens_account_action",
  PI_LENS_LOGOUT = "pi_lens_logout",
  PI_LENS_OVERLAY_APPEARED = "pi_lens_overlay_appeared",
  PI_LENS_OVERLAY_STATE_CHANGE = "pi_lens_overlay_state_change",
  PI_LENS_OVERLAY_DISAPPEARED = "pi_lens_overlay_disappeared",
  PI_LENS_OVERLAY_EXPAND_COLLAPSE = "pi_lens_overlay_expand_collapse",
  PI_LENS_OVERLAY_TOOL_CLICK = "pi_lens_overlay_tool_click",
  PI_LENS_POLLS_VIEW = "pi_lens_polls_view",
  PI_LENS_POLL_ACTION = "pi_lens_poll_action",
  PI_LENS_RESOURCES_PAGE_ACTION = "pi_lens_resources_page_action",
  PI_LENS_VIDEO_PYQ_ACTIONS = "pi_lens_video_pyq_actions",
  PI_LENS_VIDEO_QUIZ_ACTIONS = "pi_lens_video_quiz_actions",
  PI_LENS_SOCKET_EVENT = "pi_lens_socket_event",
  PI_LENS_SEEKBAR_ICON_DROPDOWN_OPEN = "pi_lens_seekbar_icon_dropdown_open",
}

export function snakeCaseClick(str: string): string {
  const snake = str
    .replace(/([A-Z])/g, "_$1")
    .toLowerCase()
    .replace(/^_/, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_");
  return snake + "_click";
}

/**
 * API constants for authentication and user management
 * Based on pw-web-sdk patterns
 */

export const API_BASE_URL = process.env.PUBLIC_API_URL;

// Quiz / Student Engagement Core APIs
export const QUIZ_API_URLS = {
  // Base URL for quiz endpoints
  baseUrl: "student-engagement-core/private/v1/quiz",
  // Get quiz by ID (dynamic)
  getQuiz: (quizId: string) =>
    `student-engagement-core/private/v1/quiz/${quizId}`,
  // Submit answer endpoint
  submitAnswer: "student-engagement-core/private/v1/quiz/submit-answer",
  // Submit quiz endpoint
  submitQuiz: "student-engagement-core/private/v1/quiz/submit-quiz",
  // User status endpoint
  userStatus: "student-engagement-core/private/v1/quiz/user-status",
  // Refresh quiz endpoint (reset quiz status to not-started)
  refreshQuiz: "student-engagement-core/private/v1/quiz/refresh-quiz",
  // Report question endpoint (feedback/rating for questions)
  reportQuestion: "student-engagement-core/private/v1/quiz/report-question",
  // Quiz feedback endpoint (overall quiz feedback when exiting)
  quizFeedback: "student-engagement-core/private/v1/quiz/quiz-feedback",
  // Resume quiz endpoint (get details of an in-progress attempt)
  resumeQuiz: "student-engagement-core/private/v1/quiz/resume-quiz",
  // Quiz play status endpoint (get status of user's quizzes for a video)
  quizPlayStatus: "student-engagement-core/private/v1/quiz/quiz-play-status",
  // Add quiz endpoint (add a new quiz for the user)
  addQuiz: "student-engagement-core/private/v1/quiz/add-quiz",
} as const;

export const API_URLS = {
  // OTP endpoints
  getOtp: "/v1/users/get-otp",
  getOtpSecure: "/v1/users/get-otp-secure",
  getOtpV3: "v3/users/get-otp",
  getOtpV3Secure: "v3/users/get-otp-secure",

  // Auth endpoints
  login: `v3/oauth/token`,
  verifyToken: `/v3/oauth/verify-token`,
  refreshToken: "/v3/oauth/refresh-token",
  logout: "/v1/oauth/logout",

  // OTP resend
  resendOtp: (smsType: number) => `/v1/users/resend-otp?smsType=${smsType}`,
  resendOtpSecure: (smsType: number) =>
    `/v1/users/resend-otp-secure?smsType=${smsType}`,

  // User management
  registerUser: (orgId: string) => `/v1/users/register/${orgId}`,
  registerUserSecure: (orgId: string) => `/v1/users/register-secure/${orgId}`,
  registerUserV3: (orgId: string) => `v3/users/register/${orgId}`,
  registerUserV3Secure: (orgId: string) => `v3/users/register-secure/${orgId}`,
  updateUser: `/v1/users`,
  verifyOTP: (userId: string) => `v1/users/${userId}/verify-otp`,

  // Pi-Lens onboarding
  getOnboardingData: "pi-lens-service/on-boarding",
  getOnboardingConfig: "pi-lens-service/on-boarding/config",
  saveOnboarding: "pi-lens-service/on-boarding",

  // Terms and conditions
  termsAndConditions: (orgId: string) =>
    `/v1/organizations/${orgId}/privacy-policy`,

  // Poll endpoints
  upvotePoll: "v2/poll/upvote-poll",
  getActivePoll: (pollId: string) => `v2/poll/entity/${pollId}/active-poll`,

  // Leaderboard endpoints
  getLeaderboard: (entityId: string) =>
    `v2/poll/entity/${entityId}/leaderboard`,
  getLeaderboardSelf: (scheduleId: string) =>
    `v2/poll/entity/${scheduleId}/leaderboard/self`,
  getShowUserResult: (pollId: string) => `v2/poll/${pollId}/show-user-result`,

  // Video entity endpoints
  getVideoEntity: (videoId: string, process?: boolean) =>
    `pi-lens-service/video-entity/${videoId}${process ? "?process=true" : ""}`,

  // Rating endpoints
  getRatingTags: "/v1/ratings/rating-tags?platform=live_yt_poll",
  submitRating: "/v1/ratings",

  // Feedback endpoints
  submitFeedback: "pi-lens-service/v1/feedback",
  getFeedbackTags: (type: string) =>
    `pi-lens-service/v1/feedback/tags?type=${type}`,

  // Nebula feedback endpoints (Ask AI message thumbs)
  nebulaFeedback: "/v1/nebula/feedback",
} as const;

export const COUNTRY_CODES = {
  IN: "+91",
  US: "+1",
  UK: "+44",
  AU: "+61",
  JP: "+81",
} as const;

export const SMS_TYPE = {
  SMS: 0,
  WHATSAPP: 1,
  CALL: 2,
} as const;

// Organization and client configuration
export const AUTH_CONFIG = {
  organizationId:
    process.env.PUBLIC_ORGANISATION_ID || "5eb393ee95fab7468a79d189",
  clientId: process.env.PUBLIC_CLIENT_ID || "5eb393ee95fab7468a79d189",
  clientSecret:
    process.env.PUBLIC_CLIENT_SECRET || "97747b7449cbbc4b07df70bfe1b13f1c",
} as const;

/**
 * Unified Feedback Types
 * Shared types for the feedback tags API system
 */

/**
 * Supported feedback types across the application
 */
export enum FeedbackTypes {
  POLLS = "POLLS",
  RESOURCE = "RESOURCE",
  RESOURCE_ITEM = "RESOURCE_ITEM",
  RESOURCE_SUMMARY = "RESOURCE_SUMMARY",
  PYQS = "PYQS",
  QUIZ = "QUIZ",
  REPORT_QUESTION = "REPORT_QUESTION",
  REPORT_SOLUTION = "REPORT_SOLUTION",
}

/**
 * Feedback tag configuration for a specific rating value
 */
export interface FeedbackTagConfig {
  /**
   * Prompt text to display (e.g., "What did you dislike?")
   */
  prompt: string;
  /**
   * Array of feedback option strings
   */
  options: string[];
  /**
   * Whether this feedback type supports additional text input
   */
  supportsTextInput?: boolean;
}

/**
 * API response structure for feedback tags
 * rating_0: Tags for negative feedback (thumbs down, downvote, 1-3 stars)
 * rating_6: Tags for positive feedback (thumbs up, upvote, 4-6 stars)
 */
export interface FeedbackTagsResponse {
  success: boolean;
  statusCode: number;
  data: {
    rating_0?: FeedbackTagConfig;
    rating_6?: FeedbackTagConfig;
  };
}

/**
 * Normalized feedback tags data structure (data property from API response)
 */
export interface FeedbackTagsData {
  rating_0?: FeedbackTagConfig;
  rating_6?: FeedbackTagConfig;
}

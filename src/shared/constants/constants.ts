const CDN_URL = "https://static.pw.live";

// Asset constants - images, icons, and other static resources
// DEFAULT_AVATAR is now a React component. Use <ASSETS.DEFAULT_AVATAR size={40} /> instead of an image URL.
import Avatar from "../components/Avatar";
export const ASSETS = {
  DEFAULT_AVATAR: Avatar,
} as const;

// Report issue reasons for question feedback
export const REPORT_REASONS = [
  "Question image is not clear",
  "Question incorrect",
  "Question incomplete",
  "Correct option is not given",
  "Answer is not mapped correctly",
  "Topic was not covered in lecture",
  "Solution is not available",
  "Others",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

// Solution feedback reasons for positive feedback (upvote)
export const SOLUTION_UPVOTE_REASONS = [
  "Clear explanation",
  "Well structured",
  "Helpful diagrams/examples",
  "Easy to understand",
  "Others",
] as const;

// Solution feedback reasons for negative feedback (downvote)
export const SOLUTION_DOWNVOTE_REASONS = [
  "Explanation not clear",
  "Solution is incorrect",
  "Missing steps",
  "Poor formatting",
  "Doesn't match the question",
  "Others",
] as const;

export type SolutionUpvoteReason = (typeof SOLUTION_UPVOTE_REASONS)[number];
export type SolutionDownvoteReason = (typeof SOLUTION_DOWNVOTE_REASONS)[number];

// Resource feedback reasons for negative feedback (downvote)
export const RESOURCE_DOWNVOTE_REASONS = [
  "Not relevant to this video",
  "Too long",
  "Too short",
  "Hard to understand",
  "Can't read properly",
  "Incorrect concepts",
  "Missing concepts",
  "Took too long to load",
  "Can't download",
  "Others",
] as const;

export type ResourceDownvoteReason = (typeof RESOURCE_DOWNVOTE_REASONS)[number];

export const WATCH_HISTORY_FILTERS = {
  isPyqInProgress: "isPyqInProgress",
  isAiQuizInProgress: "isAiQuizInProgress",
};
/**
 * Enum for date tags used in watch history
 */
export enum DateTag {
  TODAY = "today",
  YESTERDAY = "yesterday",
  THIS_WEEK = "thisWeek",
  LAST_WEEK = "lastWeek",
  LAST_MONTH = "lastMonth",
  OLDER = "older",
  OTHER = "other",
}

/**
 * Mapping from date tag to display text
 */
export const DATE_TAG_DISPLAY_MAP: Record<string, string> = {
  [DateTag.TODAY]: "Today",
  [DateTag.YESTERDAY]: "Yesterday",
  [DateTag.THIS_WEEK]: "This Week",
  [DateTag.LAST_WEEK]: "Last Week",
  [DateTag.LAST_MONTH]: "Last Month",
  [DateTag.OLDER]: "Older",
  [DateTag.OTHER]: "Other",
};

/**
 * Get display text for a date tag
 * @param tag - The date tag (e.g., "lastWeek", "today")
 * @returns Formatted display text (e.g., "Last Week", "Today")
 */
export const getDateTagDisplayText = (tag: string): string => {
  // Check if tag exists in the map
  if (DATE_TAG_DISPLAY_MAP[tag]) {
    return DATE_TAG_DISPLAY_MAP[tag];
  }

  // Fallback: capitalize first letter and add space before capital letters
  return tag
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
};

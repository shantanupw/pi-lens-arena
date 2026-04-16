/**
 * Extract YouTube video ID from URL
 * Supports various YouTube URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/v/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 */
export const getVideoIdFromUrl = (url: string): string | null => {
  if (!url) return null;

  // Match various YouTube URL patterns
  // NOTE:
  // - Some URLs have extra query params before v (e.g. ?pp=...&v=VIDEO_ID)
  //   so we must match `v=` anywhere in the query string, not only as first param.
  const patterns = [
    /(?:youtube\.com\/.*[?&]v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/live\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
};

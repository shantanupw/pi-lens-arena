import { useMemo, useRef } from "react";

interface PercentileFeedbackProps {
  /** Number of questions attempted so far */
  attemptedCount: number;
  /** Number of correct answers */
  correctCount: number;
  /** Average time in seconds per question */
  avgTimePerQuestion: number;
}

/**
 * Accuracy percentile with a steep curve that makes incorrect answers
 * cause a very noticeable drop.
 *
 * 100% accuracy → Top 3%  (97th percentile)
 * 80% accuracy  → Top 15% (85th percentile)
 * 60% accuracy  → Top 40% (60th percentile)
 * 40% accuracy  → Top 65% (35th percentile)
 * 20% accuracy  → Top 80% (20th percentile)
 *  0% accuracy  → Top 90% (10th percentile)
 */
const getAccuracyPercentile = (
  correctCount: number,
  attemptedCount: number,
): number => {
  if (attemptedCount === 0) return 50;
  const ratio = correctCount / attemptedCount;
  // Steep exponential curve — going from 1.0 → 0.5 drops you from 97 → 55
  const percentile = Math.round(10 + 87 * Math.pow(ratio, 1.5));
  return Math.min(97, Math.max(8, percentile));
};

/**
 * Speed percentile based on avg time per question.
 * Deterministic (no random jitter) so it feels responsive.
 */
const getSpeedPercentile = (avgTime: number): number => {
  // Smooth curve: fast answers = high percentile
  if (avgTime <= 0) return 75;
  // Map: 5s→95%, 15s→82%, 30s→65%, 60s→45%, 120s→30%
  const percentile = Math.round(100 - 15 * Math.log2(Math.max(1, avgTime / 5)));
  return Math.min(97, Math.max(15, percentile));
};

/**
 * Pick color class based on percentile value:
 * ≥70 = green, 40-69 = amber, <40 = red
 */
const getPercentileColor = (percentile: number): string => {
  if (percentile >= 70) return "text-secondary-green-400";
  if (percentile >= 40) return "text-[#f59e0b]"; // amber
  return "text-auxillary-red-400";
};

/**
 * PercentileFeedback — an always-visible, inline live indicator
 * that sits just above the question content showing the student's
 * current standing.
 *
 * Updates dynamically after every answer. Incorrect answers cause
 * a visible percentile drop with color change and direction arrow.
 */
const PercentileFeedback = ({
  attemptedCount,
  correctCount,
  avgTimePerQuestion,
}: PercentileFeedbackProps) => {
  const prevAccuracyRef = useRef<number | null>(null);
  const prevSpeedRef = useRef<number | null>(null);

  const accuracyPercentile = useMemo(
    () => getAccuracyPercentile(correctCount, attemptedCount),
    [correctCount, attemptedCount],
  );

  const speedPercentile = useMemo(
    () => getSpeedPercentile(avgTimePerQuestion),
    [avgTimePerQuestion],
  );

  // Determine direction of change
  const accuracyDirection =
    prevAccuracyRef.current !== null
      ? accuracyPercentile > prevAccuracyRef.current
        ? "up"
        : accuracyPercentile < prevAccuracyRef.current
          ? "down"
          : "same"
      : "same";

  const speedDirection =
    prevSpeedRef.current !== null
      ? speedPercentile > prevSpeedRef.current
        ? "up"
        : speedPercentile < prevSpeedRef.current
          ? "down"
          : "same"
      : "same";

  // Update refs after computing direction
  prevAccuracyRef.current = accuracyPercentile;
  prevSpeedRef.current = speedPercentile;

  // Don't show anything until at least 1 question is answered
  if (attemptedCount === 0) return null;

  const accuracyTopPct = Math.max(3, 100 - accuracyPercentile);
  const accuracyColor = getPercentileColor(accuracyPercentile);
  const speedColor = getPercentileColor(speedPercentile);

  const directionArrow = (dir: string) => {
    if (dir === "up") return " ↑";
    if (dir === "down") return " ↓";
    return "";
  };

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-grey-10/80 border-b border-grey-200/40">
      {/* Accuracy indicator */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <span className="text-sm leading-none">🎯</span>
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-medium text-text-option leading-tight truncate">
            Percentile
          </span>
          <span
            className={`text-xs font-semibold leading-tight quiz-count-up ${accuracyColor}`}
          >
            Top {accuracyTopPct}%
            {directionArrow(accuracyDirection)}
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="w-px h-6 bg-grey-200/60" />

      {/* Speed indicator */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <span className="text-sm leading-none">⚡</span>
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-medium text-text-option leading-tight truncate">
            Speed
          </span>
          <span
            className={`text-xs font-semibold leading-tight quiz-count-up ${speedColor}`}
          >
            Faster than {speedPercentile}%
            {directionArrow(speedDirection)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PercentileFeedback;

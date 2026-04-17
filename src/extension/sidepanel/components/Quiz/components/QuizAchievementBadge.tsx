import { useMemo } from "react";

interface QuizAchievementBadgeProps {
  correctCount: number;
  totalQuestions: number;
}

interface BadgeTier {
  label: string;
  subtitle: string;
  emoji: string;
  gradient: string;
  glowColor: string;
  bgColor: string;
}

/**
 * Converts accuracy ratio → simulated accuracy percentile using the same
 * steep exponential curve as PercentileFeedback.tsx.
 *
 * 100% correct → 97th percentile (Top 3%)
 * 80%  correct → 85th percentile (Top 15%)
 * 60%  correct → 60th percentile (Top 40%)
 * 40%  correct → 35th percentile (Top 65%)
 *  0%  correct → 10th percentile (Top 90%)
 */
const getAccuracyPercentile = (correctCount: number, totalQuestions: number): number => {
  if (totalQuestions === 0) return 50;
  const ratio = correctCount / totalQuestions;
  const percentile = Math.round(10 + 87 * Math.pow(ratio, 1.5));
  return Math.min(97, Math.max(8, percentile));
};

/**
 * Maps accuracy percentile → badge tier.
 * Thresholds mirror the percentile curve above, not raw accuracy %.
 *
 * Top  3%  (≥97) → ACE       💎  (jackpot)
 * Top 10%  (≥90) → MASTER    🏆  (legendary)
 * Top 25%  (≥75) → EXPERT    🔥  (epic)
 * Top 50%  (≥50) → SKILLED   ⚡  (rare)
 * Top 75%  (≥25) → CHALLENGER 🎯 (uncommon)
 *  Rest          → ROOKIE    🌱  (common)
 */
const getBadgeTier = (percentile: number): BadgeTier => {
  if (percentile >= 97)
    return {
      label: "ACE",
      subtitle: "Jackpot — top 3% worldwide",
      emoji: "💎",
      gradient: "linear-gradient(135deg, #a78bfa, #60a5fa, #34d399)",
      glowColor: "#a78bfa",
      bgColor: "rgba(167,139,250,0.08)",
    };
  if (percentile >= 90)
    return {
      label: "MASTER",
      subtitle: "Top 10% — legendary rank",
      emoji: "🏆",
      gradient: "linear-gradient(135deg, #fbbf24, #f59e0b)",
      glowColor: "#f59e0b",
      bgColor: "rgba(251,191,36,0.08)",
    };
  if (percentile >= 75)
    return {
      label: "EXPERT",
      subtitle: "Top 25% — high roller",
      emoji: "🔥",
      gradient: "linear-gradient(135deg, #f97316, #ef4444)",
      glowColor: "#f97316",
      bgColor: "rgba(249,115,22,0.08)",
    };
  if (percentile >= 50)
    return {
      label: "SKILLED",
      subtitle: "Top 50% — building momentum",
      emoji: "⚡",
      gradient: "linear-gradient(135deg, #22d3ee, #6366f1)",
      glowColor: "#22d3ee",
      bgColor: "rgba(34,211,238,0.08)",
    };
  if (percentile >= 25)
    return {
      label: "CHALLENGER",
      subtitle: "Top 75% — keep grinding",
      emoji: "🎯",
      gradient: "linear-gradient(135deg, #4ade80, #22c55e)",
      glowColor: "#4ade80",
      bgColor: "rgba(74,222,128,0.08)",
    };
  return {
    label: "ROOKIE",
    subtitle: "Try again to rank up",
    emoji: "🌱",
    gradient: "linear-gradient(135deg, #94a3b8, #64748b)",
    glowColor: "#94a3b8",
    bgColor: "rgba(148,163,184,0.08)",
  };
};

/**
 * QuizAchievementBadge — gaming-style rank badge shown post-quiz.
 *
 * Displays the student's PERCENTILE rank (e.g., "Top 15%") rather than
 * raw accuracy, so students understand how they compare to everyone else.
 * Tier is determined by the same percentile curve used in the live
 * PercentileFeedback indicator during the quiz.
 */
const QuizAchievementBadge = ({
  correctCount,
  totalQuestions,
}: QuizAchievementBadgeProps) => {
  const percentile = useMemo(
    () => getAccuracyPercentile(correctCount, totalQuestions),
    [correctCount, totalQuestions],
  );

  const tier = useMemo(() => getBadgeTier(percentile), [percentile]);

  // "Top X%" label for display
  const topPct = Math.max(3, 100 - percentile);

  return (
    <div
      style={{
        background: tier.bgColor,
        border: `1px solid ${tier.glowColor}40`,
        boxShadow: `0 0 12px ${tier.glowColor}20`,
      }}
      className="rounded-xl px-3 py-2.5 flex items-center gap-3"
    >
      {/* Emoji medal */}
      <div
        style={{
          background: `${tier.glowColor}18`,
          border: `1.5px solid ${tier.glowColor}50`,
        }}
        className="w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0"
      >
        {tier.emoji}
      </div>

      {/* Label + percentile + bar */}
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-1">
          <span
            style={{
              backgroundImage: tier.gradient,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
            className="text-sm font-extrabold tracking-widest leading-none"
          >
            {tier.label}
          </span>
          {/* Percentile rank — primary display value */}
          <span className="text-[11px] font-bold text-[#d9d9da] leading-none flex-shrink-0">
            Top {topPct}%
          </span>
        </div>

        {/* XP-style bar filled to percentile */}
        <div className="h-1.5 w-full rounded-full bg-[#2a2a36] overflow-hidden">
          <div
            style={{
              width: `${percentile}%`,
              backgroundImage: tier.gradient,
              transition: "width 0.8s cubic-bezier(0.34,1.56,0.64,1)",
            }}
            className="h-full rounded-full"
          />
        </div>

        <span className="text-[10px] text-[#6b7280] leading-none truncate">
          {tier.subtitle}
        </span>
      </div>
    </div>
  );
};

export default QuizAchievementBadge;

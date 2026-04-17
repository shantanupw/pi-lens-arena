import { useMemo } from "react";

interface QuizAchievementBadgeProps {
  correctCount: number;
  totalQuestions: number;
}

interface BadgeTier {
  label: string;
  subtitle: string;
  emoji: string;
  /** Tailwind/inline gradient text color */
  gradient: string;
  /** Border glow color (hex for inline style) */
  glowColor: string;
  /** Inner bg color */
  bgColor: string;
  /** Bar fill color */
  fillColor: string;
}

/**
 * Maps accuracy % → badge tier. Tiers are inspired by gambling/gaming
 * rank systems (poker chip ranks, slot machine jackpots, battle-pass tiers).
 *
 * < 25%   → "Struggling"   (common)
 * 25-49%  → "Challenger"   (uncommon)
 * 50-69%  → "Skilled"      (rare)
 * 70-84%  → "Expert"       (epic)
 * 85-94%  → "Master"       (legendary)
 * 95-100% → "Ace"          (ultra-rare jackpot)
 */
const getBadgeTier = (pct: number): BadgeTier => {
  if (pct >= 95)
    return {
      label: "ACE",
      subtitle: "Perfect run — jackpot!",
      emoji: "💎",
      gradient: "linear-gradient(135deg, #a78bfa, #60a5fa, #34d399)",
      glowColor: "#a78bfa",
      bgColor: "rgba(167,139,250,0.08)",
      fillColor: "#a78bfa",
    };
  if (pct >= 85)
    return {
      label: "MASTER",
      subtitle: "Top of the leaderboard",
      emoji: "🏆",
      gradient: "linear-gradient(135deg, #fbbf24, #f59e0b)",
      glowColor: "#f59e0b",
      bgColor: "rgba(251,191,36,0.08)",
      fillColor: "#fbbf24",
    };
  if (pct >= 70)
    return {
      label: "EXPERT",
      subtitle: "High roller",
      emoji: "🔥",
      gradient: "linear-gradient(135deg, #f97316, #ef4444)",
      glowColor: "#f97316",
      bgColor: "rgba(249,115,22,0.08)",
      fillColor: "#f97316",
    };
  if (pct >= 50)
    return {
      label: "SKILLED",
      subtitle: "Building momentum",
      emoji: "⚡",
      gradient: "linear-gradient(135deg, #22d3ee, #6366f1)",
      glowColor: "#22d3ee",
      bgColor: "rgba(34,211,238,0.08)",
      fillColor: "#22d3ee",
    };
  if (pct >= 25)
    return {
      label: "CHALLENGER",
      subtitle: "Keep grinding",
      emoji: "🎯",
      gradient: "linear-gradient(135deg, #4ade80, #22c55e)",
      glowColor: "#4ade80",
      bgColor: "rgba(74,222,128,0.08)",
      fillColor: "#4ade80",
    };
  return {
    label: "ROOKIE",
    subtitle: "Try again to rank up",
    emoji: "🌱",
    gradient: "linear-gradient(135deg, #94a3b8, #64748b)",
    glowColor: "#94a3b8",
    bgColor: "rgba(148,163,184,0.08)",
    fillColor: "#94a3b8",
  };
};

/**
 * QuizAchievementBadge — a gaming-style achievement displayed on the completed
 * quiz card. Shows the player's rank tier, score bar, and motivational subtitle.
 */
const QuizAchievementBadge = ({
  correctCount,
  totalQuestions,
}: QuizAchievementBadgeProps) => {
  const pct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const tier = useMemo(() => getBadgeTier(pct), [pct]);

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

      {/* Label + bar */}
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-1">
          <span
            style={{ backgroundImage: tier.gradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}
            className="text-sm font-extrabold tracking-widest leading-none"
          >
            {tier.label}
          </span>
          <span className="text-[11px] font-semibold text-[#d9d9da] leading-none flex-shrink-0">
            {correctCount}/{totalQuestions} correct
          </span>
        </div>

        {/* XP-style progress bar */}
        <div className="h-1.5 w-full rounded-full bg-[#2a2a36] overflow-hidden">
          <div
            style={{
              width: `${pct}%`,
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

import { useState, useEffect, useRef } from "react";

export interface CalloutTrigger {
  message: string;
  variant: "success" | "neutral" | "encouragement";
}

interface MotivationalCalloutProps {
  /** The callout to display. Set to null to hide. */
  callout: CalloutTrigger | null;
  /** Incremented each time a new callout is triggered, to re-animate */
  calloutKey: number;
}

const variantStyles: Record<CalloutTrigger["variant"], string> = {
  success:
    "bg-[#0F2E1F] border-secondary-green-400/30 text-secondary-green-400",
  neutral: "bg-grey-50 border-grey-200/60 text-text-heading",
  encouragement: "bg-grey-50 border-grey-200/60 text-text-body",
};

/**
 * MotivationalCallout — a conversational inline banner that appears
 * at key milestones during the quiz.
 *
 * Renders as a static inline element (not a floating popup).
 * Designed to be placed just above the Footer nav buttons.
 * Auto-dismisses after 2.5s with a slide-out animation.
 */
const MotivationalCallout = ({
  callout,
  calloutKey,
}: MotivationalCalloutProps) => {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [displayedCallout, setDisplayedCallout] =
    useState<CalloutTrigger | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevKeyRef = useRef<number>(-1);

  useEffect(() => {
    if (!callout || calloutKey === prevKeyRef.current) return;
    prevKeyRef.current = calloutKey;

    // Clear any existing timers
    if (timerRef.current) clearTimeout(timerRef.current);
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);

    // Show the new callout
    setDisplayedCallout(callout);
    setExiting(false);
    setVisible(true);

    // Auto-dismiss after 2.5s
    timerRef.current = setTimeout(() => {
      setExiting(true);
      exitTimerRef.current = setTimeout(() => {
        setVisible(false);
        setDisplayedCallout(null);
      }, 300);
    }, 2500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [callout, calloutKey]);

  if (!visible || !displayedCallout) return null;

  const style =
    variantStyles[displayedCallout.variant] || variantStyles.neutral;

  return (
    <div
      className={`px-4 py-2 ${
        exiting ? "quiz-slide-out-down" : "quiz-slide-in-up"
      }`}
    >
      <div
        className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg border text-center ${style}`}
      >
        <span className="text-sm font-medium leading-snug">
          {displayedCallout.message}
        </span>
      </div>
    </div>
  );
};

export default MotivationalCallout;

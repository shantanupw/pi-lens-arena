import { useEffect, useRef, useState } from "react";
import { PollTimerProps } from "./types";

const getMonotonicNow = () => {
  if (typeof performance !== "undefined" && performance.now) {
    return performance.now();
  }
  return Date.now();
};

const formatRemainingTime = (seconds: number): string => {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

export const PollTimer = ({
  duration,
  originalDuration,
  elapsedTime,
  onComplete,
  className = "",
}: PollTimerProps) => {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const onCompleteRef = useRef(onComplete);
  const prevDurationRef = useRef<number | undefined>(undefined);
  const prevElapsedTimeRef = useRef<number | undefined>(undefined);
  const isInitializedRef = useRef<boolean>(false);

  const [remainingTime, setRemainingTime] = useState<number>(duration || 0);
  useEffect(() => {
    if (duration && duration > 0) {
      if (!isInitializedRef.current) {
        setRemainingTime(duration);
      }
    }
  }, [duration]);

  useEffect(() => {
    if (
      prevDurationRef.current !== undefined &&
      prevDurationRef.current !== duration
    ) {
      const diff = Math.abs((prevDurationRef.current || 0) - (duration || 0));
      if (diff > 1) {
        isInitializedRef.current = false;
      }
    }
    prevDurationRef.current = duration;
  }, [duration]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!duration || duration <= 0) {
      if (typeof duration === "number" && duration <= 0) {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        setRemainingTime(0);
        startTimeRef.current = 0;
        isInitializedRef.current = false;
      }
      return;
    }

    const timerStartTime = getMonotonicNow();

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    let remainingDuration = duration;
    let adjustedStartTime = timerStartTime;

    if (originalDuration && elapsedTime !== undefined && elapsedTime >= 0) {
      // If timer already completed (elapsed >= original), show 0 and skip countdown
      if (elapsedTime >= originalDuration) {
        setRemainingTime(0);
        startTimeRef.current = 0;
        onCompleteRef.current?.();
        return () => {};
      }
      adjustedStartTime = timerStartTime - elapsedTime * 1000;
      remainingDuration = duration;
    } else {
      adjustedStartTime = timerStartTime;
      remainingDuration = duration;
    }

    setRemainingTime(remainingDuration);
    startTimeRef.current = adjustedStartTime;

    isInitializedRef.current = true;

    prevDurationRef.current = duration;
    prevElapsedTimeRef.current = elapsedTime;

    intervalRef.current = setInterval(() => {
      if (
        startTimeRef.current === null ||
        startTimeRef.current === undefined ||
        typeof startTimeRef.current !== "number"
      ) {
        return;
      }

      const now = getMonotonicNow();
      const elapsed = (now - startTimeRef.current) / 1000;

      let remaining: number;
      if (elapsedTime !== undefined && elapsedTime > 0 && originalDuration) {
        remaining = originalDuration - elapsed;
      } else {
        remaining = remainingDuration - elapsed;
      }

      if (remaining > -0.5) {
        setRemainingTime(remaining);
      } else {
        setRemainingTime(0);
      }

      if (remaining <= -0.1) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setRemainingTime(0);
        startTimeRef.current = 0;
        onCompleteRef.current?.();
      }
    }, 100);

    timerRef.current = setTimeout(() => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setRemainingTime(0);
      startTimeRef.current = 0;
      onCompleteRef.current?.();
      timerRef.current = null;
    }, remainingDuration * 1000);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      startTimeRef.current = 0;
    };
  }, [duration, originalDuration, elapsedTime]);

  const isRed = remainingTime <= 5;
  const textColorClass = isRed ? "text-[#f97066]" : "text-secondary-green-400";

  // Only hide when no timer (undefined/null). When duration is 0 (timer completed), show "0:00"
  if (duration === undefined || duration === null || duration < 0) {
    return null;
  }

  return (
    <div
      className={`bg-grey-50 flex items-center justify-center overflow-hidden shrink-0 min-w-[47px] h-6 py-1 px-2 rounded gap-2.5 ${className}`}
      data-name="timer"
    >
      <p
        className={`font-['Reddit_Sans',sans-serif] font-semibold text-[18px] leading-[28px] text-center ${textColorClass}`}
      >
        {formatRemainingTime(remainingTime)}
      </p>
    </div>
  );
};

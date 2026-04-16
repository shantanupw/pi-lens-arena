import { useEffect, useMemo, useRef, useState } from "react";
import {
  computeLatexAwareTargetIndex,
  parseContentSegments,
} from "../utils/latexRevealUtils";
import { snapPastTables } from "../utils/patchPartialMarkdownTable";

/**
 * CHARACTER-BY-CHARACTER progressive text reveal using requestAnimationFrame.
 * Speed is controlled by `baseSpeedMs` (ms per character), which is typically
 * derived from audio duration / text length so the reveal tracks spoken audio.
 * Tables are rendered completely in one frame when the reveal reaches them.
 */
export function useProgressiveText(
  content: string,
  enabled: boolean,
  isChunkComplete: boolean,
  baseSpeedMs = 55,
  onComplete?: () => void,
): string {
  const shouldAnimate = enabled && !isChunkComplete && content.length > 0;

  const tokens = useMemo(() => (content ? content.split("") : []), [content]);
  const contentSegments = useMemo(
    () => parseContentSegments(content ?? ""),
    [content],
  );

  const [display, setDisplay] = useState<string>(() =>
    shouldAnimate ? "" : content,
  );

  const rafRef = useRef<number | null>(null);
  const lastDisplayedIndexRef = useRef(0);
  const speedRef = useRef(baseSpeedMs);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    speedRef.current = baseSpeedMs;
  }, [baseSpeedMs]);

  useEffect(() => {
    if (!shouldAnimate) {
      setDisplay(content);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    lastDisplayedIndexRef.current = 0;
    setDisplay("");

    let actualStartTime: number | null = null;

    const animate = (currentTime: number) => {
      if (actualStartTime === null) {
        actualStartTime = currentTime;
      }

      const elapsed = currentTime - actualStartTime;
      const msPerChar = Math.max(20, speedRef.current || 55);

      let targetIndex = computeLatexAwareTargetIndex(
        elapsed,
        msPerChar,
        contentSegments,
        content.length,
        true,
      );
      targetIndex = Math.min(targetIndex, tokens.length);
      targetIndex = snapPastTables(content, targetIndex);

      if (targetIndex > lastDisplayedIndexRef.current) {
        lastDisplayedIndexRef.current = targetIndex;
        setDisplay(tokens.slice(0, targetIndex).join(""));
      }

      if (targetIndex >= tokens.length) {
        rafRef.current = null;
        onCompleteRef.current?.();
        return;
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [shouldAnimate, tokens, content, contentSegments]);

  return display ?? "";
}

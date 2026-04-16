import { useState, useEffect, useRef } from "react";
import { snapPastMath } from "../utils/latexRevealUtils";
import { snapPastTables } from "../utils/patchPartialMarkdownTable";

interface UseTypewriterResult {
  displayText: string;
  isComplete: boolean;
}

/**
 * Reveals text word-by-word for a streaming typewriter effect.
 * Handles text growth (merged chunks) without resetting.
 * Tables are rendered completely in one frame when the reveal reaches them.
 */
export const useTypewriter = (
  text: string,
  isActive: boolean,
  speed?: number,
  onComplete?: () => void,
): UseTypewriterResult => {
  const wordSpeed = speed ?? 40;
  const [displayIndex, setDisplayIndex] = useState(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const hasFiredCompleteRef = useRef(false);

  useEffect(() => {
    if (!isActive) {
      setDisplayIndex(text.length);
      hasFiredCompleteRef.current = false;
    }
  }, [isActive, text.length]);

  useEffect(() => {
    if (isActive && displayIndex < text.length) {
      hasFiredCompleteRef.current = false;
    }
  }, [text.length, isActive, displayIndex]);

  useEffect(() => {
    if (!isActive) return;

    if (displayIndex >= text.length) {
      if (text.length > 0 && !hasFiredCompleteRef.current) {
        hasFiredCompleteRef.current = true;
        onCompleteRef.current?.();
      }
      return;
    }

    const timer = setTimeout(() => {
      setDisplayIndex((prev) => {
        const remaining = text.slice(prev);
        const match = remaining.match(/^\s*\S+/);
        const advance = match ? match[0].length : remaining.length;
        const raw = Math.min(prev + advance, text.length);
        let snapped = snapPastTables(text, raw);
        snapped = snapPastMath(text, snapped);
        return snapped;
      });
    }, wordSpeed);

    return () => clearTimeout(timer);
  }, [displayIndex, text, isActive, wordSpeed]);

  if (!isActive) {
    return { displayText: text, isComplete: true };
  }

  return {
    displayText: text.slice(0, displayIndex),
    isComplete: displayIndex >= text.length,
  };
};

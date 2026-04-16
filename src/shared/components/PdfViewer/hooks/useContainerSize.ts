import { useState, useEffect, RefObject, useRef } from "react";

// Only trigger re-render if width changes by more than this threshold
const WIDTH_CHANGE_THRESHOLD = 5;

export const useContainerSize = (
  containerRef: RefObject<HTMLDivElement | null>,
) => {
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastWidthRef = useRef<number>(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const newWidth = entry.contentRect.width;

        // Clear existing debounce timer
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }

        // Only update if width changed significantly
        const widthDiff = Math.abs(newWidth - lastWidthRef.current);
        if (widthDiff > WIDTH_CHANGE_THRESHOLD) {
          // Debounce the width update to avoid rapid re-renders
          debounceTimerRef.current = setTimeout(() => {
            lastWidthRef.current = newWidth;
            setContainerWidth(newWidth);
          }, 150); // 150ms debounce
        }
      }
    });

    observer.observe(container);
    const initialWidth = container.clientWidth;
    lastWidthRef.current = initialWidth;
    setContainerWidth(initialWidth);

    return () => {
      observer.disconnect();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
    // Note: containerRef is intentionally omitted from deps - refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { containerWidth };
};

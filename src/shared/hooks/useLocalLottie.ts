import { useEffect, useRef } from "react";
import { getExtensionUrl } from "@/shared/utils/platform.utils";

interface UseLocalLottieOptions {
  animationData: any;
  loop?: boolean;
  autoplay?: boolean;
  onComplete?: () => void;
}

/**
 * Hook for loading Lottie animations using the local lottie_light.min.js bundle.
 * This approach is used instead of lottie-react to avoid bundling the full library.
 *
 * @param options - Animation options including animationData, loop, autoplay, and onComplete callback
 * @returns containerRef to attach to the animation container element
 */
export const useLocalLottie = (options: UseLocalLottieOptions) => {
  const { animationData, loop = true, autoplay = true, onComplete } = options;
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<any>(null);
  const onCompleteRef = useRef(onComplete);

  // Keep onComplete ref updated to avoid stale closures
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const loadLottieScript = (): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (typeof (window as any).lottie !== "undefined") {
          resolve();
          return;
        }

        const existingScript = document.querySelector(
          'script[src*="lottie_light.min.js"]'
        );
        if (existingScript) {
          existingScript.addEventListener("load", () => resolve());
          return;
        }

        const script = document.createElement("script");
        script.src = getExtensionUrl("lottie_light.min.js");
        script.onload = () => resolve();
        script.onerror = () =>
          reject(new Error("Failed to load lottie script"));
        document.head.appendChild(script);
      });
    };

    const initLottie = async () => {
      if (!containerRef.current || !animationData) return;

      try {
        await loadLottieScript();

        if (typeof (window as any).lottie === "undefined") {
          console.error("[useLocalLottie] Lottie library not found on window");
          return;
        }

        if (animationRef.current) {
          animationRef.current.destroy();
          animationRef.current = null;
        }

        animationRef.current = (window as any).lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop,
          autoplay,
          animationData,
        });

        // Listen for animation complete event (only fires when loop is false)
        if (!loop && onCompleteRef.current) {
          animationRef.current.addEventListener("complete", () => {
            onCompleteRef.current?.();
          });
        }
      } catch (error) {
        console.error(
          "[useLocalLottie] Error loading Lottie animation:",
          error
        );
      }
    };

    initLottie();

    return () => {
      if (animationRef.current) {
        animationRef.current.destroy();
        animationRef.current = null;
      }
    };
  }, [animationData, loop, autoplay]);

  return { containerRef, animationRef };
};

export default useLocalLottie;

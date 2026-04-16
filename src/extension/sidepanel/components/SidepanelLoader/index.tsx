import { Typography } from "@pw-tech/omni-ui";
import { SidepanelOptionId } from "@/shared/lib/constants";
import { getExtensionUrl } from "@/shared/utils/platform.utils";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";
import { useEffect, useRef } from "react";

interface SidepanelLoaderProps {
  selectedOption?: string | null;
}

const SidepanelLoader = (props: SidepanelLoaderProps) => {
  const { selectedOption } = props;
  const { sidePanelText, setSidePanelText } = useSidepanelContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<any>(null);

  const getText = () => {
    if (selectedOption === SidepanelOptionId.RESOURCES) {
      return "We're still working on the Resources";
    }
    if (selectedOption === SidepanelOptionId.QUIZ) {
      return "We're still working on the Quiz";
    }
    if (selectedOption === SidepanelOptionId.PYQS) {
      return "We're still working on the PYQs";
    }
     if (selectedOption === SidepanelOptionId.ASK_AI) {
      return "We're still working on Ask Ai";
    }
    return sidePanelText || "Loading...";
  };

  useEffect(() => {
    setSidePanelText(getText());
  }, [selectedOption]);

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
      if (!containerRef.current) return;

      try {
        await loadLottieScript();

        if (typeof (window as any).lottie === "undefined") {
          console.error("[SidepanelLoader] Lottie library not found on window");
          return;
        }

        if (animationRef.current) {
          animationRef.current.destroy();
          animationRef.current = null;
        }

        const lottieUrl = getExtensionUrl("assets/circle-1.json");
        const response = await fetch(lottieUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch: ${response.status}`);
        }
        const animationData = await response.json();

        animationRef.current = (window as any).lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop: true,
          autoplay: true,
          animationData: animationData,
        });
      } catch (error) {
        console.error(
          "[SidepanelLoader] Error loading Lottie animation:",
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
  }, []);

  return (
    <div className="conic-gradient-border w-full h-screen">
      <div className="w-full h-full bg-[#101014] flex items-center justify-center relative">
        <div className="flex flex-col items-center justify-center gap-2">
          <div
            ref={containerRef}
            className="w-[82px] h-[82px] flex items-center justify-center"
          ></div>
          <div className="flex flex-col items-center justify-center gap-1">
            {/* @ts-ignore */}
            <Typography variant="regular" weight="semi-bold" color="#D9D9D9">
              {sidePanelText}
            </Typography>
            {/* @ts-ignore */}
            <Typography variant="regular" weight="medium" color="#BFBFBF">
              Please check after sometime
            </Typography>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SidepanelLoader;

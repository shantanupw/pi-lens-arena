import { useRef, useState, useMemo } from "react";
import Markdown from "react-markdown";
import useGetVideoResources from "../../../../api/useGetVideoResources";
import { Typography } from "@pw-tech/omni-ui";
import { useSearchParams } from "react-router-dom";
import Back from "@/extension/sidepanel/assets/Back";
import {
  getNavigationHandler,
  isExtensionSidePanel,
  getExtensionUrl,
} from "@/shared/utils/platform.utils";
import Download from "@/extension/sidepanel/assets/Download";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css"; // Import KaTeX CSS
import { useSidepanelOptionListener } from "@/extension/sidepanel/hooks/useSidepanelOptionListener";
import { preprocessMarkdown } from "@/shared/lib/utils/markdown-preprocess.lib";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";
import Feedback from "../Feedback";
import styles from "./index.module.css";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

const LoadingSpinner = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#D9D9DA"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="animate-spin"
  >
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);

const Header = () => {
  const navigate = getNavigationHandler();
  const [searchParams] = useSearchParams();
  const entityId = searchParams.get("entityId");
  const [loading, setLoading] = useState(false);
  const handleBack = () => {
    navigate.navigate("/resources");
  };
  const { setIsSidepanelLoading, setSidePanelText, videoEntity } =
    useSidepanelContext();
  const videoLanguage =
    videoEntity?.language || videoEntity?.data?.language || null;

  const handleDownload = async () => {
    trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
      action: "download_click",
      section: "video_summary",
      resource_name: "video_summary",
      language: videoLanguage,
    });

    if (isExtensionSidePanel()) {
      setLoading(true);
      setSidePanelText("Opening Video Summary...");
      setIsSidepanelLoading(true);

      // Open the current route in a new tab using the main app entry to escape sidepanel context
      window.open(
        getExtensionUrl("index.html") + window.location.hash,
        "_blank",
      );

      // Reset loading state after a slight delay
      setTimeout(() => {
        setLoading(false);
        setSidePanelText("");
        setIsSidepanelLoading(false);
      }, 500);
      return;
    }

    // If already in a standalone tab (full page), trigger native print
    window.print();
  };

  return (
    <div className="flex items-center justify-between bg-[#17171C] p-4 sticky top-0 z-10 print:hidden">
      <div onClick={handleBack} className="cursor-pointer p-2">
        <Back />
      </div>
      <Typography
        variant="heading4"
        weight="bold"
        /* @ts-ignore */
        color="#D9D9DA"
        className="text-[20px]"
      >
        Video Summary
      </Typography>
      <div
        onClick={handleDownload}
        className={`p-2 ${loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        {loading ? <LoadingSpinner /> : <Download />}
      </div>
    </div>
  );
};

function FullVideoSummary() {
  const [searchParams] = useSearchParams();
  const entityId = searchParams.get("entityId");
  const { data: videoResources } = useGetVideoResources({
    entityId: entityId || undefined,
  });
  const markdownContainerRef = useRef<HTMLDivElement>(null);
  const isSidePanel = isExtensionSidePanel();

  // Preprocess markdown to fix escaped characters from backend
  const processedMarkdown = useMemo(() => {
    return preprocessMarkdown(videoResources?.summary);
  }, [videoResources?.summary]);

  // Listen for module switches from floating icon
  useSidepanelOptionListener();

  return (
    <div className="flex flex-col bg-[#101014] min-h-[100vh]">
      {isSidePanel && (
        <Header
          markdownContainerRef={markdownContainerRef}
          rawMarkdown={videoResources?.summary || ""}
        />
      )}
      <div
        ref={markdownContainerRef}
        className={`p-6 text-[#BFBFBF] font-patrick text-[18px] ${styles.markdownContainer}`}
      >
        <Markdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            table: ({ children, ...props }) => (
              <div className={styles.tableWrapper}>
                <table {...props}>{children}</table>
              </div>
            ),
          }}
        >
          {processedMarkdown}
        </Markdown>
      </div>
      {!isSidePanel && (
        <button
          onClick={() => window.print()}
          className={`${styles.printButton} print:hidden`}
        >
          Save as PDF
        </button>
      )}
      {isSidePanel && <Feedback entityId={entityId} />}
    </div>
  );
}

export default FullVideoSummary;

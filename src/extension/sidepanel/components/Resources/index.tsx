import { useEffect } from "react";
import Header from "./components/header";
import VideoSummary from "./components/videoSummary";
import RelatedContent from "./components/RelatedContent";
import ResourcesProvider, { useResourcesContext } from "./context";
import PdfViewer from "./components/PdfViewer";
import Feedback from "./components/videoSummary/Components/Feedback";
import { RelatedContentType } from "./constants";
import useGetVideoResources from "./api/useGetVideoResources";
import { useSidepanelOptionListener } from "@/extension/sidepanel/hooks/useSidepanelOptionListener";
import { StorageKey, SidepanelOptionId } from "@/shared/lib/constants";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { toResourceKey } from "./lib/resource-analytics.lib";

interface ResourcesContentProps {
  onNavigateToSidepanelHome?: () => void | Promise<void>;
}

function ResourcesContent(props: ResourcesContentProps) {
  const { onNavigateToSidepanelHome } = props;
  const {
    showPdfViewer,
    resourceEntity,
    pdfLink,
    headerTitle,
    selectedCategory,
    selectedChapterIndex,
    screenType,
    videoLanguage,
  } = useResourcesContext();

  // Listen for module switches from floating icon
  useSidepanelOptionListener();

  // Persist SIDEPANEL_ACTIVE_OPTION when Resources component mounts
  // This is needed because SidePanel component is not mounted when on /resources route
  useEffect(() => {
    if (typeof chrome !== "undefined" && chrome.storage) {
      console.log(
        "[Resources] Persisting SIDEPANEL_ACTIVE_OPTION to RESOURCES",
      );
      chrome.storage.local
        .set({
          [StorageKey.SIDEPANEL_ACTIVE_OPTION]: SidepanelOptionId.RESOURCES,
        })
        .catch((error) => {
          console.error(
            "[Resources] Error persisting active sidepanel option:",
            error,
          );
        });
    }
  }, []);

  const { isLoading: isApiLoading } = useGetVideoResources({
    entityId: resourceEntity?.type_id,
  });

  console.log("resourceEntity", {
    type_id: resourceEntity?.type_id,
    state: resourceEntity?.state,
    isApiLoading,
  });

  const handleDownload = async () => {
    const downloadTitle =
      `Chapter-${selectedChapterIndex + 1}-${
        selectedCategory?.chapters[selectedChapterIndex]?.qbgChapterName
      }` || headerTitle;

    try {
      const response = await fetch(pdfLink, {
        method: "GET",
        mode: "cors",
      });

      if (!response.ok) {
        throw new Error(
          `Failed to download file: ${response.status} ${response.statusText}`,
        );
      }
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${downloadTitle}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      if (screenType === "additional_content") {
        console.log("selectedCategory", selectedCategory);
        trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
          action: "download_click",
          section: "additional_summary",
          resource_name: toResourceKey(
            selectedCategory?.category || headerTitle,
          ),
          language: videoLanguage,
        });
      } else {
        trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
          action: "download_click",
          section: "related_content",
          resource_name: toResourceKey(
            selectedCategory?.category || headerTitle,
          ),
          language: videoLanguage,
        });
      }
    } catch (error) {
      console.error("Download error", { error, pdfLink, headerTitle });
      const link = document.createElement("a");
      link.href = pdfLink;
      link.download = `${headerTitle}.pdf`;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  function renderMainBody() {
    if (showPdfViewer) {
      const activeChapter =
        selectedCategory?.chapters?.[selectedChapterIndex] ??
        selectedCategory?.chapters?.[0];
      const sectionName = selectedCategory?.category || "";
      const resourceTitle =
        activeChapter?.qbgChapterName ||
        headerTitle ||
        selectedCategory?.category ||
        "";
      const pdfUrl = activeChapter?.fileLink || pdfLink || "";

      return (
        <>
          <PdfViewer />
          <Feedback
            entityId={resourceEntity?.type_id ?? null}
            sectionName={sectionName}
            resourceTitle={resourceTitle}
            pdfUrl={pdfUrl}
          />
        </>
      );
    }

    return (
      <>
        <VideoSummary />
        <RelatedContent
          title="Additional Resources"
          type={RelatedContentType.ADDITIONAL_CONTENT}
        />
        <RelatedContent type={RelatedContentType.RELATED_CONTENT} />
      </>
    );
  }

  return (
    <div className="flex flex-col bg-[#101014] min-h-[100vh]">
      <Header
        onDownloadClick={handleDownload}
        onNavigateToSidepanelHome={onNavigateToSidepanelHome}
      />
      <div
        className={`flex flex-col flex-1 gap-6 ${showPdfViewer ? "p-2" : "p-6"}`}
      >
        {renderMainBody()}
      </div>
    </div>
  );
}

interface ResourcesProps {
  /** Back to Pi Lens hub (opened from home), not Resources in-module back */
  onNavigateToSidepanelHome?: () => void | Promise<void>;
}

function Resources(props: ResourcesProps) {
  const { onNavigateToSidepanelHome } = props;
  return (
    <ResourcesProvider>
      <ResourcesContent onNavigateToSidepanelHome={onNavigateToSidepanelHome} />
    </ResourcesProvider>
  );
}

export default Resources;

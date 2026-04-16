import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { ResourcesHeaderType } from "./constants";
import type { ScreenType, VideoResourceCategory } from "./types";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";
import { getCurrentVideoId } from "./lib/get-video-id.lib";
import { StorageKey } from "@/shared/lib/constants";

interface PersistedResourcesSubView {
  videoId: string;
  headerType: ResourcesHeaderType;
  showPdfViewer: boolean;
  pdfLink: string;
  showLectureSlides: boolean;
  headerTitle: string;
  selectedCategory: VideoResourceCategory | null;
  selectedChapterIndex: number;
  screenType: ScreenType;
}

interface ResourcesContextValue {
  headerType: ResourcesHeaderType;
  setHeaderType: (type: ResourcesHeaderType) => void;
  showPdfViewer: boolean;
  setShowPdfViewer: (show: boolean) => void;
  pdfLink: string;
  setPdfLink: React.Dispatch<React.SetStateAction<string>>;
  showLectureSlides: boolean;
  setShowLectureSlides: React.Dispatch<React.SetStateAction<boolean>>;
  headerTitle: string;
  setHeaderTitle: React.Dispatch<React.SetStateAction<string>>;
  isLoadingResources: boolean;
  setIsLoadingResources: React.Dispatch<React.SetStateAction<boolean>>;
  selectedCategory: VideoResourceCategory | null;
  setSelectedCategory: React.Dispatch<
    React.SetStateAction<VideoResourceCategory | null>
  >;
  selectedChapterIndex: number;
  setSelectedChapterIndex: React.Dispatch<React.SetStateAction<number>>;
  fullVideoSummary: string;
  setFullVideoSummary: React.Dispatch<React.SetStateAction<string>>;
  videoEntity: any | null;
  setVideoEntity: React.Dispatch<React.SetStateAction<any | null>>;
  resourceEntity: any | null;
  setResourceEntity: React.Dispatch<React.SetStateAction<any | null>>;
  screenType: ScreenType;
  setScreenType: React.Dispatch<React.SetStateAction<ScreenType>>;
  videoLanguage: string;
}

const ResourcesContext = createContext<ResourcesContextValue | undefined>(
  undefined,
);

interface ResourcesProviderProps {
  children: ReactNode;
}

const hasStorage = typeof chrome !== "undefined" && !!chrome.storage?.local;

const ResourcesProvider = (props: ResourcesProviderProps) => {
  const { children } = props;
  const { videoEntity, currentVideoId } = useSidepanelContext();
  const [headerType, setHeaderType] = useState<ResourcesHeaderType>(
    ResourcesHeaderType.HOME_HEADER,
  );
  const [showPdfViewer, setShowPdfViewer] = useState<boolean>(false);
  const [pdfLink, setPdfLink] = useState<string>("");
  const [showLectureSlides, setShowLectureSlides] = useState<boolean>(false);
  const [headerTitle, setHeaderTitle] = useState<string>("");
  const [isLoadingResources, setIsLoadingResources] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] =
    useState<VideoResourceCategory | null>(null);
  const [selectedChapterIndex, setSelectedChapterIndex] = useState<number>(0);
  const [fullVideoSummary, setFullVideoSummary] = useState<string>("");
  const [videoEntityState, setVideoEntityState] = useState<any | null>(null);
  const [resourceEntity, setResourceEntity] = useState<any | null>(null);
  const [screenType, setScreenType] = useState<ScreenType>(
    "additional_content" as ScreenType,
  );

  const restorePhase = useRef<"pending" | "done">("pending");

  // Restore persisted sub-view state once on mount.
  // We resolve the current video id and compare it with the snapshot's videoId
  // so we never apply stale data from a different video.
  useEffect(() => {
    if (!hasStorage || restorePhase.current === "done") return;

    (async () => {
      try {
        const activeVideoId = currentVideoId || (await getCurrentVideoId(""));
        const result = await chrome.storage.local.get(
          StorageKey.RESOURCES_SUB_VIEW_STATE,
        );
        const saved = result[StorageKey.RESOURCES_SUB_VIEW_STATE] as
          | PersistedResourcesSubView
          | undefined;

        if (
          saved &&
          saved.headerType !== ResourcesHeaderType.HOME_HEADER &&
          activeVideoId &&
          saved.videoId === activeVideoId
        ) {
          setHeaderType(saved.headerType);
          setShowPdfViewer(saved.showPdfViewer);
          setPdfLink(saved.pdfLink);
          setShowLectureSlides(saved.showLectureSlides);
          setHeaderTitle(saved.headerTitle);
          setSelectedCategory(saved.selectedCategory);
          setSelectedChapterIndex(saved.selectedChapterIndex);
          setScreenType(saved.screenType);
        }
      } catch {
        // ignore
      } finally {
        restorePhase.current = "done";
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist sub-view state whenever it changes.
  // Skips writes until the restore phase completes to avoid overwriting the
  // saved snapshot with default values on the initial render cycle.
  useEffect(() => {
    if (!hasStorage || restorePhase.current !== "done") return;

    (async () => {
      const videoId = currentVideoId || (await getCurrentVideoId(""));
      if (!videoId) return;

      const snapshot: PersistedResourcesSubView = {
        videoId,
        headerType,
        showPdfViewer,
        pdfLink,
        showLectureSlides,
        headerTitle,
        selectedCategory,
        selectedChapterIndex,
        screenType,
      };
      chrome.storage.local
        .set({ [StorageKey.RESOURCES_SUB_VIEW_STATE]: snapshot })
        .catch(() => {});
    })();
  }, [
    headerType,
    showPdfViewer,
    pdfLink,
    showLectureSlides,
    headerTitle,
    selectedCategory,
    selectedChapterIndex,
    screenType,
    currentVideoId,
  ]);

  // Effect to handle videoEntity from context or localStorage
  useEffect(() => {
    const initializeVideoEntity = async () => {
      try {
        let finalVideoEntity = videoEntity;

        // If videoEntity is not available from context, check localStorage
        if (
          !finalVideoEntity &&
          typeof chrome !== "undefined" &&
          chrome.storage
        ) {
          const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
          const storedEntity = result?.CURRENT_VIDEO_ENTITY;

          if (storedEntity) {
            // Get current YouTube videoId
            const currentYoutubeVideoId =
              currentVideoId || (await getCurrentVideoId());

            // Compare with stored videoId
            if (
              currentYoutubeVideoId &&
              storedEntity.videoId === currentYoutubeVideoId
            ) {
              console.log(
                "[ResourcesContext] Using videoEntity from localStorage",
                {
                  currentYoutubeVideoId,
                  storedVideoId: storedEntity.videoId,
                },
              );
              finalVideoEntity =
                storedEntity.videoEntity?.data || storedEntity.videoEntity;
            } else {
              console.log(
                "[ResourcesContext] VideoId mismatch, not using localStorage",
                {
                  currentYoutubeVideoId,
                  storedVideoId: storedEntity.videoId,
                },
              );
            }
          }
        }

        if (!finalVideoEntity) {
          setVideoEntityState(null);
          setResourceEntity(null);
          return;
        }

        setVideoEntityState(finalVideoEntity);
        const entities =
          (finalVideoEntity as any)?.data?.entities ||
          (finalVideoEntity as any)?.entities;

        if (Array.isArray(entities)) {
          const resourceEntity = entities.find(
            (entity: any) => entity?.type === "RESOURCE",
          );

          setResourceEntity(resourceEntity || null);
        }
      } catch (error) {
        console.log("[ResourcesContext] Error deriving videoEntityId", {
          error,
          videoEntity,
        });
      }
    };

    initializeVideoEntity();
  }, [videoEntity, currentVideoId]);

  const videoLanguage: string =
    videoEntityState?.language || videoEntityState?.data?.language;

  const contextValue = {
    headerType,
    setHeaderType,
    showPdfViewer,
    setShowPdfViewer,
    pdfLink,
    setPdfLink,
    showLectureSlides,
    setShowLectureSlides,
    headerTitle,
    setHeaderTitle,
    isLoadingResources,
    setIsLoadingResources,
    selectedCategory,
    setSelectedCategory,
    selectedChapterIndex,
    setSelectedChapterIndex,
    fullVideoSummary,
    setFullVideoSummary,
    videoEntity: videoEntityState,
    setVideoEntity: setVideoEntityState,
    resourceEntity,
    setResourceEntity,
    screenType,
    setScreenType,
    videoLanguage,
  };

  return (
    <ResourcesContext.Provider value={contextValue}>
      {children}
    </ResourcesContext.Provider>
  );
};

export const useResourcesContext = () => {
  const ctx = useContext(ResourcesContext);

  if (!ctx) {
    throw new Error(
      "useResourcesContext must be used within ResourcesProvider",
    );
  }

  return ctx;
};

export default ResourcesProvider;

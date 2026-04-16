import { useCallback, useMemo } from "react";
import { MessageAction, SidepanelOptionId } from "@/shared/lib/constants";
import { messaging } from "@/shared/lib/messaging";
import { useSidepanelNavigation } from "@/extension/sidepanel/hooks/useSidepanelNavigation";
import { useSidepanelHomeOptionStates } from "@/extension/sidepanel/hooks/useSidepanelHomeOptionStates";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { trackAskAiClick } from "@/shared/services/analytics/pi-lens-tracking";
import {
  getHasTranscript,
  consumeIsFirstAskAiClick,
} from "@/shared/utils/analytics-common";
import { FONT, studyEntryUrl } from "./constants";
import { ExternalResourcesSection } from "./ExternalResourcesSection";
import { ForThisVideoSection } from "./ForThisVideoSection";
import { RecommendedSection } from "./RecommendedSection";
import { SidepanelHomeHeader } from "./SidepanelHomeHeader";
import { useActiveTabTitle } from "./useActiveTabTitle";

const SidepanelHome = () => {
  const { navigateToModule } = useSidepanelNavigation();
  const { optionStates } = useSidepanelHomeOptionStates();
  const { currentVideoId, videoEntity } = useSidepanelContext();
  const tabTitle = useActiveTabTitle();

  const openExternal = useCallback(
    (label: string) => {
      if (!studyEntryUrl) {
        return;
      }
      window.open(studyEntryUrl, "_blank", "noopener,noreferrer");
      void trackGaEvent(GAEventName.SIDEPANEL_OPTION_CLICK, {
        option: label,
        source: "sidepanel_home_external",
      });
    },
    [studyEntryUrl],
  );

  const onForVideoRow = useCallback(
    async (id: SidepanelOptionId, label: string) => {
      const row = optionStates[id];
      if (!row?.visible) {
        return;
      }
      if (
        row.state === "loading" ||
        row.state === "disabled" ||
        row.state === "retry"
      ) {
        return;
      }
      if (id === SidepanelOptionId.ASK_AI) {
        // Fire pilens_askai_click event (non-blocking)
        void (async () => {
          try {
            const [hasTranscript, isFirstTime] = await Promise.all([
              getHasTranscript(),
              consumeIsFirstAskAiClick(),
            ]);
            trackAskAiClick({
              has_transcript: hasTranscript,
              is_first_time: isFirstTime,
            });
          } catch (err) {
            console.error("SidepanelHome: pilens_askai_click failed", err);
          }
        })();

        try {
          await messaging.sendToBackground<undefined, { ok?: boolean }>(
            MessageAction.PAUSE_VIDEO_FOR_ASK_AI,
          );
        } catch (error) {
          console.log("SidepanelHome: pause video for Ask AI failed", {
            error,
          });
        }
      }
      await trackGaEvent(GAEventName.SIDEPANEL_OPTION_CLICK, {
        option: label,
        source: "sidepanel_home",
      });
      await navigateToModule(id);
    },
    [navigateToModule, optionStates],
  );

  const thumbUrl = currentVideoId
    ? `https://img.youtube.com/vi/${currentVideoId}/mqdefault.jpg`
    : null;

  const recommendedTitle =
    tabTitle && !tabTitle.toLowerCase().includes("youtube")
      ? tabTitle
      : "This video";

  const resourceRow = optionStates[SidepanelOptionId.RESOURCES];
  const recommendedBlocked =
    !resourceRow?.visible ||
    resourceRow.state === "loading" ||
    resourceRow.state === "disabled" ||
    resourceRow.state === "retry";

  const scheduleMeta = useMemo(() => {
    const raw =
      (videoEntity as { availableAfter?: string } | null)?.availableAfter ??
      (videoEntity as { available_after?: string } | null)?.available_after;
    if (!raw || typeof raw !== "string") {
      return null;
    }
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) {
      return null;
    }
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }, [videoEntity]);

  return (
    <div
      className={`min-h-screen w-full flex flex-col bg-[#101014] text-[#D9D9DA] ${FONT}`}
    >
      <SidepanelHomeHeader />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ForThisVideoSection
          optionStates={optionStates}
          onForVideoRow={onForVideoRow}
        />
        {/*  <ExternalResourcesSection onOpenExternal={openExternal} />
        <RecommendedSection
          recommendedBlocked={recommendedBlocked}
          recommendedTitle={recommendedTitle}
          thumbUrl={thumbUrl}
          scheduleMeta={scheduleMeta}
          onOpenResources={() =>
            void onForVideoRow(SidepanelOptionId.RESOURCES, "recommended")
          }
          onOpenExternal={openExternal}
        /> */}
      </div>
    </div>
  );
};

export default SidepanelHome;

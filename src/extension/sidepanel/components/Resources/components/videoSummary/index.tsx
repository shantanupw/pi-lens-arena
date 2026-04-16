import { useMemo } from "react";
import { Typography } from "@pw-tech/omni-ui";
import TopRightArrow from "@/extension/sidepanel/assets/TopRightArrow";
import Markdown from "react-markdown";
import useGetVideoResources from "../../api/useGetVideoResources";
import { getNavigationHandler } from "@/shared/utils/platform.utils";
import { useResourcesContext } from "../../context";
import { preprocessMarkdown } from "@/shared/lib/utils/markdown-preprocess.lib";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

function VideoSummary() {
  const { resourceEntity, videoLanguage } = useResourcesContext();
  const { data: videoResources } = useGetVideoResources({
    entityId: resourceEntity?.type_id,
  });
  const navigate = getNavigationHandler();

  // Preprocess markdown to fix escaped characters from backend
  const processedMarkdown = useMemo(() => {
    return preprocessMarkdown(videoResources?.summary);
  }, [videoResources?.summary]);

  const handleReadMore = () => {
    trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
      action: "read_more_click",
      section: "video_summary",
      resource_name: "video_summary",
      language: videoLanguage,
    });
    navigate.navigate(
      `/resources/full-video-summary?entityId=${resourceEntity?.type_id ?? ""}`,
    );
  };

  if (!processedMarkdown) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <Typography
        variant="subHeading"
        weight="semi-bold"
        /* @ts-ignore */
        color="#D9D9DA"
        className="text-[18px]"
      >
        Video Summary
      </Typography>
      <Typography
        variant="regular"
        weight="medium"
        /* @ts-ignore */
        color="#BFBFBF"
        className="font-patrick text-[18px] leading-6 line-clamp-4"
      >
        <Markdown>{processedMarkdown}</Markdown>
      </Typography>
      <button
        onClick={handleReadMore}
        className="rounded-full border-[1px] border-[#31313A] px-3 py-1 text-[#FFFFFF] w-fit flex justify-start text-[14px] leading-5"
      >
        Read More{" "}
        <div className="ml-2">
          <TopRightArrow />
        </div>
      </button>
    </div>
  );
}

export default VideoSummary;

import { Typography } from "@pw-tech/omni-ui";
import { useMemo } from "react";
import { useResourcesContext } from "../../context";
import { RelatedContentType, ResourcesHeaderType } from "../../constants";
import type {
  ScreenType,
  AdditionalResourceItem,
  AdditionalResourceSection,
  VideoResourceCategory,
} from "../../types";
import useGetVideoResources from "../../api/useGetVideoResources";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { toResourceKey } from "../../lib/resource-analytics.lib";

function sortAdditionalItemsByDisplayOrder(
  data: AdditionalResourceItem[],
): AdditionalResourceItem[] {
  return [...data].sort((a, b) => a.displayOrder - b.displayOrder);
}

interface RelatedContentCardItem {
  id: string;
  title: string;
  image: string;
  type: RelatedContentType;
  payload:
    | VideoResourceCategory
    | AdditionalResourceSection
    | {
        category: string;
        icon: string;
        chapters: VideoResourceCategory["chapters"];
      };
}

interface RelatedContentProps {
  title?: string;
  type: RelatedContentType;
}

function RelatedContentCard(props: RelatedContentCardItem) {
  const {
    setShowPdfViewer,
    setHeaderType,
    setShowLectureSlides,
    setHeaderTitle,
    setSelectedCategory,
    setSelectedChapterIndex,
    setPdfLink,
    setScreenType,
    videoLanguage,
  } = useResourcesContext();

  const handleClick = () => {
    setHeaderType(ResourcesHeaderType.NESTED_HEADER);

    if (props.type === RelatedContentType.RELATED_CONTENT) {
      setHeaderTitle(props.title);
      const category = props.payload as VideoResourceCategory;
      const firstChapterLink = category.chapters?.[0]?.fileLink ?? "";
      setScreenType("related_content" as ScreenType);
      setSelectedCategory(category);
      setSelectedChapterIndex(0);
      setPdfLink(firstChapterLink);
      setShowLectureSlides(false);
      setShowPdfViewer(true);
      trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
        action: "chapter_selected",
        section: "related_content",
        resource_name: toResourceKey(props.title),
        language: videoLanguage,
      });
      return;
    }

    if (props.type === RelatedContentType.ADDITIONAL_CONTENT) {
      const section = props.payload as AdditionalResourceSection;
      setHeaderTitle(section.data[0]?.title || section.sectionName);
      const mappedCategory: VideoResourceCategory = {
        category: section.sectionName,
        icon: section.data[0]?.icon || section.icon || "",
        chapters: section.data.map((item, index) => ({
          qbgChapterId: `${section.sectionName}-${index}`,
          qbgChapterName: item.title,
          fileLink: item.pdfUrl,
        })),
      };
      const firstChapterLink = section.data[0]?.pdfUrl ?? "";
      setScreenType("additional_content" as ScreenType);
      setSelectedCategory(mappedCategory);
      setSelectedChapterIndex(0);
      setPdfLink(firstChapterLink);
      setShowLectureSlides(false);
      setShowPdfViewer(true);
      trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
        action: "chapter_selected",
        section: "additional_resources",
        resource_name: toResourceKey(section.sectionName),
        language: videoLanguage,
      });
    }
  };

  return (
    <div
      onClick={handleClick}
      className="flex min-w-0 w-full flex-col items-start justify-start gap-4 cursor-pointer rounded-[12px] border-[1px] border-[#3A3A46] bg-[#09090B] p-4"
    >
      <img src={props.image} alt={props.title} className="max-w-full" />
      <span title={props.title} className="block w-full min-w-0">
        {/* @ts-ignore */}
        <Typography
          variant="subHeading"
          weight="semi-bold"
          /* @ts-ignore */
          color="#BFBFBF"
          className="w-full min-w-0 truncate"
        >
          {props.title}
        </Typography>
      </span>
    </div>
  );
}

function RelatedContent(props: RelatedContentProps) {
  const { title = "Related Content", type } = props;
  const { resourceEntity } = useResourcesContext();
  const { data: videoResources } = useGetVideoResources({
    entityId: resourceEntity?.type_id,
  });
  const content = useMemo<RelatedContentCardItem[]>(() => {
    if (!videoResources) {
      return [];
    }

    if (type === RelatedContentType.RELATED_CONTENT) {
      return (
        videoResources.relatedContents?.map((item, index) => ({
          id: `${item.category}-${index}`,
          title: item.category,
          image: item.icon,
          type,
          payload: item,
        })) || []
      );
    }

    return (
      videoResources.additionalResources?.map((section, index) => {
        const orderedData = sortAdditionalItemsByDisplayOrder(section.data);
        return {
          id: `${section.sectionName}-${index}`,
          title: section.sectionName,
          image: orderedData[0]?.icon || section.icon || "",
          type,
          payload: { ...section, data: orderedData },
        };
      }) || []
    );
  }, [type, videoResources]);

  if (!content.length) {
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
        {title}
      </Typography>
      <div className="grid grid-cols-2 gap-4">
        {content.map((item) => (
          <RelatedContentCard key={item.id} {...item} />
        ))}
      </div>
    </div>
  );
}

export default RelatedContent;

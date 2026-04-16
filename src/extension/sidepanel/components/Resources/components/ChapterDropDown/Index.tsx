import { useMemo, useState } from "react";
import { useResourcesContext } from "../../context";
import { capitalizeFirstLetter } from "@/extension/content/lib/utils";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { toResourceKey } from "../../lib/resource-analytics.lib";

const ChapterDropDown = () => {
  const {
    selectedCategory,
    selectedChapterIndex,
    setSelectedChapterIndex,
    setPdfLink,
    setHeaderTitle,
    screenType,
    videoLanguage,
  } = useResourcesContext();
  const [isOpen, setIsOpen] = useState(false);

  const chapters = selectedCategory?.chapters || [];

  const selectedOption = useMemo(() => {
    if (!chapters.length) {
      return null;
    }

    return chapters[selectedChapterIndex] || chapters[0];
  }, [chapters, selectedChapterIndex]);

  const handleSelect = (index: number) => {
    setSelectedChapterIndex(index);
    if (screenType === "additional_content") {
      setHeaderTitle(
        chapters[index]?.qbgChapterName || selectedCategory?.category || "",
      );
      trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
        action: "chapter_selected",
        section: "additional_summary",
        resource_name: toResourceKey(selectedCategory?.category || ""),
        chapter: toResourceKey(chapters[index]?.qbgChapterName || ""),
        language: videoLanguage,
      });
    }
    const nextPdfLink = chapters[index]?.fileLink;
    if (nextPdfLink) {
      setPdfLink(nextPdfLink);
    }
    setIsOpen(false);
  };

  if (!chapters.length || !selectedOption) {
    return null;
  }

  const selectedLabel = capitalizeFirstLetter(selectedOption?.qbgChapterName);

  return (
    <div className="relative pb-3 bg-[#101014]">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full min-w-0 items-center justify-between rounded-lg border border-[#414146] bg-[#101014] px-4 py-3 text-left text-base text-[#D9D9DA] focus:outline-none"
      >
        <span
          title={selectedLabel || undefined}
          className="min-w-0 flex-1 truncate"
        >
          {selectedLabel}
        </span>
        <span
          className={`ml-3 inline-block h-0 w-0 border-x-8 border-t-8 border-x-transparent border-t-[#D9D9DA] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-20 mt-2 rounded-lg border border-[#414146] bg-[#101014] shadow-lg w-full">
          <ul className="max-h-80 overflow-y-auto py-1 px-2 no-scrollbar scrollbar-hide">
            {chapters?.map((option, index) => {
              const isSelected = index === selectedChapterIndex;
              const optionLabel = capitalizeFirstLetter(option?.qbgChapterName);

              return (
                <li key={option.qbgChapterId}>
                  {index !== 0 && <div className="h-px bg-[#26262C]" />}
                  <button
                    type="button"
                    onClick={() => handleSelect(index)}
                    className="flex w-full min-w-0 items-center justify-between px-3 py-2 text-left text-base text-[#D9D9DA] hover:bg-[#1C1C22]"
                  >
                    <span
                      title={optionLabel || undefined}
                      className="mr-4 min-w-0 flex-1 truncate"
                    >
                      {optionLabel}
                    </span>
                    <span
                      className={`flex h-[20px] w-[20px] flex-shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? "border-[#B2A9FF] bg-[#251F3A]"
                          : "border-[#5C5C63]"
                      }`}
                    >
                      <span
                        className={`h-[15px] w-[15px] rounded-full ${
                          isSelected ? "bg-[#B2A9FF]" : "bg-transparent"
                        }`}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ChapterDropDown;

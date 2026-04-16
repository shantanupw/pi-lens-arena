import { Typography } from "@pw-tech/omni-ui";
import { useResourcesContext } from "../../context";
import { capitalizeFirstLetter } from "@/extension/content/lib/utils";

function ChapterTitle() {
  const { selectedCategory, selectedChapterIndex } = useResourcesContext();
  console.log("selectedCategory", selectedCategory);

  const chapterName = capitalizeFirstLetter(
    selectedCategory?.chapters[selectedChapterIndex]?.qbgChapterName,
  );

  return (
    <div className="mb-4 flex min-w-0 flex-col gap-3">
      {/* @ts-ignore */}
      <Typography variant="regular" weight="medium" color="#BFBFBF">
        Chapter {selectedChapterIndex + 1}
      </Typography>
      <span title={chapterName || undefined} className="block min-w-0 w-full">
        {/* @ts-ignore */}
        <Typography
          variant="subHeading"
          weight="semi-bold"
          color="static-grey-1"
          className="min-w-0 truncate"
        >
          {chapterName}
        </Typography>
      </span>
    </div>
  );
}

export default ChapterTitle;

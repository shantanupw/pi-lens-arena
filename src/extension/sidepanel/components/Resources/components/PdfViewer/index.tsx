import { useMemo, useEffect } from "react";

import { useResourcesContext } from "../../context";
import ChapterDropDown from "../ChapterDropDown/Index";
import ChapterTitle from "../ChapterTitle/index";
import { PdfViewer as SharedPdfViewer } from "@/shared/components/PdfViewer";

const PdfViewer = () => {
  const { selectedCategory, selectedChapterIndex, setPdfLink, pdfLink } =
    useResourcesContext();

  const selectedChapter = useMemo(() => {
    if (!selectedCategory?.chapters?.length) {
      return null;
    }
    return (
      selectedCategory.chapters[selectedChapterIndex] ||
      selectedCategory.chapters[0]
    );
  }, [selectedCategory, selectedChapterIndex]);

  const activePdfLink = selectedChapter?.fileLink;

  // Sync pdfLink when chapter changes (e.g. via chapter dropdown); clear when activePdfLink becomes falsy
  useEffect(() => {
    setPdfLink(activePdfLink ?? "");
  }, [activePdfLink, setPdfLink]);

  const effectivePdfUrl = activePdfLink || pdfLink;

  if (!effectivePdfUrl) {
    return null;
  }

  const showChapterUi = (selectedCategory?.chapters?.length || 0) > 1;

  return (
    <div className="flex flex-col bg-[#101014] min-h-[100vh] text-white">
      {showChapterUi && <ChapterDropDown />}
      {showChapterUi && <ChapterTitle />}
      <SharedPdfViewer
        pdfUrl={effectivePdfUrl}
        showZoomControls={true}
        backgroundColor="bg-[#101014]"
        textColor="text-white"
        className="min-h-0"
      />
    </div>
  );
};

export default PdfViewer;

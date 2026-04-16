import { useEffect, useRef, RefObject } from "react";
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";

export const usePdfRenderer = (
  pdfDoc: PDFDocumentProxy | null,
  containerWidth: number,
  zoomLevel: number,
  canvasContainerRef: RefObject<HTMLDivElement | null>,
  scrollContainerRef?: RefObject<HTMLDivElement | null>,
) => {
  // Track active render tasks to cancel them on re-render
  const activeRenderTasksRef = useRef<RenderTask[]>([]);
  const isRenderingRef = useRef(false);
  // Track scroll position as a ratio (0-1) to restore after re-render
  const scrollRatioRef = useRef<number>(0);
  // Track cleanup timeout for old content removal
  const cleanupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!pdfDoc || !canvasContainerRef.current || containerWidth === 0) return;

    // Clear any pending cleanup timeout from previous render
    if (cleanupTimeoutRef.current) {
      clearTimeout(cleanupTimeoutRef.current);
      cleanupTimeoutRef.current = null;
    }

    // Get the scroll container (either provided or find parent)
    const scrollContainer =
      scrollContainerRef?.current || canvasContainerRef.current.parentElement;

    // Save scroll position as a ratio before rendering
    if (scrollContainer && scrollContainer.scrollHeight > 0) {
      scrollRatioRef.current =
        scrollContainer.scrollTop / scrollContainer.scrollHeight;
    }

    // Cancel any in-progress render tasks
    activeRenderTasksRef.current.forEach((task) => {
      try {
        task.cancel();
      } catch {
        // Ignore cancel errors
      }
    });
    activeRenderTasksRef.current = [];

    // Mark as rendering
    isRenderingRef.current = true;

    const container = canvasContainerRef.current;
    // Don't clear yet - avoid flicker; we'll replace when first page is ready

    // Store current width to check for stale renders
    const currentWidth = containerWidth;
    const currentZoom = zoomLevel;
    const savedScrollRatio = scrollRatioRef.current;

    const renderPages = async () => {
      const numPages = pdfDoc.numPages;
      // Base width to fit container (minus padding)
      const baseWidth = currentWidth - 16;

      const renderSinglePage = async (
        pageNum: number,
      ): Promise<HTMLCanvasElement | null> => {
        if (
          !isRenderingRef.current ||
          containerWidth !== currentWidth ||
          zoomLevel !== currentZoom
        ) {
          return null;
        }
        try {
          const page: PDFPageProxy = await pdfDoc.getPage(pageNum);
          if (containerWidth !== currentWidth || zoomLevel !== currentZoom) {
            return null;
          }
          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = baseWidth / baseViewport.width;
          const finalScale = fitScale * currentZoom;
          const viewport = page.getViewport({ scale: finalScale });

          const canvas = document.createElement("canvas");
          canvas.className = "mb-2 block mx-auto";
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = `${viewport.width}px`;
          canvas.style.height = `${viewport.height}px`;

          const context = canvas.getContext("2d");
          if (!context) return null;

          const renderTask = page.render({
            canvasContext: context,
            canvas: canvas,
            viewport: viewport,
          });
          activeRenderTasksRef.current.push(renderTask);
          await renderTask.promise;
          activeRenderTasksRef.current = activeRenderTasksRef.current.filter(
            (t) => t !== renderTask,
          );
          return canvas;
        } catch (err) {
          if (!(err as Error)?.message?.includes("cancelled")) {
            console.error(`Error rendering page ${pageNum}:`, err);
          }
          return null;
        }
      };

      // 1. Render page 1 ONLY first - minimizes data fetch for first paint
      const firstCanvas = await renderSinglePage(1);
      if (
        firstCanvas &&
        containerWidth === currentWidth &&
        zoomLevel === currentZoom &&
        canvasContainerRef.current
      ) {
        // Replace (don't append) - swap old content for new first page to avoid flicker
        canvasContainerRef.current.replaceChildren(firstCanvas);
      }

      // 2. Pages 2–3 in parallel (user already sees page 1)
      if (numPages >= 2) {
        const [c2, c3] = await Promise.all([
          renderSinglePage(2),
          numPages >= 3 ? renderSinglePage(3) : Promise.resolve(null),
        ]);
        for (const canvas of [c2, c3]) {
          if (
            canvas &&
            containerWidth === currentWidth &&
            zoomLevel === currentZoom &&
            canvasContainerRef.current
          ) {
            canvasContainerRef.current.appendChild(canvas);
          }
        }
      }

      // 3. Render remaining pages sequentially
      for (let pageNum = 4; pageNum <= numPages; pageNum++) {
        if (
          !isRenderingRef.current ||
          containerWidth !== currentWidth ||
          zoomLevel !== currentZoom
        ) {
          return; // Don't clear - new effect will replace when ready
        }
        const canvas = await renderSinglePage(pageNum);
        if (
          canvas &&
          containerWidth === currentWidth &&
          zoomLevel === currentZoom &&
          canvasContainerRef.current
        ) {
          canvasContainerRef.current.appendChild(canvas);
        }
      }

      isRenderingRef.current = false;

      // Restore scroll position after all pages rendered
      if (
        containerWidth === currentWidth &&
        zoomLevel === currentZoom &&
        savedScrollRatio > 0 &&
        scrollContainer
      ) {
        requestAnimationFrame(() => {
          if (scrollContainer.scrollHeight > 0) {
            scrollContainer.scrollTop =
              savedScrollRatio * scrollContainer.scrollHeight;
          }
        });
      }
    };

    renderPages();

    // Cleanup function
    return () => {
      isRenderingRef.current = false;
      activeRenderTasksRef.current.forEach((task) => {
        try {
          task.cancel();
        } catch {
          // Ignore cancel errors
        }
      });
      activeRenderTasksRef.current = [];

      // Clear any pending cleanup timeout
      if (cleanupTimeoutRef.current) {
        clearTimeout(cleanupTimeoutRef.current);
        cleanupTimeoutRef.current = null;
      }
    };
    // Note: Ref objects are intentionally omitted from deps - refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfDoc, containerWidth, zoomLevel]);
};

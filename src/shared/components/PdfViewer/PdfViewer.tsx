import React, { useRef, useCallback, useEffect, useState } from "react";
import type { PdfViewerProps } from "./types";
import { usePdfLoader } from "./hooks/usePdfLoader";
import { usePdfZoom } from "./hooks/usePdfZoom";
import { useContainerSize } from "./hooks/useContainerSize";
import { usePdfRenderer } from "./hooks/usePdfRenderer";

import ZoomControls from "./components/ZoomControls";
import PdfShimmer from "./components/PdfShimmer";
import ErrorDisplay from "./components/ErrorDisplay";
import DownloadButton from "./components/DownloadButton";

// Ensure PDF.js is configured
import "./utils/pdfConfig";

const ZOOM_DEBOUNCE_MS = 150;

const PdfViewer: React.FC<PdfViewerProps> = ({
  pdfUrl,
  className = "",
  showZoomControls = true,
  showDownloadButton = false,
  showHeader = false,
  showFooter = false,
  headerSlot,
  footerSlot,
  controlsSlot,
  downloadFilename = "document.pdf",
  onPdfLoad,
  onPdfError,
  onZoomChange,
  onDownload,
  backgroundColor = "bg-[#101014]",
  textColor = "text-white",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Use hooks for PDF functionality
  const { pdfDoc, isLoading, error, retry } = usePdfLoader(
    pdfUrl,
    onPdfLoad,
    onPdfError,
  );
  const { zoomLevel, zoomIn, zoomOut, resetZoom, setZoom } = usePdfZoom();
  const { containerWidth } = useContainerSize(containerRef);

  // Debounce zoom for renderer to avoid continuous re-renders on double-click
  const [debouncedZoom, setDebouncedZoom] = useState(zoomLevel);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedZoom(zoomLevel), ZOOM_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [zoomLevel]);

  // Use the PDF renderer hook - pass debounced zoom to prevent rapid re-renders
  usePdfRenderer(
    pdfDoc,
    containerWidth,
    debouncedZoom,
    canvasContainerRef,
    containerRef,
  );

  // Reset zoom when PDF changes; sync debounced zoom immediately
  useEffect(() => {
    setZoom(1);
    setDebouncedZoom(1);
  }, [pdfUrl, setZoom]);

  // Handle zoom change callback
  useEffect(() => {
    onZoomChange?.(zoomLevel);
  }, [zoomLevel, onZoomChange]);

  // Handle download
  const handleDownload = useCallback(() => {
    if (pdfUrl) {
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.download = downloadFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onDownload?.();
    }
  }, [pdfUrl, downloadFilename, onDownload]);

  // Early return if no PDF URL
  if (!pdfUrl) {
    return null;
  }

  return (
    <div
      className={`flex flex-col flex-1 ${backgroundColor} ${textColor} ${className}`}
    >
      {/* Header Section */}
      {(showHeader || headerSlot) && (
        <div className="flex-shrink-0">{headerSlot}</div>
      )}

      {/* Controls Section */}
      {(showZoomControls || showDownloadButton || controlsSlot) &&
        !isLoading &&
        !error && (
          <div className="flex items-center justify-end gap-2 px-2 py-2 flex-shrink-0">
            <div className="flex items-center gap-2">
              {showDownloadButton && (
                <DownloadButton
                  onDownload={handleDownload}
                  filename={downloadFilename}
                  disabled={!pdfDoc}
                />
              )}
            </div>

            <div className="flex items-center gap-2">
              {controlsSlot}
              {showZoomControls && (
                <ZoomControls
                  zoomLevel={zoomLevel}
                  onZoomIn={zoomIn}
                  onZoomOut={zoomOut}
                  onReset={resetZoom}
                  disabled={!pdfDoc}
                />
              )}
            </div>
          </div>
        )}

      {/* PDF Content */}
      <div ref={containerRef} className="flex flex-1 overflow-auto">
        {isLoading ? (
          <PdfShimmer className={textColor} />
        ) : error ? (
          <ErrorDisplay error={error} onRetry={retry} className={textColor} />
        ) : pdfDoc ? (
          <div ref={canvasContainerRef} className="w-full p-2" />
        ) : null}
      </div>

      {/* Footer Section */}
      {(showFooter || footerSlot) && (
        <div className="flex-shrink-0">{footerSlot}</div>
      )}
    </div>
  );
};

export default PdfViewer;

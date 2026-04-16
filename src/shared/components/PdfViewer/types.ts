import type { ReactNode } from "react";

export interface PdfViewerProps {
    /** URL of the PDF to display */
    pdfUrl: string | null | undefined;
    /** Additional class names for the container */
    className?: string;
    /** Whether to show zoom controls (default: true) */
    showZoomControls?: boolean;
    /** Whether to show download button (default: false) */
    showDownloadButton?: boolean;
    /** Whether to show header section (default: false) */
    showHeader?: boolean;
    /** Whether to show footer section (default: false) */
    showFooter?: boolean;
    /** Custom header slot content */
    headerSlot?: ReactNode;
    /** Custom footer slot content */
    footerSlot?: ReactNode;
    /** Custom controls slot content (appears next to zoom controls) */
    controlsSlot?: ReactNode;
    /** Filename for download (default: "document.pdf") */
    downloadFilename?: string;
    /** Callback when PDF is loaded */
    onPdfLoad?: (numPages: number) => void;
    /** Callback when PDF fails to load */
    onPdfError?: (error: Error) => void;
    /** Callback when zoom level changes */
    onZoomChange?: (zoomLevel: number) => void;
    /** Callback when download button is clicked */
    onDownload?: () => void;
    /** Background color class (default: "bg-[#101014]") */
    backgroundColor?: string;
    /** Text color class (default: "text-white") */
    textColor?: string;
    /** Enable keyboard navigation (default: false) */
    enableKeyboardNavigation?: boolean;
}

export interface ZoomControlsProps {
    zoomLevel: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onReset: () => void;
    disabled?: boolean;
}

export interface LoadingSpinnerProps {
    className?: string;
    progress?: number | null;
}

export interface ErrorDisplayProps {
    error: string;
    onRetry?: () => void;
    className?: string;
}

export interface DownloadButtonProps {
    onDownload: () => void;
    filename?: string;
    disabled?: boolean;
}

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 3;
export const ZOOM_STEP = 0.25;

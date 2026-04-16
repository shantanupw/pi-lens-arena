import { useState, useCallback } from "react";
import { MIN_ZOOM, MAX_ZOOM, ZOOM_STEP } from "../types";

export const usePdfZoom = (initialZoom = 1) => {
    const [zoomLevel, setZoomLevel] = useState(initialZoom);

    const zoomIn = useCallback(() => {
        setZoomLevel((prev) => Math.min(MAX_ZOOM, prev + ZOOM_STEP));
    }, []);

    const zoomOut = useCallback(() => {
        setZoomLevel((prev) => Math.max(MIN_ZOOM, prev - ZOOM_STEP));
    }, []);

    const resetZoom = useCallback(() => {
        setZoomLevel(1);
    }, []);

    const setZoom = useCallback((level: number) => {
        setZoomLevel(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, level)));
    }, []);

    return {
        zoomLevel,
        zoomIn,
        zoomOut,
        resetZoom,
        setZoom,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
    };
};

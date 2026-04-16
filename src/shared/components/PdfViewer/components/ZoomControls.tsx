import React from "react";
import { ZoomControlsProps, MIN_ZOOM, MAX_ZOOM } from "../types";

const ZoomControls: React.FC<ZoomControlsProps> = ({
    zoomLevel,
    onZoomIn,
    onZoomOut,
    onReset,
    disabled = false,
}) => {
    return (
        <div className="flex items-center gap-2">
            <button
                onClick={onZoomOut}
                disabled={disabled || zoomLevel <= MIN_ZOOM}
                className="w-7 h-7 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:opacity-50 rounded flex items-center justify-center text-white text-sm font-bold cursor-pointer disabled:cursor-not-allowed"
                aria-label="Zoom out"
            >
                −
            </button>
            <button
                onClick={onReset}
                disabled={disabled}
                className="px-2 h-7 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:opacity-50 rounded flex items-center justify-center text-white text-xs font-medium min-w-[48px] cursor-pointer disabled:cursor-not-allowed"
                aria-label="Reset zoom"
            >
                {Math.round(zoomLevel * 100)}%
            </button>
            <button
                onClick={onZoomIn}
                disabled={disabled || zoomLevel >= MAX_ZOOM}
                className="w-7 h-7 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:opacity-50 rounded flex items-center justify-center text-white text-sm font-bold cursor-pointer disabled:cursor-not-allowed"
                aria-label="Zoom in"
            >
                +
            </button>
        </div>
    );
};

export default ZoomControls;

import React from "react";
import { DownloadButtonProps } from "../types";

const DownloadButton: React.FC<DownloadButtonProps> = ({
    onDownload,
    filename = "document.pdf",
    disabled = false,
}) => {
    return (
        <button
            onClick={onDownload}
            disabled={disabled}
            className="w-7 h-7 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:opacity-50 rounded flex items-center justify-center text-white cursor-pointer disabled:cursor-not-allowed"
            aria-label={`Download ${filename}`}
            title={`Download ${filename}`}
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
        </button>
    );
};

export default DownloadButton;

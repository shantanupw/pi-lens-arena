import React from "react";
import { ErrorDisplayProps } from "../types";

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
    error,
    onRetry,
    className = "",
}) => {
    return (
        <div className={`flex flex-col items-center justify-center w-full h-[100vh] gap-4 ${className}`}>
            <span className="text-red-500">{error}</span>
            {onRetry && (
                <button
                    onClick={onRetry}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded text-white text-sm cursor-pointer"
                >
                    Retry
                </button>
            )}
        </div>
    );
};

export default ErrorDisplay;

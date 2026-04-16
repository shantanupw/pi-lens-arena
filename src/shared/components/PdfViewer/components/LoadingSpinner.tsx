import React from "react";
import { LoadingSpinnerProps } from "../types";

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  className = "",
  progress = null,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center w-full min-h-[200px] gap-2 ${className}`}
    >
      <div>Loading PDF...</div>
      {progress != null && (
        <div className="text-sm opacity-70">{progress}%</div>
      )}
    </div>
  );
};

export default LoadingSpinner;

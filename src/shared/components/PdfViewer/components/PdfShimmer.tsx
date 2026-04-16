import React from "react";

interface PdfShimmerProps {
  className?: string;
  pageCount?: number;
}

const LINE_WIDTHS = [
  "w-full",
  "w-5/6",
  "w-4/5",
  "w-3/4",
  "w-11/12",
  "w-full",
  "w-2/3",
  "w-5/6",
];

const PdfShimmer: React.FC<PdfShimmerProps> = ({
  className = "",
  pageCount = 8,
}) => {
  return (
    <div
      className={`flex flex-col items-center w-full min-h-[100vh] p-4 gap-4 ${className}`}
    >
      {Array.from({ length: pageCount }).map((_, i) => (
        <div
          key={i}
          className="relative w-full max-w-[600px] overflow-hidden rounded-sm bg-white/[0.06] animate-shimmer-page"
          style={{
            aspectRatio: "210/297",
            animationDelay: `${i * 80}ms`,
          }}
        >
          {/* Dense lines - fills page like a document */}
          <div className="absolute inset-4 flex flex-col gap-2">
            <div className="h-5 w-2/3 rounded bg-white/[0.1] mb-2" />
            <div className="h-3 w-1/2 rounded bg-white/[0.06] mb-3" />
            {Array.from({ length: 28 }).map((__, j) => (
              <div
                key={j}
                className={`h-2.5 rounded bg-white/[0.06] ${LINE_WIDTHS[j % LINE_WIDTHS.length]}`}
              />
            ))}
          </div>
          <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/12 to-transparent" />
        </div>
      ))}
    </div>
  );
};

export default PdfShimmer;

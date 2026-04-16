interface QuizErrorFallbackProps {
  onRetry: () => void;
}

const QuizErrorFallback = ({ onRetry }: QuizErrorFallbackProps) => {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-4">
      <div className="flex size-16 items-center justify-center rounded-full bg-[#1e1e24]">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#EF4444"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-[#D9D9DA]">
          Kuch galat ho gaya!
        </p>
        <p className="text-xs text-[#BFBFBF] mt-1">
          Quiz load nahi ho paya. Please try again.
        </p>
      </div>
      <button
        onClick={onRetry}
        className="flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#7363FC] px-6 py-2 transition-colors hover:bg-[#6353EC] cursor-pointer"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
          <path d="M16 21h5v-5" />
        </svg>
        <span className="text-xs font-semibold text-white">Retry</span>
      </button>
    </div>
  );
};

export default QuizErrorFallback;

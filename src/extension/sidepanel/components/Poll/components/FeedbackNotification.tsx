import type { FeedbackNotificationProps } from "../types";

export const FeedbackNotification = ({
  message,
  onClose,
}: FeedbackNotificationProps) => {
  return (
    <div className="bg-grey-10 border border-grey-300 rounded-lg p-4 flex items-center justify-between gap-4 shadow-lg">
      <p className="font-['Reddit_Sans',sans-serif] font-semibold text-base text-text-heading flex-1">
        {message}
      </p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-text-heading hover:opacity-80 transition-opacity"
          aria-label="Close notification"
        >
          ✕
        </button>
      )}
    </div>
  );
};

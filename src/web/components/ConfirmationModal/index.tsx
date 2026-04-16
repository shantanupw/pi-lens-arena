interface ConfirmationModalProps {
  isOpen?: boolean;
  title: string;
  description?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onCancel?: () => void;
  onClose?: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

const ConfirmationModal = ({
  isOpen = true,
  title,
  description,
  message,
  confirmText = "Yes",
  cancelText = "Cancel",
  onCancel,
  onClose,
  onConfirm,
  isLoading = false,
}: ConfirmationModalProps) => {
  const handleClose = onClose || onCancel;
  const displayMessage = message || description;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-grey-10 rounded-xl p-6 mx-4 max-w-sm w-full">
        <div className="flex items-start justify-between mb-4">
          <h2 className="text-lg font-semibold text-text-heading">{title}</h2>
          <button
            onClick={handleClose}
            className="p-1 text-text-body hover:text-text-heading transition-colors"
            disabled={isLoading}
          >
            <CloseIcon />
          </button>
        </div>
        <p className="text-text-body text-sm mb-6 whitespace-pre-line">
          {displayMessage}
        </p>
        <div className="flex gap-3">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="flex-1 py-3 px-4 rounded-lg border border-grey-200 text-text-heading font-medium hover:bg-grey-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="flex-1 py-3 px-4 rounded-lg bg-white text-grey-6 font-semibold hover:bg-grey-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

// Close Icon for Modal
const CloseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
  >
    <path
      d="M15 5L5 15M5 5L15 15"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default ConfirmationModal;

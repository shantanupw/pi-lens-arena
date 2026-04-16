interface TestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
}

const TestModal = ({ isOpen, onClose, onConfirm }: TestModalProps) => {
  if (!isOpen) return null;

  // Mock data
  const mockData = {
    title: "Quiz Information",
    description: "This is a test modal with mock data",
    stats: [
      { label: "Total Attempts", value: "12" },
      { label: "Best Score", value: "85%" },
      { label: "Average Time", value: "15:30" },
      { label: "Last Attempt", value: "2 days ago" },
    ],
    details: [
      { key: "Quiz ID", value: "68bfe391cfba378228bc8730" },
      { key: "Status", value: "In Progress" },
      { key: "Questions", value: "25" },
      { key: "Time Limit", value: "60 minutes" },
    ],
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative mx-4 w-full max-w-md bg-grey-50 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="relative pt-6 pb-4 px-4">
          <h2 className="text-xl font-semibold text-text-heading text-center">
            {mockData.title}
          </h2>
          <button
            onClick={onClose}
            className="absolute right-4 top-6 p-1 hover:bg-grey-200 rounded-lg transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Description */}
        <p className="text-sm text-text-body text-center px-4 mb-6">
          {mockData.description}
        </p>

        {/* Stats Card */}
        <div className="mx-4 mb-4 bg-grey-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-text-heading mb-3">
            Statistics
          </h3>
          {mockData.stats.map((stat, index) => (
            <div
              key={index}
              className="flex items-center justify-between py-2 border-b border-grey-300 last:border-b-0"
            >
              <span className="text-sm text-text-body">{stat.label}</span>
              <span className="text-sm font-semibold text-text-heading">
                {stat.value}
              </span>
            </div>
          ))}
        </div>

        {/* Details Card */}
        <div className="mx-4 mb-6 bg-grey-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-text-heading mb-3">
            Details
          </h3>
          {mockData.details.map((detail, index) => (
            <div
              key={index}
              className="flex items-center justify-between py-2 border-b border-grey-300 last:border-b-0"
            >
              <span className="text-sm text-text-body">{detail.key}</span>
              <span className="text-sm font-semibold text-text-heading">
                {detail.value}
              </span>
            </div>
          ))}
        </div>

        {/* Footer Buttons */}
        <div className="px-4 pb-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-none w-24 py-3 px-4 bg-grey-200 text-text-heading font-semibold rounded-lg hover:bg-grey-300 transition-colors"
          >
            Close
          </button>
          {onConfirm && (
            <button
              onClick={onConfirm}
              className="flex-1 py-3 px-4 bg-white text-grey-6 font-semibold rounded-lg hover:bg-grey-100 transition-colors"
            >
              Confirm
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Close Icon
const CloseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M18 6L6 18M6 6L18 18"
      stroke="#D9D9DA"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default TestModal;

import { Typography } from "@pw-tech/omni-ui";

interface GoalsFieldProps {
  onClick: () => void;
  selectedGoals?: string[];
  options?: Array<{ value: string; displayName: string; [key: string]: any }>;
}

const GoalsField = (props: GoalsFieldProps) => {
  const { onClick, selectedGoals = [], options = [] } = props;

  // Map selected goal values to displayNames
  const getDisplayName = (value: string) => {
    const option = options.find((opt) => opt.value === value);
    return option?.displayName || value;
  };

  const displayGoals = selectedGoals.map((goal) => getDisplayName(goal));

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
      <Typography
        variant="regular"
        weight="medium"
        className="flex-shrink-0 w-full sm:w-[140px] lg:w-[180px]"
        style={{ color: "#BFBFBF" }}
      >
        Goals
      </Typography>
      <div className="flex-1 w-full sm:max-w-[300px]">
        {selectedGoals.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#D9D9DA" }}
            >
              {displayGoals.join(", ")}
            </Typography>
            <button
              type="button"
              onClick={onClick}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              style={{ color: "#B2A9FF" }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 5V19M5 12H19"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <Typography variant="regular" weight="medium">
                Add
              </Typography>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onClick}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            style={{ color: "#B2A9FF" }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 5V19M5 12H19"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <Typography variant="regular" weight="medium">
              Add now
            </Typography>
          </button>
        )}
      </div>
    </div>
  );
};

export default GoalsField;

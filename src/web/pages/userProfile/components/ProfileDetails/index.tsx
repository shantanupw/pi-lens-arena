import { Typography } from "@pw-tech/omni-ui";
import { ProfileDetailsProps } from "../../types";

const ProfileDetails = (props: ProfileDetailsProps) => {
  const { profile, onEditClick, onAddGoalsClick } = props;

  // Normalize goals once to handle both goalsViewValue and goals
  const goals = profile.goalsViewValue || profile.goals || [];

  const FieldRow = ({
    label,
    children,
    showDivider = true,
  }: {
    label: string;
    children: React.ReactNode;
    showDivider?: boolean;
  }) => (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 lg:pb-4">
        <Typography
          variant="regular"
          weight="medium"
          className="lg:w-[220px] flex-shrink-0"
          style={{ color: "#BFBFBF" }}
        >
          {label}
        </Typography>
        <div className="flex-1 w-full lg:w-auto mt-2 lg:mt-0">{children}</div>
      </div>
      {showDivider && <div className="h-px bg-[#3a3a46] lg:hidden" />}
    </>
  );

  return (
    <div className="w-full">
      <div className="hidden lg:block">
        <div className="flex items-center justify-between mb-6">
          <Typography
            variant="heading3"
            weight="bold"
            style={{ color: "#D9D9DA" }}
          >
            My Profile
          </Typography>
          <button
            type="button"
            onClick={onEditClick}
            className="flex items-center gap-1 hover:opacity-80 transition-opacity"
            style={{ color: "#B2A9FF" }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M11.3333 2.00004C11.5084 1.82493 11.7163 1.68605 11.9447 1.59131C12.1731 1.49657 12.4173 1.44775 12.6667 1.44775C12.916 1.44775 13.1602 1.49657 13.3886 1.59131C13.617 1.68605 13.8249 1.82493 14 2.00004C14.1751 2.17515 14.314 2.38305 14.4087 2.61143C14.5035 2.83981 14.5523 3.08406 14.5523 3.33337C14.5523 3.58269 14.5035 3.82694 14.4087 4.05532C14.314 4.2837 14.1751 4.4916 14 4.66671L5.00001 13.6667L1.33334 14.6667L2.33334 11L11.3333 2.00004Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <Typography variant="regular" weight="medium">
              Edit
            </Typography>
          </button>
        </div>

        <div className="bg-grey-10 rounded-xl p-6 flex flex-col gap-0">
          <FieldRow label="Name">
            <Typography
              variant="regular"
              weight="semi-bold"
              className="break-words"
              style={{ color: "#D9D9DA" }}
            >
              {profile.name}
            </Typography>
          </FieldRow>

          <FieldRow label="Phone No.">
            <Typography
              variant="regular"
              weight="semi-bold"
              className="break-words"
              style={{ color: "#D9D9DA" }}
            >
              {profile.phoneNumber}
            </Typography>
          </FieldRow>

          <FieldRow label="Class">
            <Typography
              variant="regular"
              weight="semi-bold"
              className="break-words"
              style={{ color: "#D9D9DA" }}
            >
              {profile.classViewValue || profile.class}
            </Typography>
          </FieldRow>

          <FieldRow label="Board/State Board">
            <Typography
              variant="regular"
              weight="semi-bold"
              className="break-words"
              style={{ color: "#D9D9DA" }}
            >
              {profile.boardViewValue || profile.board}
            </Typography>
          </FieldRow>

          <FieldRow label="Goals" showDivider={false}>
            {goals.length === 0 ? (
              <button
                type="button"
                onClick={onAddGoalsClick}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                style={{ color: "#B2A9FF" }}
              >
                <svg
                  width="20"
                  height="20"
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
            ) : (
              <div className="flex flex-wrap gap-1">
                {goals?.map((goal, index) => (
                  <Typography
                    key={index}
                    variant="regular"
                    weight="semi-bold"
                    style={{ color: "#D9D9DA" }}
                  >
                    {goal}
                    {index < goals.length - 1 ? "," : ""}
                  </Typography>
                ))}
              </div>
            )}
          </FieldRow>
        </div>
      </div>

      {/* Mobile view */}
      <div className="lg:hidden">
        <div className="bg-grey-10 rounded-xl p-4 sm:p-6 flex flex-col">
          <FieldRow label="Phone No.">
            <Typography
              variant="regular"
              weight="semi-bold"
              className="break-words"
              style={{ color: "#D9D9DA" }}
            >
              {profile.phoneNumber}
            </Typography>
          </FieldRow>

          <FieldRow label="Name">
            <div className="flex items-center justify-between">
              <Typography
                variant="regular"
                weight="semi-bold"
                className="break-words flex-1"
                style={{ color: "#D9D9DA" }}
              >
                {profile.name}
              </Typography>
              <button
                type="button"
                onClick={onEditClick}
                aria-label="Edit name"
                className="ml-2 flex-shrink-0 hover:opacity-80 transition-opacity"
                style={{ color: "#B2A9FF" }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M11.3333 2.00004C11.5084 1.82493 11.7163 1.68605 11.9447 1.59131C12.1731 1.49657 12.4173 1.44775 12.6667 1.44775C12.916 1.44775 13.1602 1.49657 13.3886 1.59131C13.617 1.68605 13.8249 1.82493 14 2.00004C14.1751 2.17515 14.314 2.38305 14.4087 2.61143C14.5035 2.83981 14.5523 3.08406 14.5523 3.33337C14.5523 3.58269 14.5035 3.82694 14.4087 4.05532C14.314 4.2837 14.1751 4.4916 14 4.66671L5.00001 13.6667L1.33334 14.6667L2.33334 11L11.3333 2.00004Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </FieldRow>

          <FieldRow label="Class">
            <div className="flex items-center justify-between">
              <Typography
                variant="regular"
                weight="semi-bold"
                className="break-words flex-1"
                style={{ color: "#D9D9DA" }}
              >
                {profile.classViewValue || profile.class}
              </Typography>
              <button
                type="button"
                onClick={onEditClick}
                aria-label="Edit class"
                className="ml-2 flex-shrink-0 hover:opacity-80 transition-opacity"
                style={{ color: "#B2A9FF" }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M11.3333 2.00004C11.5084 1.82493 11.7163 1.68605 11.9447 1.59131C12.1731 1.49657 12.4173 1.44775 12.6667 1.44775C12.916 1.44775 13.1602 1.49657 13.3886 1.59131C13.617 1.68605 13.8249 1.82493 14 2.00004C14.1751 2.17515 14.314 2.38305 14.4087 2.61143C14.5035 2.83981 14.5523 3.08406 14.5523 3.33337C14.5523 3.58269 14.5035 3.82694 14.4087 4.05532C14.314 4.2837 14.1751 4.4916 14 4.66671L5.00001 13.6667L1.33334 14.6667L2.33334 11L11.3333 2.00004Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </FieldRow>

          <FieldRow label="Goals">
            <div className="flex items-center justify-between">
              {goals?.length === 0 ? (
                <button
                  type="button"
                  onClick={onAddGoalsClick}
                  className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                  style={{ color: "#B2A9FF" }}
                >
                  <svg
                    width="20"
                    height="20"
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
              ) : (
                <div className="flex flex-col gap-1">
                  {goals?.map((goal, index) => (
                    <Typography
                      key={index}
                      variant="regular"
                      weight="semi-bold"
                      style={{ color: "#D9D9DA" }}
                    >
                      {goal}
                      {index < goals?.length - 1 ? "," : ""}
                    </Typography>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={onEditClick}
                aria-label="Edit goals"
                className="ml-2 flex-shrink-0 hover:opacity-80 transition-opacity"
                style={{ color: "#B2A9FF" }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M11.3333 2.00004C11.5084 1.82493 11.7163 1.68605 11.9447 1.59131C12.1731 1.49657 12.4173 1.44775 12.6667 1.44775C12.916 1.44775 13.1602 1.49657 13.3886 1.59131C13.617 1.68605 13.8249 1.82493 14 2.00004C14.1751 2.17515 14.314 2.38305 14.4087 2.61143C14.5035 2.83981 14.5523 3.08406 14.5523 3.33337C14.5523 3.58269 14.5035 3.82694 14.4087 4.05532C14.314 4.2837 14.1751 4.4916 14 4.66671L5.00001 13.6667L1.33334 14.6667L2.33334 11L11.3333 2.00004Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </FieldRow>

          <FieldRow label="Board" showDivider={false}>
            <div className="flex items-center justify-between">
              <Typography
                variant="regular"
                weight="semi-bold"
                className="break-words flex-1"
                style={{ color: "#D9D9DA" }}
              >
                {profile.boardViewValue || profile.board}
              </Typography>
              <button
                type="button"
                onClick={onEditClick}
                aria-label="Edit board"
                className="ml-2 flex-shrink-0 hover:opacity-80 transition-opacity"
                style={{ color: "#B2A9FF" }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M11.3333 2.00004C11.5084 1.82493 11.7163 1.68605 11.9447 1.59131C12.1731 1.49657 12.4173 1.44775 12.6667 1.44775C12.916 1.44775 13.1602 1.49657 13.3886 1.59131C13.617 1.68605 13.8249 1.82493 14 2.00004C14.1751 2.17515 14.314 2.38305 14.4087 2.61143C14.5035 2.83981 14.5523 3.08406 14.5523 3.33337C14.5523 3.58269 14.5035 3.82694 14.4087 4.05532C14.314 4.2837 14.1751 4.4916 14 4.66671L5.00001 13.6667L1.33334 14.6667L2.33334 11L11.3333 2.00004Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </FieldRow>
        </div>
      </div>
    </div>
  );
};

export default ProfileDetails;

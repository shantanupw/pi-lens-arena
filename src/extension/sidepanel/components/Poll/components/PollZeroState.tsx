import { Typography } from "@pw-tech/omni-ui";
import user from "@/extension/sidepanel/assets/svg/NoUser.svg";

interface PollZeroStateProps {
  onClose?: () => void;
}

export const PollZeroState = ({ onClose }: PollZeroStateProps) => {
  return (
    <div className="bg-grey-6 flex flex-1 flex-col items-center justify-center w-full h-full">
      <div className="box-border flex flex-col gap-2 items-center justify-center px-2 py-4 w-full">
        {/* Icon */}
        <div className="relative shrink-0 size-10">
          <img
            alt="No polls icon"
            className="block max-w-none size-full"
            src={user}
          />
        </div>
        {/* Text */}
        <div className="flex flex-col justify-center leading-0 shrink-0  whitespace-nowrap">
          <Typography
            variant="subHeading"
            weight="bold"
            style={{ color: "#D9D9DA" }}
          >
            No Polls has been conducted yet
          </Typography>
        </div>
      </div>
    </div>
  );
};

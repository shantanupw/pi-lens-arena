import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Typography } from "@pw-tech/omni-ui";
import ProfileDropdown from "../ProfileDropdown";

interface PageHeaderProps {
  onBackClick?: () => void;
  title?: string;
  rightAction?: ReactNode;
  className?: string;
  showProfile?: boolean;
  userName?: string;
  userAvatar?: string;
  onLogoutClick?: () => void;
  onProfileClick?: () => void;
  onWatchHistoryClick?: () => void;
}

const PageHeader = (props: PageHeaderProps) => {
  const {
    onBackClick,
    title,
    rightAction,
    className,
    showProfile = false,
    userName,
    userAvatar,
    onLogoutClick,
    onProfileClick,
    onWatchHistoryClick,
  } = props;
  const navigate = useNavigate();

  const handleBackClick = () => {
    if (onBackClick) {
      onBackClick();
    } else {
      navigate(-1);
    }
  };

  return (
    <div
      className={`flex items-center justify-between gap-4 h-16 sm:h-20 px-4 sm:px-6 lg:px-20 border-b border-[#3a3a46] bg-grey-6 ${
        className || ""
      }`}
    >
      <button
        type="button"
        onClick={handleBackClick}
        className="flex items-center gap-2 cursor-pointer"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M10 12L6 8L10 4"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <Typography
          variant="small"
          weight="semi-bold"
          style={{ color: "#D9D9DA" }}
        >
          Back
        </Typography>
      </button>
      {title && (
        <div className="flex-1 flex justify-center">
          <Typography variant="heading3" weight="bold">
            {title}
          </Typography>
        </div>
      )}
      <div className="flex items-center gap-6">
        {rightAction && <div>{rightAction}</div>}
        {showProfile && (
          <ProfileDropdown
            userName={userName}
            userAvatar={userAvatar}
            onLogoutClick={onLogoutClick}
            onProfileClick={onProfileClick}
            onWatchHistoryClick={onWatchHistoryClick}
          />
        )}
      </div>
    </div>
  );
};

export default PageHeader;

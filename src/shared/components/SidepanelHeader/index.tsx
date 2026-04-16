import { ReactNode } from "react";
import { Typography } from "@pw-tech/omni-ui";
import Close from "@/extension/sidepanel/assets/Close";
import Back from "@/extension/sidepanel/assets/Back";
import Download from "@/extension/sidepanel/assets/Download";
import { useSidepanelNavigation } from "@/extension/sidepanel/hooks/useSidepanelNavigation";

const hostUrl = process.env.PUBLIC_HOST_URL || "";
const watchHistoryUrl = hostUrl
  ? `${hostUrl.replace(/\/$/, "")}/watch-history`
  : "";

interface SidepanelHeaderProps {
  title: string | ReactNode;
  onHomeClick?: () => void;
  onCloseClick?: () => void;
  onBackClick?: () => void;
  onDownloadClick?: () => void;
  rightSlot?: ReactNode;
  showHomeButton?: boolean;
  showCloseButton?: boolean;
  showBackButton?: boolean;
  showDownloadButton?: boolean;
  badgeLabel?: string;
  badgeClassName?: string;
  className?: string;
  contentClassName?: string;
  titleAlign?: "left" | "center";
}

const SidepanelHeader = (props: SidepanelHeaderProps) => {
  const {
    title,
    onHomeClick,
    onCloseClick,
    onBackClick,
    onDownloadClick,
    rightSlot,
    showCloseButton = false,
    showBackButton = false,
    showDownloadButton = false,
    badgeLabel,
    badgeClassName = "",
    className = "",
    contentClassName = "",
    titleAlign = "left",
  } = props;

  const { navigateToHome } = useSidepanelNavigation();

  const renderTitle = () => {
    if (typeof title === "string") {
      const isCenter = titleAlign === "center";
      return (
        <span
          title={title}
          className={`block min-w-0 ${isCenter ? "w-full" : "max-w-full"}`}
        >
          {/* @ts-ignore */}
          <Typography
            variant="heading4"
            weight="bold"
            /* @ts-ignore */
            color="#D9D9DA"
            className={`text-[20px] min-w-0 truncate ${isCenter ? "w-full text-center" : ""}`}
          >
            {title}
          </Typography>
        </span>
      );
    }

    return title;
  };

  const renderBadge = () => {
    if (!badgeLabel) return null;

    return (
      <div
        className={`bg-auxillary-red-400 flex flex-col gap-2.5 h-5 items-center justify-center px-2 py-0 rounded-[160px] shrink-0 ${badgeClassName}`}
      >
        <span className="font-['Reddit_Sans',sans-serif] font-semibold leading-[18px] shrink-0 text-xs text-white">
          {badgeLabel}
        </span>
      </div>
    );
  };

  const isCenterAligned = titleAlign === "center";

  const handleHomeClick = () => {
    if (watchHistoryUrl) {
      window.open(watchHistoryUrl, "_blank");
    }

    if (onHomeClick) {
      onHomeClick();
    } else {
      // Fallback: navigate to sidepanel home
      navigateToHome();
    }
  };

  return (
    <div
      className={`flex items-center justify-between ${isCenterAligned ? "relative" : ""} ${className}`}
    >
      <div
        className={`flex min-w-0 flex-1 items-center gap-2 ${contentClassName}`}
      >
        {showBackButton ? (
          <div className="cursor-pointer p-2" onClick={onBackClick}>
            <Back />
          </div>
        ) : null}
        {!isCenterAligned ? (
          <>
            {renderTitle()}
            {renderBadge()}
          </>
        ) : null}
      </div>

      {isCenterAligned ? (
        <div className="pointer-events-none absolute left-1/2 top-1/2 flex w-[calc(100%-6.5rem)] min-w-0 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 px-1">
          <div className="pointer-events-auto flex min-w-0 max-w-full items-center justify-center gap-2">
            {renderTitle()}
            {renderBadge()}
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        {showDownloadButton && (
          <div className="cursor-pointer p-2" onClick={onDownloadClick}>
            <Download />
          </div>
        )}
        {/* {showHomeButton && (
          <div className="cursor-pointer p-2" onClick={handleHomeClick}>
            <Home />
          </div>
        )} */}
        {showCloseButton && (
          <div className="cursor-pointer p-2" onClick={onCloseClick}>
            <Close />
          </div>
        )}
        {rightSlot}
      </div>
    </div>
  );
};

export default SidepanelHeader;

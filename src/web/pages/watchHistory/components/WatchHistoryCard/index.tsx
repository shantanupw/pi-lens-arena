import { useState, useRef, useEffect } from "react";
import Trash from "@icons/trash.svg";
import { Typography } from "@pw-tech/omni-ui";
import { WatchHistoryItem } from "../../types";
import styles from "./index.module.css";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import {
  PI_LENS_WEB_TO_EXTENSION_TYPES,
  postWebToExtensionBridge,
} from "@/shared/messaging/web-extension-protocol";

interface WatchHistoryCardProps {
  item: WatchHistoryItem;
  onDelete?: (activityId: string) => void;
}

const WatchHistoryCard = (props: WatchHistoryCardProps) => {
  const { item, onDelete } = props;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen]);

  const handleMenuToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMenuOpen(!isMenuOpen);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click when clicking delete
    setIsMenuOpen(false);
    if (item.id && onDelete) {
      onDelete(item.id);
    }
  };

  const handleCardClick = async () => {
    if (!item.videoId) {
      return;
    }

    const startSeconds = item.lastVisitedAtSecond ?? 0;
    const timeParam = startSeconds > 0 ? `&t=${startSeconds}` : "";
    const youtubeUrl = `https://www.youtube.com/watch?v=${item.videoId}${timeParam}`;

    trackGaEvent(GAEventName.PI_LENS_HOME_VIEW_HISTORY_ACTION, {
      video_url: youtubeUrl,
      video_title: item.title,
      channel_name: item.channelName,
    });

    // Open YouTube tab
    window.open(youtubeUrl, "_blank", "noopener,noreferrer");

    // If we have an activityId, send it via window.postMessage to content script
    // which will forward it to background script
    // (chrome.runtime is not available in web page context)
    if (item.id && item.videoId) {
      try {
        postWebToExtensionBridge(
          {
            type: PI_LENS_WEB_TO_EXTENSION_TYPES.VIDEO_ACTIVITY_FROM_HISTORY,
            payload: {
              videoId: item.videoId,
              activityId: item.id,
            },
          },
          window.location.origin,
        );
        console.log("[WatchHistory] Sent video activity from history", {
          videoId: item.videoId,
          activityId: item.id,
        });
      } catch (error) {
        console.error("[WatchHistory] Error sending video activity:", error);
      }
    }
  };

  return (
    <div className={styles.card} onClick={handleCardClick}>
      <div className={styles.thumbnailContainer}>
        <div className={styles.thumbnail}>
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            className={styles.thumbnailImage}
          />
          {/* <div className={styles.thumbnailOverlay} /> */}
        </div>
        {item.isLive && (
          <div className={styles.liveBadge}>
            <Typography
              variant="tiny"
              weight="semi-bold"
              style={{ color: "#FFFFFF" }}
            >
              Live
            </Typography>
          </div>
        )}
      </div>

      <div className={styles.details}>
        <div className={styles.titleRow}>
          <Typography
            variant="regular"
            weight="semi-bold"
            style={{ color: "#BFBFBF" }}
            className={styles.title}
          >
            {item.title}
          </Typography>
          {onDelete && item.id && item.id.length > 0 && (
            <div className={styles.menuContainer} ref={menuRef}>
              <button
                className={styles.menuButton}
                onClick={handleMenuToggle}
                aria-label="More options"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="8" cy="2" r="1.5" fill="white" />
                  <circle cx="8" cy="8" r="1.5" fill="white" />
                  <circle cx="8" cy="14" r="1.5" fill="white" />
                </svg>
              </button>
              {isMenuOpen && (
                <div className={styles.dropdown}>
                  <button
                    className={styles.dropdownItem}
                    onClick={handleDeleteClick}
                  >
                    <img src={Trash} alt="Delete" />

                    <Typography
                      variant="small"
                      weight="medium"
                      style={{ color: "#D9D9DA" }}
                    >
                      Remove from watch history
                    </Typography>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className={styles.channelInfo}>
          {item.channelLogo && (
            <div className={styles.channelLogo}>
              <img
                src={item.channelLogo}
                alt={item.channelName}
                className={styles.channelLogoImage}
              />
            </div>
          )}
          <Typography
            variant="small"
            weight="medium"
            style={{ color: "#BFBFBF" }}
            className={styles.channelName}
          >
            {item.channelName}
          </Typography>
        </div>
      </div>
    </div>
  );
};

export default WatchHistoryCard;

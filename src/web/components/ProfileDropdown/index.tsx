import { useState, useRef, useEffect } from "react";
import { Typography } from "@pw-tech/omni-ui";
import { useNavigate } from "react-router-dom";
import { ASSETS } from "@/shared/constants/constants";
import React from "react";
import RateUsModal from "../RateUsModal";
import styles from "./profileDropdown.module.css";

interface ProfileDropdownProps {
  userName?: string;
  userAvatar?: string;
  onLogoutClick?: () => void;
  onProfileClick?: () => void;
  onWatchHistoryClick?: () => void;
}

const ProfileDropdown = (props: ProfileDropdownProps) => {
  const {
    userName = "User",
    userAvatar,
    onLogoutClick,
    onProfileClick,
    onWatchHistoryClick,
  } = props;
  const DEFAULT_AVATAR = ASSETS.DEFAULT_AVATAR;

  const [isOpen, setIsOpen] = useState(false);
  const [isRateUsModalOpen, setIsRateUsModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleProfileClick = () => {
    setIsOpen(false);
    if (onProfileClick) {
      onProfileClick();
    } else {
      navigate("/userProfile");
    }
  };

  const handleWatchHistoryClick = () => {
    setIsOpen(false);
    if (onWatchHistoryClick) {
      onWatchHistoryClick();
    } else {
      navigate("/watch-history");
    }
  };

  const handleLogoutClick = () => {
    setIsOpen(false);
    onLogoutClick?.();
  };

  const handleRateUsClick = () => {
    setIsOpen(false);
    setIsRateUsModalOpen(true);
  };

  const handlePrivacyPolicyClick = () => {
    setIsOpen(false);
    window.open("https://pi-lens.pw.live/privacy-policy.html", "_blank");
  };

  return (
    <div className={styles.container} ref={dropdownRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className={styles.userInfo}>
          <Typography
            variant="small"
            weight="semi-bold"
            style={{ color: "#D9D9DA" }}
          >
            Hi, {userName}
          </Typography>
        </div>
        <div className={styles.avatarContainer}>
          {typeof userAvatar === "string" && userAvatar.length > 0 ? (
            <img
              src={userAvatar}
              alt={userName}
              className={styles.avatar}
            />
          ) : (
            <DEFAULT_AVATAR size={40} className={styles.avatar} />
          )}
        </div>
        <div className={styles.chevron}>
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M6 9L1 4h10z" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className={styles.dropdown}>
          <div className={styles.menuItem} onClick={handleProfileClick}>
            <div className={styles.icon}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 11C14.2091 11 16 9.20914 16 7C16 4.79086 14.2091 3 12 3C9.79086 3 8 4.79086 8 7C8 9.20914 9.79086 11 12 11Z"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#BFBFBF" }}
            >
              My Profile
            </Typography>
          </div>

          <div className={styles.menuItem} onClick={handleWatchHistoryClick}>
            <div className={styles.icon}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 8V12L15 15"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M3.05 11C3.27151 8.6088 4.37034 6.38071 6.12819 4.73588C7.88604 3.09106 10.1809 2.14366 12.5808 2.08249C14.9807 2.02133 17.3201 2.85067 19.1576 4.40525C20.9951 5.95983 22.2032 8.13013 22.5428 10.5052C22.8824 12.8802 22.3294 15.2953 20.9846 17.2869C19.6397 19.2785 17.5962 20.706 15.262 21.2911C12.9279 21.8762 10.4638 21.5787 8.33253 20.4539C6.20123 19.329 4.54788 17.4523 3.7 15.19"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M3 6V11H8"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#BFBFBF" }}
            >
              Watch History
            </Typography>
          </div>

          <div className={styles.menuItem} onClick={handleRateUsClick}>
            <div className={styles.icon}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#BFBFBF" }}
            >
              Rate Us
            </Typography>
          </div>

          <div className={styles.menuItem} onClick={handlePrivacyPolicyClick}>
            <div className={styles.icon}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M9 11.5L11 13.5L15 9.5"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#BFBFBF" }}
            >
              Privacy Policy
            </Typography>
          </div>

          <div className={styles.menuItem} onClick={handleLogoutClick}>
            <div className={styles.icon}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 17L21 12L16 7"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 12H9"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#BFBFBF" }}
            >
              Logout
            </Typography>
          </div>
        </div>
      )}

      <RateUsModal
        isOpen={isRateUsModalOpen}
        onClose={() => setIsRateUsModalOpen(false)}
      />
    </div>
  );
};

export default ProfileDropdown;

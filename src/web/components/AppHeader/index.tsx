import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Typography } from "@pw-tech/omni-ui";
import ProfileDropdown from "../ProfileDropdown";
import LogoutModal from "../LogoutModal";
import { clearAuthData } from "@/shared/utils/storage.utils";
import { authService } from "@/shared/services/api.service";
import { ASSETS } from "@/shared/constants/constants";
import piLensLogo from "@icons/Logo.svg";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { useAuthStore } from "@/web/stores/authStore";

interface AppHeaderProps {
  /** Show back button instead of logo */
  showBackButton?: boolean;
  /** Custom back button handler */
  onBackClick?: () => void;
  /** Custom login click handler (for opening modal instead of navigating) */
  onLoginClick?: () => void;
  /** Hide the right section (profile dropdown/login button) */
  hideRightSection?: boolean;
  /** Additional className */
  className?: string;
}

const AppHeader = (props: AppHeaderProps) => {
  const {
    showBackButton = false,
    onBackClick,
    onLoginClick,
    hideRightSection = false,
    className,
  } = props;

  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const loggedIn = useAuthStore((s) => s.loggedIn);
  const authHydrated = useAuthStore((s) => s.authHydrated);
  const hydrateFromStorage = useAuthStore((s) => s.hydrateFromStorage);
  const clearSession = useAuthStore((s) => s.clearSession);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  useEffect(() => {
    void hydrateFromStorage();
  }, [hydrateFromStorage]);

  const handleBackClick = () => {
    if (onBackClick) {
      onBackClick();
    } else {
      navigate(-1);
    }
  };

  const handleLoginClick = async () => {
    if (!authHydrated) {
      await hydrateFromStorage();
    }
    if (useAuthStore.getState().loggedIn) {
      console.log("[AppHeader] User already logged in - skipping login modal");
      await hydrateFromStorage();
      return;
    }

    if (onLoginClick) {
      onLoginClick();
    } else {
      navigate("/login");
    }
  };

  const handleProfileClick = () => {
    trackGaEvent(GAEventName.PI_LENS_ACCOUNT_BUTTON_CLICK, {});
    navigate("/user-profile");
  };

  const handleWatchHistoryClick = () => {
    trackGaEvent(GAEventName.PI_LENS_HOME_VIEW_HISTORY_CLICK, {});
    navigate("/watch-history");
  };

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const handleLogoutConfirm = async () => {
    try {
      trackGaEvent(GAEventName.PI_LENS_LOGOUT, {});
      await authService.logout();
      await clearAuthData();
      clearSession();
      setIsLogoutModalOpen(false);
      window.location.replace("/");
      window.location.reload();
    } catch (error) {
      console.error("Logout error:", error);
      setIsLogoutModalOpen(false);
    }
  };

  const getUserAvatar = () => {
    if (user?.imageId) {
      return user.imageId.baseUrl + user.imageId.key;
    }
    return ASSETS.DEFAULT_AVATAR;
  };

  const getUserName = () => {
    if (user?.firstName?.trim()) {
      return user.firstName;
    }
    if (user?.name?.trim()) {
      return user.name;
    }
    if (user?.username) {
      const isPhoneNumber = /^\+?\d{10,}$/.test(
        user.username.replace(/[\s-]/g, ""),
      );
      if (!isPhoneNumber) {
        return user.username;
      }
    }
    return "User";
  };

  const renderLogo = () => {
    return (
      <div
        className="flex items-center gap-2 cursor-pointer"
        onClick={() => {
          trackGaEvent(GAEventName.PI_LENS_HOME_BUTTON_CLICK, {
            tab_name: "home",
          });
          navigate("/");
        }}
      >
        <div className="h-12 w-12 relative rounded-xl overflow-hidden">
          <img
            src={piLensLogo}
            alt="Pi Lens"
            className="w-full h-full object-contain block"
          />
        </div>
        <div className="flex flex-col font-['Reddit_Sans',sans-serif] font-bold text-xl leading-6 text-white whitespace-nowrap">
          <p className="m-0 p-0">Pi Lens</p>
        </div>
      </div>
    );
  };

  const renderBackButton = () => {
    return (
      <button
        type="button"
        onClick={handleBackClick}
        className="flex items-center gap-2 bg-transparent border-none cursor-pointer p-0 hover:opacity-80"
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
    );
  };

  const renderRightSection = () => {
    if (!authHydrated) {
      return (
        <div
          className="h-10 w-28 rounded-lg bg-[#1e1e24] animate-pulse"
          aria-hidden
        />
      );
    }

    return (
      <div className="flex items-center gap-4">
        {loggedIn ? (
          <ProfileDropdown
            userName={getUserName()}
            userAvatar={getUserAvatar()}
            onLogoutClick={handleLogoutClick}
            onProfileClick={handleProfileClick}
            onWatchHistoryClick={handleWatchHistoryClick}
          />
        ) : (
          <button
            onClick={handleLoginClick}
            className="px-3 py-2.5 rounded-lg bg-[#5a4bda] text-white font-['Reddit_Sans',sans-serif] font-semibold text-sm leading-5 border-none cursor-pointer transition-opacity duration-200 flex items-center justify-center hover:opacity-90"
          >
            Login / Signup
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <header
        className={`w-full bg-black border-b-[0.5px] border-[#757575] ${className || ""}`}
      >
        <div className="mx-auto flex items-center justify-between py-2 px-4 sm:px-6 lg:px-20 max-w-[1280px] w-full">
          <div className="flex items-center gap-2">
            {showBackButton ? renderBackButton() : renderLogo()}
          </div>
          {!hideRightSection && renderRightSection()}
        </div>
      </header>

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />
    </>
  );
};

export default AppHeader;

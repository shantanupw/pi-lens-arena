import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, ModalBody } from "@pw-tech/omni-ui";
import LoginModal from "../login";
import AppHeader from "@/web/components/AppHeader";
import { isLoggedIn } from "@/shared/utils/storage.utils";
import { useAuthStore } from "@/web/stores/authStore";
import { authService } from "@/shared/services/api.service";
import HeroSection from "./components/HeroSection";
import FeaturesSection from "./components/FeaturesSection";
import ComparisonSection from "./components/ComparisonSection";
import FAQSection from "./components/FAQSection";
import FooterSection from "./components/FooterSection";
import { waitForAuthSync } from "@/shared/lib/utils/auth-sync.lib";
import Styles from "./index.module.css";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { useExtensionDetection } from "@/shared/hooks/useExtensionDetection";
import { DEEP_LINK_CONSTANTS } from "@/shared/constants/links.constants";

const LandingPage = () => {
  const navigate = useNavigate();
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const { isExtensionInstalled, isChecking } = useExtensionDetection();
  const storeLoggedIn = useAuthStore((s) => s.loggedIn);
  const authHydrated = useAuthStore((s) => s.authHydrated);

  useEffect(() => {
    trackGaEvent(GAEventName.PI_LENS_HOME_PAGE_VIEW, {});
  }, []);

  // Post-install deep link resumption:
  // If the user came from /redirect, installed the extension, and the page
  // reloaded (via reloadPublicHostTabs) but navigated away from /redirect,
  // check localStorage for a stored deep link URL and replay the flow.
  useEffect(() => {
    if (isChecking || !isExtensionInstalled) return;

    try {
      const raw = localStorage.getItem(
        DEEP_LINK_CONSTANTS.PENDING_DEEP_LINK_URL_KEY,
      );
      if (!raw) return;

      const parsed = JSON.parse(raw) as { url: string; timestamp: number };
      const isExpired =
        Date.now() - parsed.timestamp > DEEP_LINK_CONSTANTS.MAX_AGE_MS;

      // Always clear — whether expired or consumed
      localStorage.removeItem(DEEP_LINK_CONSTANTS.PENDING_DEEP_LINK_URL_KEY);

      if (!isExpired && parsed.url) {
        // Redirect to /redirect page which will replay the deep link flow
        navigate(parsed.url, { replace: true });
      }
    } catch {
      // Malformed JSON or storage error — clean up silently
      localStorage.removeItem(DEEP_LINK_CONSTANTS.PENDING_DEEP_LINK_URL_KEY);
    }
  }, [isChecking, isExtensionInstalled, navigate]);

  const checkAuthStatus = useCallback(async () => {
    try {
      await waitForAuthSync();
      const authenticated = await isLoggedIn();

      if (authenticated) {
        // Check if user has completed onboarding
        try {
          const onboardingStatus = await authService.checkOnboardingStatus();

          // If user is logged in but hasn't completed onboarding, redirect
          if (!onboardingStatus.hasOnboardingData) {
            navigate("/onboarding");
            return;
          }
        } catch (error: any) {
          console.error("Error checking onboarding status:", error);

          // Handle 401 (Unauthorized) - session expired or invalid token
          if (error?.response?.status === 401 || error?.status === 401) {
            // Dispatch session expired event for other parts of the app
            window.dispatchEvent(new CustomEvent("auth:session-expired"));

            // Redirect to login
            navigate("/auth/login");
            return;
          }
        }
      }
    } catch (error) {
      console.error("Error checking auth status:", error);
    }
  }, [navigate]);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  // Extension login updates auth via AuthExtensionBridge → store; close modal + re-check onboarding.
  useEffect(() => {
    if (!authHydrated || !storeLoggedIn) return;
    setIsLoginModalOpen(false);
    void checkAuthStatus();
  }, [authHydrated, storeLoggedIn, checkAuthStatus]);

  const handleOpenLoginModal = async () => {
    if (!useAuthStore.getState().authHydrated) {
      await useAuthStore.getState().hydrateFromStorage();
    }
    if (useAuthStore.getState().loggedIn) {
      await checkAuthStatus();
      return;
    }
    setIsLoginModalOpen(true);
  };

  const handleCloseLoginModal = () => {
    setIsLoginModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#000000] flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-50 w-full">
        <AppHeader onLoginClick={handleOpenLoginModal} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-x-hidden">
        {/* Hero Section */}
        <div className="flex items-center justify-center px-4 sm:px-4 md:px-8 lg:px-20 py-4 sm:py-8">
          <HeroSection onLoginClick={handleOpenLoginModal} />
        </div>

        {/* Features Section */}
        <div className="flex items-center justify-center px-4 sm:px-4 md:px-8 lg:px-20 py-4 sm:py-8">
          <FeaturesSection />
        </div>

        {/* Comparison Section */}
        <div className="flex items-center justify-center px-4 sm:px-4 md:px-8 lg:px-20 py-4 sm:py-8">
          <ComparisonSection />
        </div>

        {/* FAQ Section */}
        <div className="flex items-center justify-center px-4 sm:px-4 md:px-8 lg:px-20 py-4 sm:py-8">
          <FAQSection />
        </div>
      </div>

      {/* Footer Section */}
      <FooterSection />

      {/* Login Modal */}
      {isLoginModalOpen && (
        <Modal
          isOpen={isLoginModalOpen}
          onClose={handleCloseLoginModal}
          closeOnOutsideClick={true}
          showCloseIcon={true}
          size="large"
          className={Styles.login_modal}
        >
          <ModalBody className={Styles.login_modal_body}>
            <div className="w-full">
              <LoginModal
                config={{
                  mode: "modal",
                  showCarousel: true,
                  onClose: handleCloseLoginModal,
                }}
              />
            </div>
          </ModalBody>
        </Modal>
      )}
    </div>
  );
};

export default LandingPage;

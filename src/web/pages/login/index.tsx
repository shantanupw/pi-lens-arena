import { LoginProvider, useLoginContext } from "./context/LoginContext";
import {
  Carousel,
  PhoneInputScreen,
  OTPScreen,
  HelpModal,
  TermsModal,
} from "./components";
import { LoginConfig } from "./types/login-config.types";
import { Toast } from "@/shared/components/Toast";

interface LoginModalProps {
  config?: LoginConfig;
}

const LoginModalContent = () => {
  const { showOtpScreen, config, toastMessage, setToastMessage } =
    useLoginContext();

  // Determine if carousel should be shown
  const showCarousel = config.showCarousel !== false;
  const isModalMode = config.mode === "modal";
  const isPageMode = config.mode === "page";

  // Build container classes dynamically
  const containerClasses = [
    "flex",
    "w-full",
    "h-full",
    "overflow-hidden",
    "bg-[#1a1a1a]",
    isModalMode && "max-h-[600px]",
    isModalMode && "flex-col md:flex-row",
    isPageMode && "min-h-screen",
    isPageMode && "flex-row",
    config.className,
  ]
    .filter(Boolean)
    .join(" ");

  // Build form container classes dynamically
  const formContainerClasses = [
    "bg-[#1a1a1a]",
    "p-6 sm:p-8",
    "flex",
    "flex-col",
    "justify-center",
    showCarousel && isModalMode && "w-full md:w-55/100 md:p-12",
    showCarousel && isPageMode && "w-full md:w-55/100 md:p-12",
    !showCarousel && "w-full max-w-md mx-auto",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClasses}>
      {/* Conditionally render Carousel based on config - hidden on mobile/tablet */}
      {showCarousel && <Carousel />}

      <div className={formContainerClasses}>
        {!showOtpScreen ? <PhoneInputScreen /> : <OTPScreen />}
      </div>

      <HelpModal />
      <TermsModal />

      {/* Toast notification for errors */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="error"
          onClose={() => setToastMessage("")}
        />
      )}
    </div>
  );
};

/**
 * Login Component
 *
 * Flexible login component that works in multiple contexts:
 * - Web Modal: Displayed as overlay with carousel
 * - Extension Page: Full page without carousel
 * - Custom configurations via props
 *
 * @example
 * // Web modal usage
 * <LoginModal config={{ mode: 'modal', showCarousel: true }} />
 *
 * @example
 * // Extension page usage
 * <LoginModal config={{ mode: 'page', showCarousel: false }} />
 *
 * @example
 * // Auto-detect platform
 * <LoginModal config={{ autoDetectPlatform: true }} />
 */
const LoginModal = ({ config }: LoginModalProps) => {
  return (
    <LoginProvider config={config}>
      <LoginModalContent />
    </LoginProvider>
  );
};

export default LoginModal;

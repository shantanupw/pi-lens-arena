import { useEffect, useRef, useCallback, memo } from "react";
import { useLoginContext } from "../context/LoginContext";
import PiLensIcon from "../../../components/assets/icons/pi-lens-icon.svg";
import HelpIcon from "@icons/Help.svg";
const Logo = memo(() => (
  <img src={PiLensIcon} alt="Pi Lens" className="w-12 h-12" />
));

const EditIcon = memo(() => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
));

const ErrorIcon = memo(() => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L2 22h20L12 2zm0 3.99L18.53 20H5.47L12 5.99zM11 16v2h2v-2h-2zm0-6v4h2v-4h-2z" />
  </svg>
));

const WhatsAppIcon = memo(() => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
));

const LoadingSpinner = memo(() => (
  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
));

export const OTPScreen = () => {
  const {
    phoneNumber,
    countryCode,
    otp,
    otpError,
    isVerifying,
    isLoadingOtp,
    resendTimer,
    showWhatsAppButton,
    failedOtpAttempts,
    otpInputRefs,
    handleOtpChange,
    handleOtpKeyDown,
    handleOtpPaste,
    handleVerifyOtp: contextHandleVerifyOtp,
    handleResendOtp: contextHandleResendOtp,
    handleWhatsAppOtp: contextHandleWhatsAppOtp,
    handleEditPhone,
    setShowHelpModal,
    setOtp,
  } = useLoginContext();

  // Wrapper functions to prevent multiple API calls on rapid clicks
  // Keep a copy of the last-entered OTP so we can restore it when verification fails.
  const prevOtpRef = useRef<string[]>(otp.slice());

  const handleVerifyOtp = useCallback(() => {
    if (isVerifying) return;
    // Preserve current OTP digits so we can restore them if verification fails
    prevOtpRef.current = otp.slice();
    contextHandleVerifyOtp();
  }, [isVerifying, otp, contextHandleVerifyOtp]);

  const handleResendOtp = useCallback(() => {
    if (isLoadingOtp || resendTimer > 0) return;
    contextHandleResendOtp();
  }, [isLoadingOtp, resendTimer, contextHandleResendOtp]);

  const handleWhatsAppOtp = useCallback(() => {
    if (isLoadingOtp) return;
    contextHandleWhatsAppOtp();
  }, [isLoadingOtp, contextHandleWhatsAppOtp]);

  const openHelp = useCallback(
    () => setShowHelpModal(true),
    [setShowHelpModal],
  );

  // If verification fails and the context cleared the inputs, restore the previous digits
  // so user doesn't have to re-type the whole OTP. Trigger only when otpError is set
  // and the current otp appears cleared/empty.
  useEffect(() => {
    if (!otpError) return;
    const allEmpty = otp.every(
      (d) => d === "" || d === null || d === undefined,
    );
    const hasPrev =
      Array.isArray(prevOtpRef.current) && prevOtpRef.current.some((d) => !!d);
    if (allEmpty && hasPrev) {
      // Wait briefly to allow the context to clear inputs, then restore previous digits.
      // Use a timeout so this runs after LoginContext's setOtp(["",...]) call.
      const restoreTimer = window.setTimeout(() => {
        // Only restore if inputs are still empty
        const stillEmpty = otp.every(
          (d) => d === "" || d === null || d === undefined,
        );
        if (!stillEmpty) return;
        // Compute new OTP array from prevOtpRef containing only the non-empty digits
        const newOtp = prevOtpRef.current.slice();
        // Perform one atomic state update instead of repeated calls
        setOtp(newOtp);
        // After state update, focus the first empty input
        const firstEmpty = otpInputRefs.current.findIndex(
          (el) => !el || !el.value,
        );
        if (firstEmpty >= 0 && otpInputRefs.current[firstEmpty]) {
          otpInputRefs.current[firstEmpty].focus();
        }
      }, 120);
      return () => clearTimeout(restoreTimer);
    }
    return undefined;
  }, [otpError, otp, otpInputRefs, setOtp]);

  useEffect(() => {
    // Autofocus first OTP input on mount
    if (otpInputRefs.current[0]) {
      otpInputRefs.current[0].focus();
    }
  }, []);

  return (
    <>
      {/* Help Button - shown after 3 failed attempts */}
      {failedOtpAttempts >= 3 && (
        <button
          className="absolute top-3 right-14 bg-transparent border-none text-white text-lg cursor-pointer p-0 w-6 h-6 flex items-center justify-center hover:opacity-70 rounded-full border border-white"
          aria-label="Help"
          onClick={openHelp}
        >
          <img
            src={HelpIcon}
            alt="Help"
            width={24}
            aria-label="Help"
            onClick={openHelp}
          />
        </button>
      )}

      {/* Logo */}
      <div className="mb-8">
        <Logo />
      </div>

      {/* OTP Title */}
      <h2 className="text-white text-xl font-semibold m-0 mb-3">Enter OTP</h2>

      {/* Phone Number Display */}
      <div className="flex items-center gap-2 mb-6">
        <p className="text-neutral-400 text-sm m-0">
          We have sent OTP to{" "}
          <span className="text-[#B2A9FF]">
            {countryCode} {phoneNumber}
          </span>
        </p>
        <button
          onClick={handleEditPhone}
          className="bg-transparent border-none text-[#B2A9FF] cursor-pointer p-0 hover:opacity-70"
          aria-label="Edit phone number"
        >
          <EditIcon />
        </button>
      </div>

      {/* OTP Input */}
      <div className="mb-4">
        <div className="flex gap-1 xs:gap-2 sm:gap-3 mb-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (otpInputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleOtpChange(index, e.target.value)}
              onKeyDown={(e) => handleOtpKeyDown(index, e)}
              onPaste={(e) => {
                const paste = e.clipboardData.getData("text");
                if (paste.replace(/\D/g, "").length > 1) {
                  e.preventDefault();
                  handleOtpPaste(paste);
                }
              }}
              className={`w-8 h-8 xs:w-10 xs:h-10 sm:w-14 sm:h-14 text-center text-white text-sm xs:text-base sm:text-xl bg-transparent border-2 rounded-lg outline-none transition-colors duration-200 ${
                otpError
                  ? "border-red-500"
                  : "border-neutral-700 focus:border-neutral-500"
              }`}
            />
          ))}
        </div>

        {/* Error Message */}
        {otpError && (
          <div className="flex items-center gap-2 text-red-500 text-sm mt-2">
            <ErrorIcon />
            <span>{otpError}</span>
          </div>
        )}
      </div>

      {/* Resend OTP */}
      <div className="mb-6 text-sm">
        {resendTimer > 0 ? (
          <p className="text-neutral-400 m-0">
            Resend OTP{" "}
            <span className="text-white">
              00:{resendTimer.toString().padStart(2, "0")}
            </span>
          </p>
        ) : (
          <p className="text-neutral-400 m-0">
            Didn't receive OTP?{" "}
            <button
              onClick={handleResendOtp}
              disabled={isLoadingOtp}
              className="text-[#B2A9FF] bg-transparent border-none cursor-pointer hover:underline p-0 font-normal disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Resend OTP via SMS
            </button>
          </p>
        )}
      </div>

      {/* Verify Button */}
      <button
        onClick={handleVerifyOtp}
        disabled={isVerifying || otp.some((digit) => !digit)}
        className="w-full bg-neutral-600 text-white font-medium py-3 px-4 rounded-lg border-none cursor-pointer text-[15px] transition-colors duration-200 mb-4 hover:bg-neutral-700 active:bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isVerifying ? (
          <>
            <LoadingSpinner />
            Verifying...
          </>
        ) : (
          "Verify and Proceed"
        )}
      </button>

      {/* Divider and WhatsApp Button */}
      <div
        className={`transition-opacity duration-300 ${showWhatsAppButton ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"}`}
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 h-px bg-neutral-700"></div>
          <span className="text-neutral-500 text-sm">OR</span>
          <div className="flex-1 h-px bg-neutral-700"></div>
        </div>

        {/* WhatsApp Button */}
        <button
          onClick={handleWhatsAppOtp}
          disabled={isLoadingOtp}
          className="w-full bg-green-700 text-white font-medium py-3 px-4 rounded-lg border-none cursor-pointer text-[15px] transition-colors duration-200 hover:bg-green-800 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <WhatsAppIcon />
          Get OTP on WhatsApp
        </button>
      </div>
    </>
  );
};

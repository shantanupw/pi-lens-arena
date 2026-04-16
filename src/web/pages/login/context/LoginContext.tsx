import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { authService } from "@/shared/services/api.service";
import { SMS_TYPE } from "@/shared/constants/api.constants";
import { LoginConfig, LoginSuccessData } from "../types/login-config.types";
import {
  isExtensionContext,
  getNavigationHandler,
} from "@/shared/utils/platform.utils";
import { Country } from "../types/country.types";
import { fetchCountries, getDefaultCountries } from "../utils/countryUtils";
import {
  getIntendedPath,
  clearIntendedPath,
} from "@/shared/utils/storage.utils";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { useAuthStore } from "@/web/stores/authStore";

interface HelpFormData {
  name: string;
  email: string;
  contact: string;
  country: string;
}

interface LoginContextType {
  // Configuration
  config: LoginConfig;

  // Phone state
  phoneNumber: string;
  setPhoneNumber: (value: string) => void;
  countryCode: string;
  setCountryCode: (value: string) => void;

  // Country data
  countries: Country[];
  isLoadingCountries: boolean;

  // Toast state
  toastMessage: string;
  setToastMessage: (value: string) => void;

  // OTP state
  showOtpScreen: boolean;
  setShowOtpScreen: (value: boolean) => void;
  otp: string[];
  setOtp: (value: string[]) => void;
  otpError: string;
  setOtpError: (value: string) => void;
  isVerifying: boolean;
  setIsVerifying: (value: boolean) => void;
  isLoadingOtp: boolean;
  otpInputRefs: React.MutableRefObject<(HTMLInputElement | null)[]>;

  // Timer state
  resendTimer: number;
  setResendTimer: (value: number) => void;
  hasResendTimerCompleted: boolean;
  setHasResendTimerCompleted: (value: boolean) => void;
  showWhatsAppButton: boolean;
  setShowWhatsAppButton: (value: boolean) => void;

  // Modal state
  showTermsModal: boolean;
  setShowTermsModal: (value: boolean) => void;
  showHelpModal: boolean;
  setShowHelpModal: (value: boolean) => void;

  // Terms data
  termsData: { title: string; content: string } | null;
  isLoadingTerms: boolean;

  // Help form state
  selectedIssue: string;
  setSelectedIssue: (value: string) => void;
  helpFormData: HelpFormData;
  setHelpFormData: (value: HelpFormData) => void;

  // Failed attempts
  failedOtpAttempts: number;
  setFailedOtpAttempts: (value: number | ((prev: number) => number)) => void;

  // Actions
  handleGetOTP: () => void;
  handleOtpChange: (index: number, value: string) => void;
  handleOtpKeyDown: (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => void;
  handleOtpPaste: (paste: string) => void;
  handleVerifyOtp: () => Promise<void>;
  handleResendOtp: () => void;
  handleWhatsAppOtp: () => void;
  handleEditPhone: () => void;

  // Analytics state
  isNewUser: boolean;
  lastOtpRequestInfo: {
    source: "auto" | "whatsapp";
    type: "send" | "resend";
  };
}

const LoginContext = createContext<LoginContextType | undefined>(undefined);

export const useLoginContext = () => {
  const context = useContext(LoginContext);
  if (!context) {
    throw new Error("useLoginContext must be used within a LoginProvider");
  }
  return context;
};

interface LoginProviderProps {
  children: ReactNode;
  config?: LoginConfig;
}

export const LoginProvider = ({ children, config }: LoginProviderProps) => {
  // If no config provided, auto-detect platform
  // Otherwise apply platform auto-detection if enabled in config
  const effectiveConfig: LoginConfig =
    !config || config.autoDetectPlatform
      ? {
          ...(config || {}),
          mode: isExtensionContext() ? "page" : "modal",
          showCarousel: !isExtensionContext(),
        }
      : config;
  // Phone state
  const [phoneNumber, setPhoneNumber] = useState("");
  const [countryCode, setCountryCode] = useState("+91");

  // Country data
  const [countries, setCountries] = useState<Country[]>(getDefaultCountries());
  const [isLoadingCountries, setIsLoadingCountries] = useState(false);

  // OTP state
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Timer state
  const [resendTimer, setResendTimer] = useState(30);
  const [hasResendTimerCompleted, setHasResendTimerCompleted] = useState(false);
  const [showWhatsAppButton, setShowWhatsAppButton] = useState(false);

  // Modal state
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Terms data
  const [termsData, setTermsData] = useState<{
    title: string;
    content: string;
  } | null>(null);
  const [isLoadingTerms, setIsLoadingTerms] = useState(false);

  // Help form state
  const [selectedIssue, setSelectedIssue] = useState("");
  const [helpFormData, setHelpFormData] = useState<HelpFormData>({
    name: "",
    email: "",
    contact: "",
    country: "",
  });

  // Failed attempts
  const [failedOtpAttempts, setFailedOtpAttempts] = useState(0);

  // Loading state
  const [isLoadingOtp, setIsLoadingOtp] = useState(false);

  // Toast state
  const [toastMessage, setToastMessage] = useState("");

  // Track if user is new (needs registration)
  const [isNewUser, setIsNewUser] = useState(false);
  const [newUserId, setNewUserId] = useState<string>("");

  // Track last OTP request info for analytics
  const [lastOtpRequestInfo, setLastOtpRequestInfo] = useState<{
    source: "auto" | "whatsapp";
    type: "send" | "resend";
  }>({ source: "auto", type: "send" });

  // Fetch countries on mount
  useEffect(() => {
    const loadCountries = async () => {
      setIsLoadingCountries(true);
      try {
        const countryData = await fetchCountries();
        setCountries(countryData);
      } catch (error) {
        console.error("Failed to fetch countries:", error);
        // Default countries already set in state
      } finally {
        setIsLoadingCountries(false);
      }
    };

    loadCountries();
  }, []);

  // Fetch terms and conditions on mount
  useEffect(() => {
    const fetchTerms = async () => {
      setIsLoadingTerms(true);
      try {
        const response = await authService.getTermsAndConditions();
        if (response) {
          setTermsData({
            title: response.title,
            content: response.description,
          });
        }
      } catch (error) {
        console.error("Failed to preload terms and conditions:", error);
      } finally {
        setIsLoadingTerms(false);
      }
    };

    fetchTerms();
  }, []);

  // Actions
  const handleGetOTP = async () => {
    if (phoneNumber.length < 10) {
      return;
    }

    // Track request start
    trackGaEvent(GAEventName.PI_LENS_OTP_REQUESTED, {
      auth_type: isNewUser ? "signup" : "login",
      otp_source: "auto",
      request_type: "send",
    });

    setIsLoadingOtp(true);
    try {
      console.log("Requesting OTP for:", countryCode + phoneNumber);

      let response = await authService.getOTP(
        phoneNumber,
        countryCode,
        SMS_TYPE.SMS,
        undefined, // captchaToken
        false, // isV2Enabled (using v3 endpoint)
      );

      // If getOTP fails and user doesn't exist, register them first
      if (!response.success && response.newUser) {
        console.log("User does not exist. Registering new user...");
        setIsNewUser(true);

        try {
          // Register the new user
          const registeredUser = await authService.registerUser({
            phoneNumber: phoneNumber,
            countryCode: countryCode,
            subOrgId: "SUB-PWPL025",
            smsType: SMS_TYPE.SMS,
          });

          console.log("User registered successfully:", registeredUser);

          // Store the new user ID for verification
          setNewUserId(registeredUser._id);
          console.log("Stored new user ID:", registeredUser._id);

          // Registration with smsType=0 automatically sends OTP
          // No need to call get-otp again, just show OTP screen
          console.log(
            "Registration successful - OTP already sent during registration",
          );

          // Mark response as successful so OTP screen shows
          response = {
            success: true,
            message: "OTP sent successfully",
            newUser: false,
          };
        } catch (registerError: any) {
          console.error("Error registering user:", registerError);
          setIsLoadingOtp(false);
          setToastMessage(
            registerError.message ||
              "Failed to register user. Please try again.",
          );

          trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
            auth_type: "signup",
            otp_source: "auto",
            request_type: "send",
            status: "failed",
            failure_reason: registerError.message,
          });
          return;
        }
      }
      // Note: For existing users, we don't set isNewUser flag
      // User type (new/pw-existing/existing) will be determined after OTP verification

      // Show OTP screen if request was successful (both new and existing users)
      console.log(
        "Final check - response.success:",
        response.success,
        "response:",
        JSON.stringify(response),
      );
      if (response.success) {
        console.log("? OTP sent successfully - showing OTP screen");
        setShowOtpScreen(true);
        setResendTimer(30);
        setHasResendTimerCompleted(false);

        // Determine auth type based on whether we registered a new user
        const authType = isNewUser ? "signup" : "login";

        // Update last request info
        setLastOtpRequestInfo({ source: "auto", type: "send" });

        trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
          auth_type: authType,
          otp_source: "auto",
          request_type: "send",
          status: "success",
        });
      } else {
        console.error("? Failed to send OTP:", response.message);
        // Don't show alert, just log the error

        trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
          auth_type: isNewUser ? "signup" : "login",
          otp_source: "auto",
          request_type: "send",
          status: "failed",
          failure_reason: response.message,
        });
      }
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      setToastMessage(error.message || "Failed to send OTP. Please try again.");

      trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
        auth_type: isNewUser ? "signup" : "login",
        otp_source: "auto",
        request_type: "send",
        status: "failed",
        failure_reason: error.message,
      });
    } finally {
      setIsLoadingOtp(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setOtpError("");

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "Enter" && otp.every((digit) => digit)) {
      handleVerifyOtp();
    }
  };

  const handleOtpPaste = (paste: string) => {
    const digits = paste.replace(/\D/g, "").slice(0, 6).split("");
    const newOtp = Array(6).fill("");
    digits.forEach((digit, i) => {
      newOtp[i] = digit;
    });
    setOtp(newOtp);
    setOtpError("");
    // Focus the last filled input
    if (otpInputRefs.current[digits?.length - 1]) {
      otpInputRefs.current[digits?.length - 1]?.focus();
    }
  };

  // to automatically verify OTP when all digits are entered
  useEffect(() => {
    if (otp.every((digit) => digit)) {
      handleVerifyOtp();
    }
  }, [otp]);

  const handleVerifyOtp = async () => {
    const otpValue = otp.join("");
    if (otpValue.length !== 6) {
      setOtpError("Please enter complete OTP");
      return;
    }

    setIsVerifying(true);
    try {
      console.log(
        "Verifying OTP - isNewUser:",
        isNewUser,
        "newUserId:",
        newUserId,
      );

      let response;

      if (isNewUser && newUserId) {
        // New user - use /v1/users/{userId}/verify-otp endpoint
        response = await authService.verifyOTPNewUser(newUserId, otpValue);
      } else {
        // Existing user - use /v3/oauth/token endpoint
        response = await authService.verifyOTP(phoneNumber, otpValue, {
          device: "web",
          pageType: "login",
        });
      }

      if (response.access_token) {
        setFailedOtpAttempts(0);
        await useAuthStore.getState().hydrateFromStorage();

        // Check onboarding status via API (pass user from token response)

        trackGaEvent(GAEventName.PI_LENS_OTP_SUBMITTED, {
          auth_type: isNewUser ? "signup" : "login",
          otp_source: lastOtpRequestInfo.source,
          request_type: lastOtpRequestInfo.type,
          status: "success",
        });

        const onboardingStatus = await authService.checkOnboardingStatus(
          response.user,
        );

        const loginSuccessData: LoginSuccessData = {
          user: response.user,
          accessToken: response.access_token,
          hasOnboardingData: onboardingStatus.hasOnboardingData,
        };

        // Use custom success callback if provided
        if (effectiveConfig.onSuccess) {
          console.log("?? Using custom onSuccess callback");
          await effectiveConfig.onSuccess(loginSuccessData);
          await useAuthStore.getState().hydrateFromStorage();
          return;
        }

        // Default navigation behavior
        const navigation = getNavigationHandler();
        console.log("🧭 Navigation handler ready");

        // Check for intended path (e.g., user clicked resources before login)
        const intendedPath = await getIntendedPath();
        console.log("🎯 Intended path check:", {
          intendedPath,
          hasName: onboardingStatus.hasName,
          hasOnboardingData: onboardingStatus.hasOnboardingData,
        });

        if (effectiveConfig.redirectPath) {
          // Custom redirect path provided (takes priority)
          console.log("🔀 Custom redirect path:", effectiveConfig.redirectPath);
          console.log("🚀 Navigating to:", effectiveConfig.redirectPath);
          navigation.navigate(effectiveConfig.redirectPath);
        } else if (onboardingStatus.hasName) {
          // User has firstName → show welcome screen
          // Store state in sessionStorage for welcome screen to read
          console.log("👋 User has firstName → Redirecting to welcome screen");
          const welcomeState = {
            hasOnboardingData: onboardingStatus.hasOnboardingData,
            intendedPath: intendedPath || null,
          };
          sessionStorage.setItem(
            "welcomeScreenState",
            JSON.stringify(welcomeState),
          );
          if (intendedPath) {
            await clearIntendedPath();
          }
          console.log("🚀 Navigating to: /welcome");
          navigation.navigate("/welcome");
        } else {
          // User does not have firstName → show onboarding from step 1
          console.log(
            "🆕 User has no firstName → Redirecting to onboarding (step 1)",
          );
          console.log("🚀 Navigating to: /onboarding");
          navigation.navigate("/onboarding");
        }
      } else {
        console.error("? No access_token in response!");
        console.error("Response structure:", JSON.stringify(response, null, 2));
        throw new Error("Invalid response from OTP verification");
      }
    } catch (error: any) {
      console.error("Error verifying OTP:", error);
      setFailedOtpAttempts((prev) => prev + 1);
      // Map backend error message to user-friendly message (same as auth-web-sdk)
      const errorMessage = error.message?.includes(
        "Username or OTP is incorrect",
      )
        ? "Incorrect OTP!"
        : error.message || "Incorrect OTP!";
      setOtpError(errorMessage);
      // Don't clear the user's input on incorrect OTP — preserve entered digits so the user can correct.
      // Focus the last filled input (or first input if none filled) so the user can continue typing/correcting.
      const lastFilledIndex = (() => {
        for (let i = otp.length - 1; i >= 0; i--) {
          if (otp[i]) return i;
        }
        return 0;
      })();
      otpInputRefs.current[lastFilledIndex]?.focus();
      // On wrong OTP, stop timer and show resend + WhatsApp buttons immediately
      setResendTimer(0);
      setHasResendTimerCompleted(true);
      setShowWhatsAppButton(true);

      trackGaEvent(GAEventName.PI_LENS_OTP_SUBMITTED, {
        auth_type: isNewUser ? "signup" : "login",
        otp_source: lastOtpRequestInfo.source,
        request_type: lastOtpRequestInfo.type,
        status: "failed",
        failure_reason: errorMessage,
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    // Track request start
    trackGaEvent(GAEventName.PI_LENS_OTP_REQUESTED, {
      auth_type: isNewUser ? "signup" : "login",
      otp_source: "auto",
      request_type: "resend",
    });

    try {
      let response = await authService.resendOTP(
        phoneNumber,
        countryCode,
        SMS_TYPE.SMS,
      );

      // If resend fails and user doesn't exist, register them first
      if (!response.success && response.newUser) {
        setIsNewUser(true);

        try {
          // Register the new user
          const registeredUser = await authService.registerUser({
            phoneNumber: phoneNumber,
            countryCode: countryCode,
            subOrgId: "SUB-PWPL025",
            smsType: SMS_TYPE.SMS,
          });

          // Store the new user ID for verification
          setNewUserId(registeredUser._id);
          console.log("Stored new user ID:", registeredUser._id);

          // Registration with smsType=0 automatically sends OTP
          console.log(
            "Registration successful - OTP already sent during registration",
          );

          // Mark response as successful so UI updates
          response = {
            success: true,
            message: "OTP sent successfully",
            newUser: false,
          };
        } catch (registerError: any) {
          console.error("Error registering user:", registerError);
          setToastMessage(
            registerError.message ||
              "Failed to register user. Please try again.",
          );

          trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
            auth_type: "signup",
            otp_source: "auto",
            request_type: "resend",
            status: "failed",
            failure_reason: registerError.message,
          });
          return;
        }
      }

      if (response.success) {
        console.log("OTP resent successfully");
        setOtp(["", "", "", "", "", ""]);
        setOtpError("");
        setResendTimer(30);
        setHasResendTimerCompleted(false);
        setFailedOtpAttempts(0);
        otpInputRefs.current[0]?.focus();

        // Update last request info
        setLastOtpRequestInfo({ source: "auto", type: "resend" });

        trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
          auth_type: isNewUser ? "signup" : "login",
          otp_source: "auto",
          request_type: "resend",
          status: "success",
        });
      } else {
        console.error("Failed to resend OTP:", response.message);
        // Don't show alert, just log the error

        trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
          auth_type: isNewUser ? "signup" : "login",
          otp_source: "auto",
          request_type: "resend",
          status: "failed",
          failure_reason: response.message,
        });
      }
    } catch (error: any) {
      console.error("Error resending OTP:", error);
      setToastMessage(
        error.message || "Failed to resend OTP. Please try again.",
      );

      trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
        auth_type: isNewUser ? "signup" : "login",
        otp_source: "auto",
        request_type: "resend",
        status: "failed",
        failure_reason: error.message,
      });
    }
  };

  const handleWhatsAppOtp = async () => {
    // Track request start
    trackGaEvent(GAEventName.PI_LENS_OTP_REQUESTED, {
      auth_type: isNewUser ? "signup" : "login",
      otp_source: "whatsapp",
      request_type: "send",
    });

    try {
      let response = await authService.getOTP(
        phoneNumber,
        countryCode,
        SMS_TYPE.WHATSAPP,
        undefined,
        false,
      );

      // If WhatsApp OTP fails and user doesn't exist, register them first
      if (!response.success && response.newUser) {
        setIsNewUser(true);

        try {
          // Register the new user
          const registeredUser = await authService.registerUser({
            phoneNumber: phoneNumber,
            countryCode: countryCode,
            subOrgId: "SUB-PWPL025",
            smsType: SMS_TYPE.WHATSAPP, // WhatsApp OTP
          });

          // Store the new user ID for verification
          setNewUserId(registeredUser._id);

          // Mark response as successful so UI updates
          response = {
            success: true,
            message: "OTP sent successfully",
            newUser: false,
          };
        } catch (registerError: any) {
          setToastMessage(
            registerError.message ||
              "Failed to register user. Please try again.",
          );

          trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
            auth_type: "signup",
            otp_source: "whatsapp",
            request_type: "send",
            status: "failed",
            failure_reason: registerError.message,
          });
          return;
        }
      }

      if (response.success) {
        setOtp(["", "", "", "", "", ""]);
        setOtpError("");
        setResendTimer(30);
        setHasResendTimerCompleted(false);
        setFailedOtpAttempts(0);
        otpInputRefs.current[0]?.focus();

        // Update last request info
        setLastOtpRequestInfo({ source: "whatsapp", type: "send" });

        trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
          auth_type: isNewUser ? "signup" : "login",
          otp_source: "whatsapp",
          request_type: "send",
          status: "success",
        });
      } else {
        console.error("Failed to send WhatsApp OTP:", response.message);
        // Don't show alert, just log the error

        trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
          auth_type: isNewUser ? "signup" : "login",
          otp_source: "whatsapp",
          request_type: "send",
          status: "failed",
          failure_reason: response.message,
        });
      }
    } catch (error: any) {
      setToastMessage(
        error.message || "Failed to send WhatsApp OTP. Please try again.",
      );

      trackGaEvent(GAEventName.PI_LENS_OTP_REQUEST_RESULTS, {
        auth_type: isNewUser ? "signup" : "login",
        otp_source: "whatsapp",
        request_type: "send",
        status: "failed",
        failure_reason: error.message,
      });
    }
  };

  const handleEditPhone = () => {
    setShowOtpScreen(false);
    setOtp(["", "", "", "", "", ""]);
    setOtpError("");
    setShowWhatsAppButton(false);
    setHasResendTimerCompleted(false);
    setFailedOtpAttempts(0);
  };

  // Resend timer effect
  useEffect(() => {
    if (showOtpScreen && resendTimer > 0) {
      const timer = setInterval(() => {
        setResendTimer((prev) => {
          if (prev === 1) {
            setHasResendTimerCompleted(true);
            setShowWhatsAppButton(true);
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
    return undefined;
  }, [showOtpScreen, resendTimer]);

  const value: LoginContextType = {
    config: effectiveConfig,
    phoneNumber,
    setPhoneNumber,
    countryCode,
    setCountryCode,
    countries,
    isLoadingCountries,
    toastMessage,
    setToastMessage,
    showOtpScreen,
    setShowOtpScreen,
    otp,
    setOtp,
    otpError,
    setOtpError,
    isVerifying,
    setIsVerifying,
    isLoadingOtp,
    otpInputRefs,
    resendTimer,
    setResendTimer,
    hasResendTimerCompleted,
    setHasResendTimerCompleted,
    showWhatsAppButton,
    setShowWhatsAppButton,
    showTermsModal,
    setShowTermsModal,
    showHelpModal,
    setShowHelpModal,
    termsData,
    isLoadingTerms,
    selectedIssue,
    setSelectedIssue,
    helpFormData,
    setHelpFormData,
    failedOtpAttempts,
    setFailedOtpAttempts,
    handleGetOTP,
    handleOtpChange,
    handleOtpKeyDown,
    handleOtpPaste,
    handleVerifyOtp,
    handleResendOtp,
    handleWhatsAppOtp,
    handleEditPhone,
    isNewUser,
    lastOtpRequestInfo,
  };

  return (
    <LoginContext.Provider value={value}>{children}</LoginContext.Provider>
  );
};

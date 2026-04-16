import { useLoginContext } from "../context/LoginContext";
import { useState, useEffect } from "react";
import { AUTH_CONFIG, API_BASE_URL } from "@/shared/constants/api.constants";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

const BackIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path
      d="M19 12H5M12 19l-7-7 7-7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const HelpCircleIcon = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 24 24"
    fill="none"
    stroke="white"
    strokeWidth="2"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <circle cx="12" cy="17" r="0.5" fill="white" />
  </svg>
);

const UserIcon = () => (
  <svg
    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const EmailIcon = () => (
  <svg
    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
);

const PhoneIcon = () => (
  <svg
    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
  </svg>
);

const GlobeIcon = () => (
  <svg
    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20" />
  </svg>
);

interface FormFieldProps {
  type: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  icon: React.ReactNode;
  disabled?: boolean;
  error?: string;
}

const FormField = ({
  type,
  placeholder,
  value,
  onChange,
  icon,
  disabled,
  error,
}: FormFieldProps) => (
  <div>
    <div className="relative">
      {icon}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`w-full bg-transparent border rounded-lg py-2.5 pl-10 pr-4 text-white text-sm placeholder:text-neutral-500 outline-none transition-colors ${disabled ? "border-neutral-800 text-neutral-400 cursor-not-allowed" : "border-neutral-700 focus:border-neutral-500"}`}
      />
    </div>
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);

export const HelpModal = () => {
  const {
    showHelpModal,
    setShowHelpModal,
    selectedIssue,
    setSelectedIssue,
    helpFormData,
    setHelpFormData,
    phoneNumber,
    countryCode,
    countries,
    isNewUser,
    lastOtpRequestInfo,
  } = useLoginContext();

  // Get country name from country code
  const getCountryNameFromCode = (code: string): string => {
    const country = countries.find((c) => c.d === code);
    return country?.n || "";
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [emailError, setEmailError] = useState("");

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailChange = (value: string) => {
    setHelpFormData({ ...helpFormData, email: value });
    // Clear error when user starts typing
    if (emailError) {
      setEmailError("");
    }
  };

  // Prefill phone number and country when modal opens, and clear previous errors
  useEffect(() => {
    if (showHelpModal) {
      // Clear any previous error/success states
      setSubmitError("");
      setSubmitSuccess(false);
      setEmailError("");

      const updates: Partial<typeof helpFormData> = {};

      if (phoneNumber && !helpFormData.contact) {
        updates.contact = phoneNumber;
      }

      if (countryCode && !helpFormData.country) {
        const countryName = getCountryNameFromCode(countryCode);
        if (countryName) {
          updates.country = countryName;
        }
      }

      if (Object.keys(updates).length > 0) {
        setHelpFormData({ ...helpFormData, ...updates });
      }
    }
  }, [showHelpModal, phoneNumber, countryCode, countries]);

  const getSubjectFromIssue = (issue: string): string => {
    switch (issue) {
      case "sms":
        return "OTP not Received or not Working";
      case "whatsapp":
        return "OTP not Received on WhatsApp";
      case "notworking":
        return "Received OTP is not Working";
      default:
        return "OTP Issue";
    }
  };

  const getMessageFromIssue = (issue: string): string => {
    switch (issue) {
      case "sms":
        return "OTP not received on SMS";
      case "whatsapp":
        return "OTP not received on WhatsApp";
      case "notworking":
        return "Received OTP is not working";
      default:
        return "OTP Issue";
    }
  };

  const handleSubmit = async () => {
    if (
      !selectedIssue ||
      !helpFormData.name ||
      !helpFormData.email ||
      !helpFormData.contact
    ) {
      setSubmitError("Please fill all required fields");
      return;
    }

    if (!validateEmail(helpFormData.email)) {
      setEmailError("Please enter a valid email address");
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");
    setSubmitSuccess(false);

    try {
      const formData = new FormData();
      formData.append("name", helpFormData.name);
      formData.append("phone", helpFormData.contact);
      formData.append("email", helpFormData.email);
      formData.append("subject", getSubjectFromIssue(selectedIssue));
      formData.append("message", getMessageFromIssue(selectedIssue));
      formData.append("organizationId", AUTH_CONFIG.organizationId);
      formData.append("enquiryType", 'PI_LENS');

      const response = await fetch(
        `${API_BASE_URL}v1/enquiry/public-enquiry-ticket`,
        {
          method: "POST",
          headers: {
            "client-id": AUTH_CONFIG.clientId,
            "client-type": "PI_LENS_WEB",
          },
          body: formData,
        }
      );

      if (selectedIssue) {
        const topicMap: Record<string, string> = {
          sms: "sms_not_received",
          whatsapp: "whatsapp_not_received",
          notworking: "otp_not_working",
        };

        trackGaEvent(GAEventName.PI_LENS_OTP_HELP_CLICK, {
          auth_type: isNewUser ? "signup" : "login",
          otp_source: lastOtpRequestInfo.source,
          request_type: lastOtpRequestInfo.type,
          topic: topicMap[selectedIssue] || "unknown",
        });
      }

      if (response.ok) {
        setSubmitSuccess(true);
        // Reset form after successful submission
        setTimeout(() => {
          setShowHelpModal(false);
          setSelectedIssue("");
          setHelpFormData({ name: "", email: "", contact: "", country: "" });
          setSubmitSuccess(false);
        }, 2000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setSubmitError(
          errorData.message || "Failed to submit. Please try again."
        );
      }
    } catch (error) {
      console.error("Help form submission error:", error);
      setSubmitError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 bg-[#1a1a1a] transition-all duration-500 ease-in-out z-50 ${showHelpModal
        ? "translate-y-0 pointer-events-auto"
        : "translate-y-full pointer-events-none"
        }`}
    >
      {showHelpModal && (
        <div className="h-full flex flex-col overflow-y-auto">
          {/* Back Button */}
          <div className="px-6 pt-6">
            <button
              onClick={() => {
                setShowHelpModal(false);
                setSelectedIssue("");
                setHelpFormData({
                  name: "",
                  email: "",
                  contact: "",
                  country: "",
                });
              }}
              className="bg-transparent border-none text-white cursor-pointer p-0 hover:opacity-70 flex items-center justify-center"
              aria-label="Go back"
            >
              <BackIcon />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 px-20 pb-20">
            {/* Icon */}
            <div className="w-20 h-20 rounded-full bg-neutral-800 flex items-center justify-center mx-auto mb-6">
              <HelpCircleIcon />
            </div>

            {/* Title */}
            <h2 className="text-white text-xl font-semibold text-center mb-8">
              Having trouble in receiving OTP?
            </h2>

            {/* Radio Options */}
            <div className="space-y-4 mb-8 max-w-md mx-auto">
              {/* SMS Option with nested form */}
              <div
                className="rounded-xl p-5 transition-all"
                style={
                  selectedIssue === "sms" ? { border: "0.5px solid white" } : {}
                }
              >
                <label className="flex items-center justify-between cursor-pointer group">
                  <span className="text-white text-base flex-1">
                    OTP not received on SMS
                  </span>
                  <div className="relative flex items-center">
                    <input
                      type="radio"
                      name="issue"
                      value="sms"
                      checked={selectedIssue === "sms"}
                      onChange={(e) => setSelectedIssue(e.target.value)}
                      className="appearance-none w-5 h-5 border-2 border-neutral-600 rounded-full cursor-pointer checked:border-white checked:border-[6px] transition-all"
                    />
                  </div>
                </label>

                {/* Conditional Form Fields for SMS option */}
                {selectedIssue === "sms" && (
                  <div className="space-y-3 mt-5 animate-fadeIn">
                    <FormField
                      type="text"
                      placeholder="Your Name"
                      value={helpFormData.name}
                      onChange={(value) =>
                        setHelpFormData({ ...helpFormData, name: value })
                      }
                      icon={<UserIcon />}
                    />
                    <FormField
                      type="email"
                      placeholder="Your Email"
                      value={helpFormData.email}
                      onChange={handleEmailChange}
                      icon={<EmailIcon />}
                      error={emailError}
                    />
                    <FormField
                      type="tel"
                      placeholder="Contact No."
                      value={helpFormData.contact}
                      onChange={() => { }}
                      icon={<PhoneIcon />}
                      disabled={true}
                    />
                    <FormField
                      type="text"
                      placeholder="Country"
                      value={helpFormData.country}
                      onChange={(value) =>
                        setHelpFormData({ ...helpFormData, country: value })
                      }
                      icon={<GlobeIcon />}
                    />
                  </div>
                )}
              </div>

              {/* WhatsApp Option with nested form */}
              <div
                className="rounded-xl p-5 transition-all"
                style={
                  selectedIssue === "whatsapp"
                    ? { border: "0.5px solid white" }
                    : {}
                }
              >
                <label className="flex items-center justify-between cursor-pointer group">
                  <span className="text-white text-base flex-1">
                    OTP not received on Whatsapp
                  </span>
                  <div className="relative flex items-center">
                    <input
                      type="radio"
                      name="issue"
                      value="whatsapp"
                      checked={selectedIssue === "whatsapp"}
                      onChange={(e) => setSelectedIssue(e.target.value)}
                      className="appearance-none w-5 h-5 border-2 border-neutral-600 rounded-full cursor-pointer checked:border-white checked:border-[6px] transition-all"
                    />
                  </div>
                </label>

                {/* Conditional Form Fields for WhatsApp option */}
                {selectedIssue === "whatsapp" && (
                  <div className="space-y-3 mt-5 animate-fadeIn">
                    <FormField
                      type="text"
                      placeholder="Your Name"
                      value={helpFormData.name}
                      onChange={(value) =>
                        setHelpFormData({ ...helpFormData, name: value })
                      }
                      icon={<UserIcon />}
                    />
                    <FormField
                      type="email"
                      placeholder="Your Email"
                      value={helpFormData.email}
                      onChange={handleEmailChange}
                      icon={<EmailIcon />}
                      error={emailError}
                    />
                    <FormField
                      type="tel"
                      placeholder="Contact No."
                      value={helpFormData.contact}
                      onChange={() => { }}
                      icon={<PhoneIcon />}
                      disabled={true}
                    />
                    <FormField
                      type="text"
                      placeholder="Country"
                      value={helpFormData.country}
                      onChange={(value) =>
                        setHelpFormData({ ...helpFormData, country: value })
                      }
                      icon={<GlobeIcon />}
                    />
                  </div>
                )}
              </div>

              {/* Not Working Option with nested form */}
              <div
                className="rounded-xl p-5 transition-all"
                style={
                  selectedIssue === "notworking"
                    ? { border: "0.5px solid white" }
                    : {}
                }
              >
                <label className="flex items-center justify-between cursor-pointer group">
                  <span className="text-white text-base flex-1">
                    Received OTP is not working
                  </span>
                  <div className="relative flex items-center">
                    <input
                      type="radio"
                      name="issue"
                      value="notworking"
                      checked={selectedIssue === "notworking"}
                      onChange={(e) => setSelectedIssue(e.target.value)}
                      className="appearance-none w-5 h-5 border-2 border-neutral-600 rounded-full cursor-pointer checked:border-white checked:border-[6px] transition-all"
                    />
                  </div>
                </label>

                {/* Conditional Form Fields for Not Working option */}
                {selectedIssue === "notworking" && (
                  <div className="space-y-3 mt-5 animate-fadeIn">
                    <FormField
                      type="text"
                      placeholder="Your Name"
                      value={helpFormData.name}
                      onChange={(value) =>
                        setHelpFormData({ ...helpFormData, name: value })
                      }
                      icon={<UserIcon />}
                    />
                    <FormField
                      type="email"
                      placeholder="Your Email"
                      value={helpFormData.email}
                      onChange={handleEmailChange}
                      icon={<EmailIcon />}
                      error={emailError}
                    />
                    <FormField
                      type="tel"
                      placeholder="Contact No."
                      value={helpFormData.contact}
                      onChange={() => { }}
                      icon={<PhoneIcon />}
                      disabled={true}
                    />
                    <FormField
                      type="text"
                      placeholder="Country"
                      value={helpFormData.country}
                      onChange={(value) =>
                        setHelpFormData({ ...helpFormData, country: value })
                      }
                      icon={<GlobeIcon />}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="max-w-md mx-auto">
              {submitError && (
                <p className="text-red-500 text-sm text-center mb-3">
                  {submitError}
                </p>
              )}
              {submitSuccess && (
                <p className="text-green-500 text-sm text-center mb-3">
                  Your request has been submitted successfully!
                </p>
              )}
              <button
                onClick={handleSubmit}
                disabled={!selectedIssue || isSubmitting || submitSuccess}
                className="w-full bg-white text-black font-semibold py-3.5 px-4 rounded-xl border-none cursor-pointer text-base transition-all duration-200 hover:bg-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-neutral-500"
              >
                {isSubmitting
                  ? "Submitting..."
                  : submitSuccess
                    ? "Submitted!"
                    : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import { useState, useEffect } from "react";
import { useLoginContext } from "../context/LoginContext";
import { CountryCodeDropdown } from "./CountryCodeDropdown";
import { findCountryByDialCode } from "../utils/countryUtils";
import PiLensIcon from "../../../components/assets/icons/pi-lens-icon.svg";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

const Logo = () => (
  <img
    src={PiLensIcon}
    alt="Pi Lens"
    className="w-10 h-10 sm:w-12 sm:h-12 mb-4 sm:mb-8"
  />
);

// Regex patterns for phone number validation (same as auth-web-sdk)
const REGEX_REPLACE_ALL_EXCEPT_NUM = /[^0-9]/g;

// Get validation config based on country dial code
const getPhoneValidation = (dialCode: string) => {
  if (dialCode === "+91") {
    return { minLength: 10, maxLength: 10 };
  }
  return { minLength: 4, maxLength: 16 };
};

export const PhoneInputScreen = () => {
  const {
    phoneNumber,
    setPhoneNumber,
    countryCode,
    setCountryCode,
    handleGetOTP,
    setShowTermsModal,
    isLoadingOtp,
    countries,
    isLoadingCountries,
  } = useLoginContext();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    trackGaEvent(GAEventName.PI_LENS_PHONE_NUMBER_PAGE, {});
  }, []);

  const selectedCountry =
    findCountryByDialCode(countries, countryCode) || countries[0];

  // Get validation config based on selected country
  const { minLength, maxLength } = getPhoneValidation(countryCode);

  // Check if phone number is valid based on country
  const isPhoneValid =
    phoneNumber.length >= minLength && phoneNumber.length <= maxLength;

  // Handle phone number input with validation
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Strip all non-numeric characters
    const numericValue = e.target.value.replace(
      REGEX_REPLACE_ALL_EXCEPT_NUM,
      "",
    );
    // Limit to max length for the selected country
    const truncatedValue = numericValue.slice(0, maxLength);
    setPhoneNumber(truncatedValue);
  };

  // Handle submit (Get OTP)
  const handleSubmit = () => {
    // Prevent multiple API calls on rapid clicks
    if (isLoadingOtp || !isPhoneValid) {
      return;
    }

    trackGaEvent(GAEventName.PI_LENS_PHONE_NUMBER_SUBMIT, {
      country_code: countryCode,
    });
    handleGetOTP();
  };

  return (
    <>
      {/* Logo */}
      <div className="mb-6 sm:mb-12">
        <Logo />
        <h2 className="text-white text-xl sm:text-2xl font-semibold m-0 leading-tight">
          Log in or Sign up
        </h2>
      </div>

      {/* Phone Input */}
      <div className="mb-4 sm:mb-6 relative">
        <div className="flex items-center bg-transparent border border-neutral-700 rounded-lg overflow-hidden transition-colors duration-200 focus-within:border-neutral-600">
          {/* Country Code Selector */}
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            disabled={isLoadingCountries}
            className="flex items-center gap-2 bg-transparent text-white py-3 px-4 border-none border-r border-neutral-700 outline-none cursor-pointer text-sm min-w-[100px] hover:bg-neutral-800/30 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoadingCountries ? (
              <span className="text-neutral-400">Loading...</span>
            ) : (
              <>
                <span className="text-base">{selectedCountry?.e}</span>
                <span className="text-sm font-medium">
                  {selectedCountry?.c}
                </span>
                <span className="text-sm">{countryCode}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`}
                >
                  <path
                    d="M2.5 4.5L6 8L9.5 4.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </>
            )}
          </button>
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Enter your mobile number"
            value={phoneNumber}
            onChange={handlePhoneChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && isPhoneValid) {
                handleSubmit();
              }
            }}
            maxLength={maxLength}
            className="flex-1 bg-transparent text-white py-3 px-4 border-none outline-none text-sm placeholder:text-neutral-500"
          />
        </div>

        {/* Country Dropdown */}
        <CountryCodeDropdown
          countries={countries}
          selectedDialCode={countryCode}
          onCountrySelect={(country) => {
            setCountryCode(country.d);
            setPhoneNumber(""); // Clear phone number when country changes
          }}
          isOpen={isDropdownOpen}
          onClose={() => setIsDropdownOpen(false)}
        />
      </div>

      {/* Get OTP Button */}
      <button
        onClick={handleSubmit}
        disabled={!isPhoneValid || isLoadingOtp}
        className="w-full bg-neutral-600 text-white font-medium py-3 px-4 rounded-lg border-none cursor-pointer text-[15px] transition-colors duration-200 mb-4 sm:mb-6 hover:bg-neutral-700 active:bg-neutral-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoadingOtp ? "Sending OTP..." : "Get OTP"}
      </button>

      {/* Terms */}
      <p className="text-neutral-400 text-[13px] text-center m-0 leading-relaxed">
        By continuing, you agree to our{" "}
        <button
          onClick={(e) => {
            e.preventDefault();
            setShowTermsModal(true);
          }}
          className="text-white underline transition-colors duration-200 hover:text-neutral-300 bg-transparent border-none cursor-pointer p-0"
        >
          Terms of Use & Privacy Policy
        </button>
      </p>
    </>
  );
};

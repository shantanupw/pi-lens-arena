/**
 * OTP Service
 * Handles OTP request and resend operations
 */

import {
  API_URLS,
  AUTH_CONFIG,
  SMS_TYPE,
  COUNTRY_CODES,
} from "@/shared/constants/api.constants";
import {
  GetOTPRequest,
  GetOTPResponse,
  ApiResponse,
} from "@/shared/types/auth.types";
import { setTokenContext, generateUUID } from "@/shared/utils/storage.utils";
import { apiClient } from "../api-client";

/**
 * Request OTP for phone number
 * @param phoneNumber - User's phone number
 * @param countryCode - Country code (default: +91)
 * @param smsType - SMS type (0: SMS, 1: WhatsApp, 2: Call)
 * @param captchaToken - Optional captcha token for secure endpoints
 * @param isV2Enabled - Use V3 API endpoints
 */
export const getOTP = async (
  phoneNumber: string,
  countryCode: string = COUNTRY_CODES.IN,
  smsType: number = SMS_TYPE.SMS,
  captchaToken?: string,
  isV2Enabled: boolean = true
): Promise<GetOTPResponse> => {
  try {
    // Reset/create random ID for new session
    const randomId = generateUUID();
    await setTokenContext({
      token: "",
      refresh_token: "",
      randomId,
    });

    const data: GetOTPRequest = {
      username: phoneNumber,
      countryCode: countryCode,
      organizationId: AUTH_CONFIG.organizationId,
      ...(captchaToken != null && { captchaToken }),
    };

    // Choose appropriate endpoint
    let apiUrl: string;
    if (captchaToken != null) {
      apiUrl = isV2Enabled ? API_URLS.getOtpV3Secure : API_URLS.getOtpSecure;
    } else {
      apiUrl = isV2Enabled ? API_URLS.getOtpV3 : API_URLS.getOtp;
    }

    // Add query params
    const params = new URLSearchParams({
      smsType: smsType.toString(),
    });

    const response = await apiClient.post<ApiResponse>(
      `${apiUrl}?${params.toString()}`,
      data,
      { isPublic: true }
    );

    console.log("getOTP response:", response);

    // Check if response indicates user doesn't exist
    const errorMessage =
      (response as any).error?.message || response.message || "";
    const isUserNotFound =
      errorMessage &&
      (errorMessage.toLowerCase().includes("user does not exist") ||
        errorMessage.toLowerCase().includes("user not found"));

    return {
      success: response.success || false,
      newUser: !response.success && !!isUserNotFound,
      message: errorMessage || response.message,
    };
  } catch (error: any) {
    console.error("getOTP error:", error);
    console.error("getOTP error message:", error.message);

    // Check if error is due to user not existing
    const errorMessage = (error.message || "").toLowerCase();
    const isUserNotFound =
      errorMessage.includes("user does not exist") ||
      errorMessage.includes("user not found") ||
      errorMessage.includes("does not exist") ||
      errorMessage.includes("not found") ||
      errorMessage.includes("404");

    console.log(
      "getOTP isUserNotFound:",
      isUserNotFound,
      "for message:",
      error.message
    );

    return {
      success: false,
      newUser: isUserNotFound,
      message: error.message || "Failed to send OTP",
    };
  }
};

/**
 * Resend OTP
 * @param phoneNumber - User's phone number
 * @param countryCode - Country code
 * @param smsType - SMS type (0: SMS, 1: WhatsApp)
 */
export const resendOTP = async (
  phoneNumber: string,
  _countryCode: string = COUNTRY_CODES.IN,
  smsType: number = SMS_TYPE.SMS
): Promise<GetOTPResponse> => {
  try {
    const { getOrCreateRandomId } = await import("@/shared/utils/storage.utils");
    const randomId = await getOrCreateRandomId();

    const data = {
      mobile: phoneNumber,
      organizationId: AUTH_CONFIG.organizationId,
    };

    const response = await apiClient.post<ApiResponse>(
      API_URLS.resendOtp(smsType),
      data,
      {
        isPublic: true,
        customHeaders: {
          accept: "*/*",
          "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
          "cache-control": "no-cache",
          "client-id": AUTH_CONFIG.clientId,
          "client-type": "PI_LENS_WEB",
          pragma: "no-cache",
          randomid: randomId,
        },
      }
    );

    console.log("resendOTP response:", response);

    const errorMessage =
      (response as any).error?.message || response.message || "";
    const isUserNotFound =
      errorMessage &&
      (errorMessage.toLowerCase().includes("user does not exist") ||
        errorMessage.toLowerCase().includes("user not found"));

    return {
      success: response.success || false,
      newUser: !response.success && !!isUserNotFound,
      message: errorMessage || response.message,
    };
  } catch (error: any) {
    console.error("resendOTP error:", error);

    const errorMessage = (error.message || "").toLowerCase();
    const isUserNotFound =
      errorMessage.includes("user does not exist") ||
      errorMessage.includes("user not found") ||
      errorMessage.includes("does not exist") ||
      errorMessage.includes("not found");

    return {
      success: false,
      newUser: isUserNotFound,
      message: error.message || "Failed to resend OTP",
    };
  }
};


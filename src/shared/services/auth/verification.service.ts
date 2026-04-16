/**
 * Verification Service
 * Handles OTP verification and token validation
 */

import { API_URLS, AUTH_CONFIG } from "@/shared/constants/api.constants";
import {
  VerifyOTPRequest,
  VerifyOTPResponse,
  ApiResponse,
} from "@/shared/types/auth.types";
import {
  setTokenContext,
  setUser,
  getOrCreateRandomId,
  getAccessToken,
} from "@/shared/utils/storage.utils";
import { notifyExtensionToSyncAuthFromWebPage } from "@/shared/messaging/web-extension-protocol";
import { apiClient } from "../api-client";

/**
 * Verify OTP for new users using /v1/users/{userId}/verify-otp endpoint
 */
export const verifyOTPNewUser = async (
  userId: string,
  otp: string,
): Promise<VerifyOTPResponse> => {
  try {
    const randomId = await getOrCreateRandomId();

    // Step 1: Verify OTP for the new user
    const data = {
      otp: otp,
    };

    console.log("🔐 Step 1: Verifying OTP for new user:", userId);

    const verifyResponse = await apiClient.post<ApiResponse<any>>(
      API_URLS.verifyOTP(userId),
      data,
      {
        isPublic: true,
        customHeaders: {
          "client-id": AUTH_CONFIG.clientId,
          randomid: randomId,
        },
      },
    );

    console.log("✅ Step 1 complete: OTP verified:", verifyResponse);

    if (!verifyResponse.success) {
      throw new Error("OTP verification failed");
    }

    // Step 2: Get access tokens using oauth/token endpoint
    const userData = verifyResponse.data;
    const phoneNumber = userData.primaryNumber || userData.username;

    if (!phoneNumber) {
      throw new Error("Phone number not found in user data");
    }

    console.log("🔑 Step 2: Getting access tokens for phone:", phoneNumber);

    const tokenData: VerifyOTPRequest = {
      username: phoneNumber,
      otp: otp,
      client_id: AUTH_CONFIG.clientId,
      client_secret: AUTH_CONFIG.clientSecret,
      grant_type: "password",
      organizationId: AUTH_CONFIG.organizationId,
      latitude: 0,
      longitude: 0,
      device: "web",
      pageType: "login",
    };

    const tokenResponse = await apiClient.post<ApiResponse<VerifyOTPResponse>>(
      API_URLS.login,
      tokenData,
      { isPublic: true },
    );

    console.log("✅ Step 2 complete: Tokens received");

    if (!tokenResponse.data) {
      throw new Error("Failed to get access tokens");
    }

    // Store token context
    await setTokenContext({
      token: tokenResponse.data.access_token,
      refresh_token: tokenResponse.data.refresh_token,
      expires_in: tokenResponse.data.expires_in,
      randomId: randomId,
    });

    // Store user data
    console.log(
      "💾 Saving user data to storage:",
      JSON.stringify(tokenResponse.data.user, null, 2),
    );
    await setUser(tokenResponse.data.user);
    notifyExtensionToSyncAuthFromWebPage();

    console.log("✅ verifyOTPNewUser complete - returning token data");
    return tokenResponse.data;
  } catch (error: any) {
    console.error("❌ verifyOTPNewUser error:", error);
    throw new Error(error.message || "Failed to verify OTP");
  }
};

/**
 * Verify OTP for existing users using /v3/oauth/token endpoint
 */
export const verifyOTP = async (
  phoneNumber: string,
  otp: string,
  options?: {
    ttl?: number;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    device?: string;
    location?: string;
    pageType?: string;
    mlpName?: string;
    mlpType?: string;
  },
): Promise<VerifyOTPResponse> => {
  try {
    const randomId = await getOrCreateRandomId();

    const data: VerifyOTPRequest = {
      username: phoneNumber,
      otp: otp,
      client_id: AUTH_CONFIG.clientId,
      client_secret: AUTH_CONFIG.clientSecret,
      grant_type: "password",
      organizationId: AUTH_CONFIG.organizationId,
      latitude: 0,
      longitude: 0,
      ...options,
    };

    console.log("verifyOTP called with data:", {
      ...data,
      client_secret: "***",
    });

    const response = await apiClient.post<ApiResponse<VerifyOTPResponse>>(
      API_URLS.login,
      data,
      { isPublic: true },
    );

    console.log("verifyOTP response:", response);

    if (response.data) {
      // Store token context
      await setTokenContext({
        token: response.data.access_token,
        refresh_token: response.data.refresh_token,
        expires_in: response.data.expires_in,
        randomId: randomId,
      });

      // Store user data
      console.log(
        "💾 Saving user data to storage:",
        JSON.stringify(response.data.user, null, 2),
      );
      await setUser(response.data.user);
      notifyExtensionToSyncAuthFromWebPage();

      return response.data;
    } else {
      throw new Error("Unable to verify OTP. Please try again.");
    }
  } catch (error: any) {
    console.error("verifyOTP error:", error);
    throw new Error(error.message || "Failed to verify OTP");
  }
};

/**
 * Verify token validity
 */
export const verifyToken = async (): Promise<boolean> => {
  try {
    const token = await getAccessToken();
    if (!token) {
      return false;
    }

    const response = await apiClient.post<ApiResponse>(
      API_URLS.verifyToken,
      { token },
      { isPublic: false },
    );

    return response.success || false;
  } catch (error) {
    console.error("verifyToken error:", error);
    return false;
  }
};

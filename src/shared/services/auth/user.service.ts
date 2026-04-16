/**
 * User Service
 * Handles user profile operations
 */

import {
  API_URLS,
  AUTH_CONFIG,
  SMS_TYPE,
  COUNTRY_CODES,
} from "@/shared/constants/api.constants";
import {
  RegisterUserRequest,
  RegisterUserResponse,
  ApiResponse,
  User,
} from "@/shared/types/auth.types";
import { setUser, getUser } from "@/shared/utils/storage.utils";
import { apiClient } from "../api-client";

/**
 * Get current user details from storage
 */
export const getCurrentUser = async (): Promise<User | null> => {
  try {
    // Get user from storage instead of making an API call
    const user = await getUser();
    return user;
  } catch (error) {
    console.error("getCurrentUser error:", error);
    return null;
  }
};

/**
 * Update user's first name
 * @param firstName - User's first name
 * @returns Updated user data
 */
export const updateUserName = async (
  firstName: string
): Promise<User | null> => {
  try {
    console.log("📝 Updating user firstName:", firstName);

    const response = await apiClient.put<ApiResponse<User>>(
      API_URLS.updateUser,
      {
        profileId: {},
        firstName: firstName,
      },
      { isPublic: false }
    );

    console.log("✅ User name updated successfully:", response);

    if (response.data) {
      // Update user in storage
      await setUser(response.data);
      return response.data;
    }
    return null;
  } catch (error: any) {
    console.error("❌ updateUserName error:", error);
    throw new Error(error.message || "Failed to update name");
  }
};

/**
 * Update user profile
 */
export const updateUserProfile = async (profileData: {
  name: string;
  class: string;
  goals: string[];
  board?: string;
}): Promise<User | null> => {
  try {
    const response = await apiClient.patch<ApiResponse<User>>(
      API_URLS.updateUser,
      profileData,
      { isPublic: false }
    );

    if (response.data) {
      await setUser(response.data);
      return response.data;
    }
    return null;
  } catch (error: any) {
    console.error("updateUserProfile error:", error);
    throw new Error(error.message || "Failed to update profile");
  }
};

/**
 * Register a new user
 * @param userData - User registration data
 * @returns Registered user data
 */
export const registerUser = async (userData: {
  phoneNumber: string;
  countryCode?: string;
  firstName?: string;
  lastName?: string;
  cohortId?: string;
  uniqueReferCode?: string;
  smsType?: number;
  subOrgId?: string;
  isV2Enabled?: boolean;
  captchaToken?: string;
}): Promise<User> => {
  try {
    const smsType = (userData?.smsType || SMS_TYPE.SMS).toString();

    const data: RegisterUserRequest = {
      mobile: userData.phoneNumber,
      countryCode: userData.countryCode || COUNTRY_CODES.IN,
      firstName: userData.firstName,
      lastName: userData.lastName,
      cohortId: userData.cohortId,
      uniqueReferCode: userData.uniqueReferCode,
      subOrgId: userData.subOrgId || "SUB-PWPL025",
      ...(userData.captchaToken != null && {
        captchaToken: userData.captchaToken,
      }),
    };

    // Choose appropriate register endpoint
    let getRegisterUrl: (orgId: string) => string;
    if (userData.captchaToken != null) {
      getRegisterUrl = userData?.isV2Enabled
        ? API_URLS.registerUserV3Secure
        : API_URLS.registerUserSecure;
    } else {
      getRegisterUrl = userData?.isV2Enabled
        ? API_URLS.registerUserV3
        : API_URLS.registerUser;
    }

    // Add query params
    const params = new URLSearchParams({
      smsType: smsType,
      ...(userData?.isV2Enabled && { fallback: "true" }),
    });

    console.log("registerUser called with:", {
      ...data,
      endpoint: getRegisterUrl(AUTH_CONFIG.organizationId),
    });

    const response = await apiClient.post<RegisterUserResponse>(
      `${getRegisterUrl(AUTH_CONFIG.organizationId)}?${params.toString()}`,
      data,
      { isPublic: true }
    );

    console.log("registerUser response:", response);

    if (response.data) {
      return response.data;
    } else {
      throw new Error(response.message || "Failed to register user");
    }
  } catch (error: any) {
    console.error("registerUser error:", error);
    throw error;
  }
};


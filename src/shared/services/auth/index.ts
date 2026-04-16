/**
 * Authentication Service
 * Main service class that aggregates all auth operations
 * Based on pw-web-sdk patterns for authentication flow
 */

import { API_URLS, AUTH_CONFIG } from "@/shared/constants/api.constants";
import {
  getAccessToken,
  getOrCreateRandomId,
} from "@/shared/utils/storage.utils";
import { apiClient } from "../api-client";
import * as otpService from "./otp.service";
import * as verificationService from "./verification.service";
import * as userService from "./user.service";
import * as onboardingService from "./onboarding.service";
import * as termsService from "./terms.service";

/**
 * Authentication Service Class
 */
export class AuthService {
  private static instance: AuthService;

  private constructor() {}

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // OTP operations
  async getOTP(...args: Parameters<typeof otpService.getOTP>) {
    return otpService.getOTP(...args);
  }

  async resendOTP(...args: Parameters<typeof otpService.resendOTP>) {
    return otpService.resendOTP(...args);
  }

  // Verification operations
  async verifyOTP(...args: Parameters<typeof verificationService.verifyOTP>) {
    return verificationService.verifyOTP(...args);
  }

  async verifyOTPNewUser(
    ...args: Parameters<typeof verificationService.verifyOTPNewUser>
  ) {
    return verificationService.verifyOTPNewUser(...args);
  }

  async verifyToken() {
    return verificationService.verifyToken();
  }

  // User operations
  async getCurrentUser() {
    return userService.getCurrentUser();
  }

  async updateUserName(...args: Parameters<typeof userService.updateUserName>) {
    return userService.updateUserName(...args);
  }

  async updateUserProfile(
    ...args: Parameters<typeof userService.updateUserProfile>
  ) {
    return userService.updateUserProfile(...args);
  }

  async registerUser(...args: Parameters<typeof userService.registerUser>) {
    return userService.registerUser(...args);
  }

  // Onboarding operations
  async getOnboardingConfig() {
    return onboardingService.getOnboardingConfig();
  }

  async saveOnboarding(
    ...args: Parameters<typeof onboardingService.saveOnboarding>
  ) {
    return onboardingService.saveOnboarding(...args);
  }

  async checkOnboardingStatus(
    ...args: Parameters<typeof onboardingService.checkOnboardingStatus>
  ) {
    return onboardingService.checkOnboardingStatus(...args);
  }

  getPrefilledOnboardingData(
    ...args: Parameters<typeof onboardingService.getPrefilledOnboardingData>
  ) {
    return onboardingService.getPrefilledOnboardingData(...args);
  }

  // Terms operations
  async getTermsAndConditions() {
    return termsService.getTermsAndConditions();
  }

  /**
   * Logout user and clear session on server
   */
  async logout(): Promise<void> {
    try {
      const token = await getAccessToken();
      const randomId = await getOrCreateRandomId();

      if (!token) {
        console.log("No token found, skipping logout API call");
        return;
      }

      await apiClient.post(
        API_URLS.logout,
        {
          deviceId: token, // Send token as deviceId as per PW pattern
        },
        {
          isPublic: false,
          customHeaders: {
            accept: "*/*",
            "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
            "cache-control": "no-cache",
            "client-id": AUTH_CONFIG.clientId,
            "client-type": "PI_LENS_WEB",
            pragma: "no-cache",
            randomid: randomId,
          },
        },
      );

      console.log("Logout API call successful");
    } catch (error: any) {
      console.error("Logout API error:", error);
      // Don't throw - we still want to clear local data even if API fails
    }
  }
}

// Export singleton instance
export const authService = AuthService.getInstance();

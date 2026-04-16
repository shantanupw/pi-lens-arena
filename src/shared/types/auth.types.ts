/**
 * TypeScript types for authentication API
 * Based on pw-web-sdk patterns
 */

export interface UserProfileId {
  _id: string;
  class?: string;
  exams?: string[];
  board?: string;
  programId?: string;
  wallet?: number;
  totalRewards?: number;
  coins?: {
    bankTransferCoins: number;
    voucherCoins: number;
    commonCoins: number;
    walletCoins: number;
    totalCoins: number;
    redeemedCoins: number;
  };
  isProfileCompleted?: boolean;
  cohortId?: string;
  created?: string;
  createdAt?: string;
}

export interface User {
  _id: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  phoneNumber?: string;
  primaryNumber?: string;
  countryCode?: string;
  organizationId?: string;
  createdAt?: string;
  updatedAt?: string;
  isProfileComplete?: boolean;
  class?: string;
  goals?: string[];
  board?: string;
  profileId?: UserProfileId;
  [key: string]: any;
}

export interface OnboardingConfigOption {
  value: string;
  displayName: string;
  displayOrder: number;
  batchValue?: string;
  icon?: {
    _id: string;
    name: string;
    key: string;
    baseUrl: string;
  };
  priority?: number;
  subDisplayName?: string;
}

export interface OnboardingConfigSection {
  isMultiSelect: boolean;
  options: OnboardingConfigOption[];
}

export interface OnboardingConfig {
  classes: OnboardingConfigSection;
  exams: OnboardingConfigSection;
  board: OnboardingConfigSection;
}

export interface OnboardingConfigResponse {
  success: boolean;
  statusCode: number;
  data: OnboardingConfig;
}

export interface TokenContext {
  token: string;
  refresh_token: string;
  expires_in?: number;
  randomId?: string;
}

export interface TermsAndConditionsResponse {
  title: string;
  description: string;
}

export interface GetOTPRequest {
  username: string;
  countryCode: string;
  organizationId: string;
  captchaToken?: string;
}

export interface GetOTPResponse {
  success: boolean;
  newUser: boolean;
  message?: string;
}

export interface VerifyOTPRequest {
  username: string;
  otp: string;
  client_id: string;
  client_secret: string;
  grant_type: string;
  organizationId: string;
  latitude?: number;
  longitude?: number;
  ttl?: number;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  device?: string;
  location?: string;
  pageType?: string;
  mlpName?: string;
  mlpType?: string;
}

export interface VerifyOTPResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: User;
}

export interface RegisterUserRequest {
  mobile: string;
  countryCode: string;
  firstName?: string;
  lastName?: string;
  cohortId?: string;
  uniqueReferCode?: string;
  subOrgId?: string;
  captchaToken?: string;
}

export interface RegisterUserResponse {
  success: boolean;
  data?: User;
  message?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
}

export interface ResendOTPRequest {
  smsType?: number;
}

export interface StorageKeys {
  TOKEN: string;
  REFRESH_TOKEN: string;
  USER: string;
  RANDOM_ID: string;
  DEVICE_ID: string;
  ONBOARDING_STATUS: string;
}

export interface UpdateUserProfileRequest {
  name: string;
  class: string;
  goals: string[];
  board?: string;
}

// Pi-Lens onboarding data interfaces
export interface OnboardingData {
  _id: string;
  status: string;
  userId: string;
  __v: number;
  board?: string;
  classes?: string[];
  createdAt: string;
  exams?: string[];
  updatedAt: string;
}

export interface OnboardingDataResponse {
  success: boolean;
  statusCode: number;
  data?: OnboardingData;
  message?: string;
}

export interface OnboardingStatus {
  hasName: boolean;
  hasOnboardingData: boolean;
  onboardingData?: OnboardingData;
  shouldSkipNameStep: boolean;
}

export const StorageKeysTypes: StorageKeys = {
  TOKEN: "token",
  REFRESH_TOKEN: "refresh_token",
  USER: "user",
  RANDOM_ID: "randomId",
  DEVICE_ID: "deviceId",
  ONBOARDING_STATUS: "onboarding_status",
};

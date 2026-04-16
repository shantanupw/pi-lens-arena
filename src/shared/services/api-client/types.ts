/**
 * Type definitions for unified API client
 */

export interface ApiRequestOptions {
  customHeaders?: Record<string, string>;
  errorMessage?: string;
  baseUrl?: string;
  isPublic?: boolean;
  skipAuthRetry?: boolean;
}

export interface ApiError extends Error {
  status?: number;
  statusText?: string;
  responseText?: string;
}

export interface QueuedRequest {
  resolve: (value: any) => void;
  reject: (error: any) => void;
  endpoint: string;
  options: RequestInit;
  isPublic: boolean;
}

export interface TokenRefreshResult {
  success: boolean;
  token?: string;
  refreshToken?: string;
  expiresIn?: number;
}

/**
 * Login Component Configuration Types
 * Defines configuration options for login component to work in multiple contexts
 */

import { User } from '@/shared/types/auth.types';

/**
 * Login mode types
 * - modal: Displayed as a modal overlay (web)
 * - page: Displayed as a full page (extension or standalone)
 */
export type LoginMode = 'modal' | 'page';

/**
 * Login success callback data
 */
export interface LoginSuccessData {
  user: User;
  accessToken: string;
  redirectPath?: string;
  hasOnboardingData: boolean;
}

/**
 * Login component configuration
 */
export interface LoginConfig {
  /**
   * Display mode: modal or full page
   * @default 'modal'
   */
  mode?: LoginMode;
  
  /**
   * Whether to show the carousel/banner on the left side
   * Typically hidden in extension contexts
   * @default true
   */
  showCarousel?: boolean;
  
  /**
   * Custom success callback instead of default navigation
   * Useful for custom post-login flows
   */
  onSuccess?: (data: LoginSuccessData) => void | Promise<void>;
  
  /**
   * Custom close callback for modal mode
   */
  onClose?: () => void;
  
  /**
   * Whether to show close button in modal mode
   * @default true
   */
  showCloseButton?: boolean;
  
  /**
   * Custom redirect path after successful login
   * If not provided, uses default onboarding flow
   */
  redirectPath?: string;
  
  /**
   * Additional CSS classes for container
   */
  className?: string;
  
  /**
   * Auto-detect platform and configure accordingly
   * If true, overrides mode and showCarousel based on platform detection
   * @default false
   */
  autoDetectPlatform?: boolean;
}

/**
 * Default configuration for web modal usage
 */
export const DEFAULT_WEB_CONFIG: LoginConfig = {
  mode: 'modal',
  showCarousel: true,
  showCloseButton: true,
  autoDetectPlatform: false,
};

/**
 * Default configuration for Chrome extension usage
 */
export const DEFAULT_EXTENSION_CONFIG: LoginConfig = {
  mode: 'page',
  showCarousel: false,
  showCloseButton: false,
  autoDetectPlatform: false,
};

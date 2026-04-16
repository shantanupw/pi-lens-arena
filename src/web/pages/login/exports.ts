/**
 * Login Module Exports
 * 
 * Central export point for login component and related utilities
 */

// Main component
export { default as LoginModal } from './index';

// Context and hooks
export { LoginProvider, useLoginContext } from './context/LoginContext';

// Types
export type { 
  LoginConfig, 
  LoginMode, 
  LoginSuccessData 
} from './types/login-config.types';

export {
  DEFAULT_WEB_CONFIG,
  DEFAULT_EXTENSION_CONFIG
} from './types/login-config.types';

// Components (for advanced usage)
export {
  Carousel,
  PhoneInputScreen,
  OTPScreen,
  HelpModal,
  TermsModal
} from './components';

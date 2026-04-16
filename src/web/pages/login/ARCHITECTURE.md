# Login Flow - Complete Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE LAYER                             │
│                                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                    LoginModal (index.tsx)                          │  │
│  │                                                                    │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │  │
│  │  │   Carousel   │  │ PhoneInput   │  │  OTPScreen   │          │  │
│  │  │  Component   │  │   Screen     │  │  Component   │          │  │
│  │  └──────────────┘  └──────────────┘  └──────────────┘          │  │
│  │                                                                    │  │
│  │  ┌──────────────┐  ┌──────────────┐                             │  │
│  │  │  HelpModal   │  │  TermsModal  │                             │  │
│  │  └──────────────┘  └──────────────┘                             │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────┬───────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      STATE MANAGEMENT LAYER                              │
│                                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │           LoginContext (context/LoginContext.tsx)                  │  │
│  │                                                                    │  │
│  │  STATE:                                                            │  │
│  │  • phoneNumber, countryCode                                       │  │
│  │  • otp[], otpError, isVerifying, isLoadingOtp                    │  │
│  │  • resendTimer, hasResendTimerCompleted                          │  │
│  │  • showOtpScreen, showHelpModal, showTermsModal                  │  │
│  │  • failedOtpAttempts                                             │  │
│  │                                                                    │  │
│  │  ACTIONS:                                                          │  │
│  │  • handleGetOTP() → calls authService.getOTP()                   │  │
│  │  • handleVerifyOtp() → calls authService.verifyOTP()             │  │
│  │  • handleResendOtp() → calls authService.resendOTP()             │  │
│  │  • handleWhatsAppOtp() → calls authService.getOTP(WHATSAPP)      │  │
│  │  • handleEditPhone(), handleOtpChange(), handleOtpKeyDown()      │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────┬───────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    BUSINESS LOGIC LAYER                                  │
│                                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │           AuthService (shared/services/api.service.ts)             │  │
│  │                                                                    │  │
│  │  SINGLETON PATTERN:                                                │  │
│  │  • getInstance() → returns single instance                        │  │
│  │                                                                    │  │
│  │  METHODS:                                                          │  │
│  │  ┌──────────────────────────────────────────────────────────┐   │  │
│  │  │ async getOTP(phone, country, smsType, captcha, isV2)     │   │  │
│  │  │   → POST /v3/users/get-otp                               │   │  │
│  │  │   → Returns { success, newUser, message }                │   │  │
│  │  └──────────────────────────────────────────────────────────┘   │  │
│  │  ┌──────────────────────────────────────────────────────────┐   │  │
│  │  │ async verifyOTP(phone, otp, options)                     │   │  │
│  │  │   → POST /v3/oauth/token                                 │   │  │
│  │  │   → Stores token context & user data                     │   │  │
│  │  │   → Returns { access_token, user, ... }                  │   │  │
│  │  └──────────────────────────────────────────────────────────┘   │  │
│  │  ┌──────────────────────────────────────────────────────────┐   │  │
│  │  │ async resendOTP(phone, country, smsType)                 │   │  │
│  │  │   → Calls getOTP() with same params                      │   │  │
│  │  └──────────────────────────────────────────────────────────┘   │  │
│  │  ┌──────────────────────────────────────────────────────────┐   │  │
│  │  │ async verifyToken() → Checks token validity              │   │  │
│  │  └──────────────────────────────────────────────────────────┘   │  │
│  │  ┌──────────────────────────────────────────────────────────┐   │  │
│  │  │ async getCurrentUser() → Fetches user profile            │   │  │
│  │  └──────────────────────────────────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────┬───────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     PERSISTENCE LAYER                                    │
│                                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │        Storage Utils (shared/utils/storage.utils.ts)               │  │
│  │                                                                    │  │
│  │  STORAGE METHODS:                                                  │  │
│  │  • getStorageItem<T>(key) → localStorage / chrome.storage        │  │
│  │  • setStorageItem<T>(key, value) → save to storage               │  │
│  │  • removeStorageItem(key) → delete from storage                  │  │
│  │  • clearStorage() → clear all data                               │  │
│  │                                                                    │  │
│  │  TOKEN MANAGEMENT:                                                 │  │
│  │  • getTokenContext() → { token, refresh_token, randomId }        │  │
│  │  • setTokenContext(context) → save token data                    │  │
│  │  • getAccessToken() → returns access token                       │  │
│  │  • clearAuthData() → clear all auth data                         │  │
│  │                                                                    │  │
│  │  USER MANAGEMENT:                                                  │  │
│  │  • getUser() → returns User object                               │  │
│  │  • setUser(user) → save user data                                │  │
│  │  • isLoggedIn() → boolean                                        │  │
│  │                                                                    │  │
│  │  UTILITIES:                                                        │  │
│  │  • generateUUID() → creates random ID                            │  │
│  │  • getOrCreateRandomId() → session ID                            │  │
│  │  • getDeviceId() → device identifier                             │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────┬───────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        HTTP LAYER                                        │
│                                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │               API Constants & Configuration                        │  │
│  │          (shared/constants/api.constants.ts)                       │  │
│  │                                                                    │  │
│  │  BASE URL: https://stage-api.penpencil.co/                        │  │
│  │                                                                    │  │
│  │  ENDPOINTS:                                                        │  │
│  │  • /v3/users/get-otp                                             │  │
│  │  • /v3/users/get-otp-secure                                      │  │
│  │  • /v3/oauth/token                                               │  │
│  │  • /v3/oauth/verify-token                                        │  │
│  │  • /v3/oauth/refresh-token                                       │  │
│  │  • /v1/users/self                                                │  │
│  │                                                                    │  │
│  │  CONFIG:                                                           │  │
│  │  • ORGANIZATION_ID: 5eb393ee95fab7468a79d189                     │  │
│  │  • CLIENT_ID: 5eb393ee95fab7468a79d189                           │  │
│  │  • CLIENT_SECRET: 97747b7449cbbc4b07df70bfe1b13f1c               │  │
│  │                                                                    │  │
│  │  CONSTANTS:                                                        │  │
│  │  • SMS_TYPE: { SMS: 0, WHATSAPP: 1, CALL: 2 }                   │  │
│  │  • COUNTRY_CODES: { IN: '+91', US: '+1', ... }                  │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────┬───────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     TYPE SYSTEM LAYER                                    │
│                                                                           │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │              TypeScript Types & Interfaces                         │  │
│  │              (shared/types/auth.types.ts)                          │  │
│  │                                                                    │  │
│  │  INTERFACES:                                                       │  │
│  │  • User { _id, username, email, phoneNumber, ... }               │  │
│  │  • TokenContext { token, refresh_token, expires_in, randomId }   │  │
│  │  • GetOTPRequest { username, countryCode, organizationId, ... }  │  │
│  │  • GetOTPResponse { success, newUser, message }                  │  │
│  │  • VerifyOTPRequest { username, otp, client_id, ... }            │  │
│  │  • VerifyOTPResponse { access_token, user, ... }                 │  │
│  │  • ApiResponse<T> { success, data, message, error }              │  │
│  │  • ApiError { message, status, code }                            │  │
│  │  • StorageKeys { TOKEN, REFRESH_TOKEN, USER, ... }               │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                          DATA FLOW                                       │
│                                                                           │
│  USER ACTION → UI COMPONENT → CONTEXT → AUTH SERVICE → API             │
│       ↓             ↓            ↓           ↓            ↓              │
│  Enter Phone → PhoneInput → handleGetOTP → getOTP() → POST /get-otp    │
│       ↓             ↓            ↓           ↓            ↓              │
│  Enter OTP → OTPScreen → handleVerifyOtp → verifyOTP() → POST /token   │
│       ↓             ↓            ↓           ↓            ↓              │
│  Success ← Update UI ← Set State ← Store Token ← Response { token }    │
│                                                                           │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                      STORAGE STRUCTURE                                   │
│                                                                           │
│  localStorage / chrome.storage:                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │ "auth_context": {                                                 │  │
│  │   "token": "eyJhbGc...",                                          │  │
│  │   "refresh_token": "eyJhbGc...",                                  │  │
│  │   "expires_in": 86400,                                            │  │
│  │   "randomId": "uuid-here"                                         │  │
│  │ }                                                                  │  │
│  │                                                                    │  │
│  │ "token": "eyJhbGc..."                                             │  │
│  │ "refresh_token": "eyJhbGc..."                                     │  │
│  │                                                                    │  │
│  │ "user": {                                                         │  │
│  │   "_id": "user_id",                                               │  │
│  │   "username": "9876543210",                                       │  │
│  │   "name": "John Doe",                                             │  │
│  │   "email": "john@example.com",                                    │  │
│  │   "phoneNumber": "9876543210",                                    │  │
│  │   "countryCode": "+91"                                            │  │
│  │ }                                                                  │  │
│  │                                                                    │  │
│  │ "randomId": "uuid-for-session"                                    │  │
│  │ "deviceId": "uuid-for-device"                                     │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

## Key Features

### 🔐 Security
- Environment-based configuration
- Token-based authentication
- Secure storage (localStorage/chrome.storage)
- Input validation
- Error handling without sensitive data

### 🎯 User Experience
- Loading indicators
- Real-time validation
- Auto-focus and keyboard navigation
- Clear error messages
- Resend timer with countdown
- WhatsApp OTP option

### 🏗️ Architecture
- Modular component structure
- Context-based state management
- Singleton service pattern
- Type-safe implementation
- Universal storage abstraction
- Comprehensive error handling

### 📦 Extensibility
- Easy to add new auth methods
- Pluggable storage backends
- Configurable API endpoints
- Customizable error messages
- Additional tracking parameters

### 🧪 Testability
- Separated concerns
- Pure functions
- Mockable services
- Clear interfaces
- Documented examples

## Files Summary

| Layer | File | Purpose | Lines |
|-------|------|---------|-------|
| UI | index.tsx | Main modal | 35 |
| UI | PhoneInputScreen.tsx | Phone input | 90 |
| UI | OTPScreen.tsx | OTP verification | 150 |
| State | LoginContext.tsx | State management | 280 |
| Service | api.service.ts | Auth API calls | 250 |
| Storage | storage.utils.ts | Data persistence | 180 |
| Types | auth.types.ts | TypeScript defs | 100 |
| Config | api.constants.ts | API configuration | 50 |
| Docs | API_INTEGRATION.md | Complete docs | 400 |
| Docs | IMPLEMENTATION_SUMMARY.md | Summary | 300 |
| Examples | auth.examples.tsx | Usage examples | 400 |

**Total**: ~2,235 lines of code + documentation

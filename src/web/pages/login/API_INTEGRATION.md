# Login Flow API Integration

This document explains the complete login flow implementation with real API integration based on `auth-web-sdk` and `pw-web-sdk` patterns.

## Architecture Overview

The login flow is structured in layers for maintainability and reusability:

```
LoginModal (index.tsx)
    ↓
LoginProvider (context/LoginContext.tsx)
    ↓
AuthService (shared/services/api.service.ts)
    ↓
API Endpoints (shared/constants/api.constants.ts)
```

## File Structure

### Core Files Created

1. **`src/shared/constants/api.constants.ts`**
   - API endpoints configuration
   - Country codes and SMS types
   - Auth configuration (organization ID, client ID, client secret)

2. **`src/shared/types/auth.types.ts`**
   - TypeScript interfaces for all API requests/responses
   - User, Token, and Storage types
   - Error handling types

3. **`src/shared/utils/storage.utils.ts`**
   - Storage management utilities
   - Token context management
   - User data persistence
   - Supports both localStorage and chrome.storage

4. **`src/shared/services/api.service.ts`**
   - Main authentication service class
   - Implements getOTP, verifyOTP, resendOTP methods
   - Singleton pattern for consistency

5. **`src/app/pages/loginnew/context/LoginContext.tsx`** (Updated)
   - Integration of API service into context
   - State management for login flow
   - Error handling and loading states

## API Flow

### 1. Get OTP Flow

```typescript
User enters phone number → Click "Get OTP"
    ↓
authService.getOTP(phoneNumber, countryCode, SMS_TYPE.SMS)
    ↓
POST /v3/users/get-otp
    ↓
Backend sends OTP via SMS
    ↓
UI shows OTP input screen
```

**Request Payload:**
```json
{
  "username": "9876543210",
  "countryCode": "+91",
  "organizationId": "5eb393ee95fab7468a79d189"
}
```

**Response:**
```json
{
  "success": true,
  "data": { ... }
}
```

### 2. Verify OTP Flow

```typescript
User enters 4-digit OTP → Click "Verify" or press Enter
    ↓
authService.verifyOTP(phoneNumber, otp, options)
    ↓
POST /v3/oauth/token
    ↓
Backend validates OTP and returns access token
    ↓
Store token context and user data
    ↓
Redirect to authenticated area
```

**Request Payload:**
```json
{
  "username": "9876543210",
  "otp": "1234",
  "client_id": "5eb393ee95fab7468a79d189",
  "client_secret": "97747b7449cbbc4b07df70bfe1b13f1c",
  "grant_type": "password",
  "organizationId": "5eb393ee95fab7468a79d189",
  "latitude": 0,
  "longitude": 0,
  "device": "web",
  "pageType": "login"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGc...",
    "refresh_token": "eyJhbGc...",
    "expires_in": 86400,
    "token_type": "Bearer",
    "user": {
      "_id": "user_id",
      "username": "9876543210",
      "name": "John Doe",
      "email": "john@example.com",
      ...
    }
  }
}
```

### 3. Resend OTP Flow

```typescript
User clicks "Resend OTP"
    ↓
authService.resendOTP(phoneNumber, countryCode, SMS_TYPE.SMS)
    ↓
Calls getOTP again with same parameters
    ↓
Backend sends new OTP
    ↓
Reset timer and input fields
```

### 4. WhatsApp OTP Flow

```typescript
User clicks "Get OTP on WhatsApp"
    ↓
authService.getOTP(phoneNumber, countryCode, SMS_TYPE.WHATSAPP)
    ↓
POST /v3/users/get-otp?smsType=1
    ↓
Backend sends OTP via WhatsApp
```

## Storage Management

The implementation stores authentication data in both localStorage and chrome.storage (for browser extension support):

### Stored Data:

- **`auth_context`**: Complete token context (token, refresh_token, expires_in, randomId)
- **`token`**: Access token (for backward compatibility)
- **`refresh_token`**: Refresh token
- **`user`**: User profile data
- **`randomId`**: Session random ID
- **`deviceId`**: Device identifier

### Storage Utilities:

```typescript
// Get token context
const tokenContext = await getTokenContext();

// Set user data
await setUser(userData);

// Check if logged in
const loggedIn = await isLoggedIn();

// Clear auth data
await clearAuthData();
```

## Error Handling

The implementation includes comprehensive error handling:

1. **Network Errors**: Caught and displayed with user-friendly messages
2. **Invalid OTP**: Shows error message and increments failed attempt counter
3. **API Errors**: Parsed and displayed from backend response
4. **Validation Errors**: Client-side validation before API calls

### Error Display Pattern:

```typescript
try {
  await authService.verifyOTP(...);
  // Success handling
} catch (error: any) {
  setOtpError(error.message || 'Incorrect OTP!');
  setOtp(['', '', '', '']);
  setFailedOtpAttempts(prev => prev + 1);
}
```

## Loading States

- **`isLoadingOtp`**: Shows "Sending OTP..." during OTP request
- **`isVerifying`**: Shows loading state during OTP verification
- Buttons are disabled during API calls to prevent duplicate requests

## Configuration

### Environment Variables (.env.staging):

```bash
PUBLIC_API_URL=https://stage-api.penpencil.co/
PUBLIC_ORGANISATION_ID=5eb393ee95fab7468a79d189
PUBLIC_CLIENT_ID=5eb393ee95fab7468a79d189
PUBLIC_CLIENT_SECRET=97747b7449cbbc4b07df70bfe1b13f1c
```

## Testing the Flow

### Development Testing:

1. Start the dev server:
   ```bash
   pnpm dev
   ```

2. Open the login modal

3. Test scenarios:
   - Valid phone number → OTP sent
   - Invalid phone number → Error shown
   - Valid OTP → Login successful
   - Invalid OTP → Error + retry
   - Resend OTP → New OTP sent
   - WhatsApp OTP → OTP via WhatsApp

### Console Logs:

The implementation includes detailed console logs for debugging:
- `Requesting OTP for: +919876543210`
- `OTP sent successfully`
- `Verifying OTP: 1234`
- `OTP verified successfully`
- `User: { name: "John Doe", ... }`

## Security Considerations

1. **Client Secret**: Stored in environment variables (not ideal for frontend, consider backend proxy)
2. **Token Storage**: Tokens stored in localStorage/chrome.storage (consider httpOnly cookies for production)
3. **HTTPS**: All API calls should use HTTPS
4. **Rate Limiting**: Backend should implement rate limiting for OTP requests

## Next Steps

1. **Post-Login Flow**: Implement redirect to dashboard or close modal
2. **Token Refresh**: Implement automatic token refresh before expiry
3. **Logout**: Implement logout functionality with token invalidation
4. **Session Management**: Add session timeout and auto-logout
5. **Analytics**: Track login events (success, failure, attempts)
6. **Error Tracking**: Integrate Sentry or similar for error monitoring

## API Reference

### AuthService Methods

```typescript
// Get OTP
authService.getOTP(
  phoneNumber: string,
  countryCode: string = '+91',
  smsType: number = SMS_TYPE.SMS,
  captchaToken?: string,
  isV2Enabled: boolean = false
): Promise<GetOTPResponse>

// Verify OTP
authService.verifyOTP(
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
  }
): Promise<VerifyOTPResponse>

// Resend OTP
authService.resendOTP(
  phoneNumber: string,
  countryCode: string = '+91',
  smsType: number = SMS_TYPE.SMS
): Promise<GetOTPResponse>

// Verify Token
authService.verifyToken(): Promise<boolean>

// Get Current User
authService.getCurrentUser(): Promise<User | null>
```

## Differences from SDK Implementation

This standalone implementation differs from the SDK versions in:

1. **No DOM Manipulation**: Uses React state and components instead of direct DOM manipulation
2. **React Context**: Uses React Context API for state management instead of global variables
3. **Modern Hooks**: Leverages React hooks (useState, useEffect, useRef)
4. **TypeScript**: Fully typed implementation with strict type checking
5. **Extension Support**: Includes chrome.storage support for browser extension

## Support

For issues or questions:
- Check console logs for detailed error messages
- Verify environment variables are set correctly
- Ensure backend API is accessible
- Review network tab for API request/response details

# Register User API Implementation

## Overview
Implemented the `registerUser` API function in pi-lens-web following the same patterns and flow from auth-web-sdk.

## Implementation Details

### 1. **New Types Added** (`src/shared/types/auth.types.ts`)

```typescript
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
```

### 2. **API Endpoints** (Already exist in `src/shared/constants/api.constants.ts`)

```typescript
// User registration endpoints
registerUser: (orgId: string) => `/v1/users/register/${orgId}`,
registerUserSecure: (orgId: string) => `/v1/users/register-secure/${orgId}`,
registerUserV3: (orgId: string) => `v3/users/register/${orgId}`,
registerUserV3Secure: (orgId: string) => `v3/users/register-secure/${orgId}`,
```

### 3. **Register User Function** (`src/shared/services/api.service.ts`)

```typescript
async registerUser(userData: {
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
}): Promise<User>
```

#### Features:
- ✅ Supports multiple API versions (v1, v3)
- ✅ Supports secure endpoints with captcha
- ✅ SMS type configuration (SMS, WhatsApp, Call)
- ✅ Referral code support
- ✅ Cohort ID support
- ✅ Sub-organization ID (defaults to 'SUB-PWPL025')
- ✅ Fallback parameter for v2 enabled
- ✅ Proper error handling and logging

## API Flow

### Complete User Registration Flow:

```
1. User enters phone number
   ↓
2. Call getOTP() → Sends OTP to user
   ↓
3. Check response.newUser flag
   ↓
   ├─ If newUser = true:
   │  └─ Call registerUser() → Register new user
   │
   └─ If newUser = false:
      └─ Skip registration (existing user)
   ↓
4. User enters OTP
   ↓
5. Call verifyOTP() → Login user
   ↓
6. Store tokens and user data
```

## API Request Details

### Endpoint
```
POST https://stage-api.penpencil.co/v1/users/register/{organizationId}?smsType=0
```

### Headers
```
accept: */*
client-id: 5eb393ee95fab7468a79d189
client-type: WEB
content-type: application/json
randomid: <generated-uuid>
x-sdk-version: 0.0.13-alpha.11
```

### Request Body
```json
{
  "mobile": "6576788866",
  "countryCode": "+91",
  "subOrgId": "SUB-PWPL025",
  "firstName": "John",          // Optional
  "lastName": "Doe",            // Optional
  "cohortId": "cohort-id",      // Optional
  "uniqueReferCode": "REF123",  // Optional
  "captchaToken": "token"       // Optional (for secure endpoints)
}
```

### Response
```json
{
  "success": true,
  "data": {
    "_id": "user-id",
    "username": "6576788866",
    "phoneNumber": "6576788866",
    "countryCode": "+91",
    "firstName": "John",
    "organizationId": "5eb393ee95fab7468a79d189",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "message": "User registered successfully"
}
```

## Usage Examples

### Basic Registration
```typescript
import { authService } from '@/shared/services/api.service';

const user = await authService.registerUser({
  phoneNumber: '6576788866',
  countryCode: '+91',
  firstName: 'John',
  subOrgId: 'SUB-PWPL025',
});
```

### With Referral Code
```typescript
const user = await authService.registerUser({
  phoneNumber: '6576788866',
  countryCode: '+91',
  firstName: 'Jane',
  uniqueReferCode: 'REFER123',
  subOrgId: 'SUB-PWPL025',
});
```

### Complete Flow with Error Handling
```typescript
try {
  // Step 1: Get OTP
  const otpResponse = await authService.getOTP(phoneNumber);
  
  if (!otpResponse.success) {
    throw new Error(otpResponse.message);
  }
  
  // Step 2: Register if new user
  if (otpResponse.newUser) {
    const user = await authService.registerUser({
      phoneNumber: phoneNumber,
      countryCode: '+91',
      firstName: firstName,
      subOrgId: 'SUB-PWPL025',
    });
    console.log('User registered:', user);
  }
  
  // Step 3: Verify OTP
  const verifyResponse = await authService.verifyOTP(phoneNumber, otp);
  console.log('Login successful:', verifyResponse.user);
  
} catch (error) {
  console.error('Registration failed:', error);
}
```

## Implementation Matching auth-web-sdk

The implementation follows the exact same patterns as auth-web-sdk:

1. ✅ **Request Structure**: Same request body format with mobile, countryCode, subOrgId
2. ✅ **Endpoint Selection**: Dynamic endpoint selection based on captcha and version
3. ✅ **Query Parameters**: smsType and fallback parameters
4. ✅ **Error Handling**: Try-catch with proper error logging
5. ✅ **Type Safety**: TypeScript interfaces for request and response
6. ✅ **Optional Parameters**: Supports all optional fields (firstName, lastName, cohortId, etc.)
7. ✅ **Public Endpoint**: Correctly marked as public (no auth token required)

## Files Modified

1. **`src/shared/types/auth.types.ts`**
   - Added `RegisterUserRequest` interface
   - Added `RegisterUserResponse` interface

2. **`src/shared/services/api.service.ts`**
   - Added `registerUser()` method to AuthService class
   - Imported new types

3. **`src/shared/services/registerUser.example.tsx`** (NEW)
   - Comprehensive usage examples
   - React component example
   - Complete flow demonstrations

## Testing

To test the implementation:

```typescript
// In browser console or test file
import { authService } from '@/shared/services/api.service';

// Test registration
const result = await authService.registerUser({
  phoneNumber: '6576788866',
  countryCode: '+91',
  firstName: 'Test User',
  subOrgId: 'SUB-PWPL025',
});

console.log('Registration result:', result);
```

## Next Steps

The `registerUser` function is now ready to be integrated into your login/registration flow. You can:

1. Call it after `getOTP()` when `newUser` flag is true
2. Use it in your registration form/component
3. Combine it with `verifyOTP()` for complete authentication flow

See `registerUser.example.tsx` for detailed usage examples!

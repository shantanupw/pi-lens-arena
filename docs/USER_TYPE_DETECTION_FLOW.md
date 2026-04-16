# User Type Detection Flow - Implementation Summary

## Overview
This document explains the three-type user detection flow implemented for Pi Lens authentication system based on the new API response structure from the OTP verification endpoint.

## API Response Structure
The POST API for OTP verification now returns user data with the following structure:
```json
{
  "success": true,
  "data": {
    "jti": "",
    "access_token": "...",
    "refresh_token": "...",
    "expires_in": 1765475047818,
    "tokenId": "...",
    "user": {
      "status": "Active",
      "id": "6569867c92fc838dc23814ff",
      "firstName": "Nirmal",
      "email": "nirmal.bohra+2@pw.live",
      "address": {
        "city": "Arwal",
        "state": "Bihar"
      },
      // ... other user fields
    }
  }
}
```

## Three User Types

### 1. **NEW User**
- **Detection**: `!firstName && !hasOnboardingData`
- **Flow**: 
  1. OTP verification saves user to storage
  2. Shows **NameStep.tsx** to collect user's name
  3. Proceeds to full onboarding flow (all steps)
- **Navigation**: `/onboarding` (starts from step 1)

### 2. **PW EXISTING User**
- **Detection**: `firstName && !hasOnboardingData`
- **Flow**:
  1. OTP verification saves user with `firstName` to storage
  2. Skips name entry step
  3. Shows **pw-welcome screen** with user's firstName for 5 seconds
  4. Automatically redirects to onboarding step 2 (class/exam selection)
- **Navigation**: `/pw-welcome` → `/onboarding?skipName=true`

### 3. **EXISTING User**
- **Detection**: `firstName && hasOnboardingData`
- **Flow**:
  1. OTP verification saves complete user data
  2. No onboarding screens shown
  3. Direct redirect to landing page
- **Navigation**: `/` (home/landing page)

## Implementation Details

### Files Modified

#### 1. `src/shared/services/api.service.ts`
**Function**: `checkOnboardingStatus()`
- Changed to check `user.firstName` instead of `user.name`
- User saved to storage during OTP verification contains `firstName` field
- Onboarding data checked via API call to `/pi-lens-service/on-boarding`
- Returns `OnboardingStatus` with user type determination

```typescript
// User type determination logic
if (!hasFirstName && !hasOnboardingData) {
  userType = 'new';
} else if (hasFirstName && !hasOnboardingData) {
  userType = 'pw-existing';
  shouldSkipNameStep = true;
} else {
  userType = 'existing';
}
```

#### 2. `src/app/pages/loginnew/context/LoginContext.tsx`
**Function**: `handleVerifyOtp()`
- Existing flow already implemented
- After OTP verification, user data is saved via `setUser(response.data.user)`
- Calls `checkOnboardingStatus()` to determine user type
- Routes based on user type:
  - `new` → `/onboarding`
  - `pw-existing` → `/pw-welcome`
  - `existing` → `/` (home)

#### 3. `src/app/pages/pw-welcome/index.tsx`
- Updated to display `user.firstName` (with fallback to `user.name`)
- Shows welcome message for 5 seconds
- Redirects to `/onboarding?skipName=true` after timeout

## Data Flow

```
1. User enters phone number
   ↓
2. Get OTP API called
   ↓
3. User enters OTP
   ↓
4. Verify OTP API called (POST)
   ↓
5. Response includes user data with firstName field
   ↓
6. User saved to storage with firstName
   ↓
7. checkOnboardingStatus() checks:
   - firstName from stored user
   - onboarding data from API
   ↓
8. User type determined → Navigation
```

## Onboarding API Response

### Success (Has onboarding data)
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "_id": "...",
    "userId": "...",
    "board": "CBSE",
    "classes": ["11", "12"],
    "exams": ["JEE"],
    "status": "Active",
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

### No Onboarding Data (400 error)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "no onboarding details"
}
```

## Key Features

1. **Automatic User Detection**: No manual selection needed
2. **Storage-Based**: User data persisted in localStorage/chrome.storage
3. **API-Driven**: Onboarding status checked via API
4. **Fallback Logic**: If API fails, uses firstName as fallback indicator
5. **Comprehensive Logging**: Detailed console logs for debugging

## Testing Scenarios

### Test Case 1: NEW User
1. Register with new phone number
2. Verify OTP (API returns user without firstName)
3. Expected: Show name entry screen → Full onboarding

### Test Case 2: PW EXISTING User
1. Login with PW phone number (has account on PW platform)
2. Verify OTP (API returns user with firstName)
3. Onboarding API returns 400 (no onboarding details)
4. Expected: Show welcome screen → Onboarding from step 2

### Test Case 3: EXISTING User
1. Login with existing Pi Lens phone number
2. Verify OTP (API returns user with firstName)
3. Onboarding API returns data
4. Expected: Direct to landing page

## Console Logs for Debugging

The implementation includes extensive console logging:
- `🔍 Checking onboarding status...`
- `📊 Onboarding API response`
- `👤 User data` with firstName check
- `✅ User Type: [TYPE]` with navigation destination
- `⚠️ Fallback user check` for error scenarios

## Notes

- The `firstName` field is the primary indicator from OTP response
- Onboarding completion checked via separate API call
- Welcome screen timeout is 5 seconds
- All user types properly handle authentication token storage
- Name step can be bypassed using `shouldSkipNameStep` flag

# Three-Case Authentication Flow Implementation

## Overview

This document describes the implementation of the three-case authentication flow for Pi Lens, which handles:
1. **New users** - Complete registration and onboarding
2. **Existing users** - Users with full Pi-Lens profile
3. **PW existing users** - PhysicsWallah users who are new to Pi Lens

## Implementation Summary

### Files Modified

1. **`src/app/pages/loginnew/context/LoginContext.tsx`**
   - Updated `handleVerifyOtp()` to route PW existing users to welcome screen
   - Changed route from `/onboarding?skipName=true` to `/pw-welcome`

2. **`src/app/routes/RouteList.tsx`**
   - Added new route: `/pw-welcome` for PW user welcome screen

### Files Created

1. **`src/app/pages/pw-welcome/index.tsx`**
   - New component displaying welcome message for PW existing users
   - Shows "Welcome back, {name}" message
   - Auto-redirects to onboarding step 2 after 5 seconds

## User Flow Details

### Case 1: New User
**Conditions:** No name in profile AND no Pi-Lens onboarding data

**Flow:**
```
Login → OTP Verification → checkOnboardingStatus() 
  → userType: 'new'
  → Navigate to /onboarding (starts at step 1: Name)
```

**User sees:**
- Name input screen (Step 1)
- Class selection (Step 2)
- Goals selection (Step 3)

### Case 2: Existing User
**Conditions:** Has name in profile AND has Pi-Lens onboarding data

**Flow:**
```
Login → OTP Verification → checkOnboardingStatus() 
  → userType: 'existing'
  → Navigate to / (homepage)
```

**User sees:**
- Direct redirect to homepage/dashboard
- No onboarding screens

### Case 3: PW Existing User (NEW IMPLEMENTATION)
**Conditions:** Has name in profile BUT no Pi-Lens onboarding data

**Flow:**
```
Login → OTP Verification → checkOnboardingStatus() 
  → userType: 'pw-existing'
  → Navigate to /pw-welcome
  → [5 second delay with welcome screen]
  → Auto-navigate to /onboarding?skipName=true (starts at step 2: Class)
```

**User sees:**
1. Welcome screen with their name (5 seconds)
2. Class selection (Step 2) - name step is skipped
3. Goals selection (Step 3)

## API Integration

### Onboarding Status Check
**Endpoint:** `GET /pi-lens/on-boarding`

**Response determines user type:**
```typescript
{
  userType: 'new' | 'existing' | 'pw-existing',
  hasName: boolean,
  hasOnboardingData: boolean,
  shouldSkipNameStep: boolean,
  onboardingData?: OnboardingData
}
```

## Component Details

### PWUserWelcome Component

**Location:** `src/app/pages/pw-welcome/index.tsx`

**Features:**
- Fetches user data from storage
- Displays personalized welcome message
- Uses Pi Lens branding (logo, colors)
- Animated loading dots for visual feedback
- Auto-redirect timer (5 seconds)
- Error handling with immediate redirect fallback

**Styling:**
- Background: `#0B0B0F` (dark theme)
- Logo: Blue gradient (blue-400 to blue-600)
- Avatar: Yellow/orange gradient placeholder
- Animations: Pulsing dots with staggered delay

**Code Structure:**
```tsx
- useEffect hook for loading and redirect timer
- Loading state while fetching user data
- Error handling redirects immediately
- Cleanup function for timer on unmount
```

## Testing Scenarios

### Test Case 1: New User Registration
1. Use unregistered phone number
2. `get-otp` fails → register API called
3. Verify OTP
4. Should navigate to `/onboarding` (step 1)
5. Complete all 3 steps (Name, Class, Goals)

### Test Case 2: Existing Pi-Lens User
1. Use phone number with complete Pi-Lens profile
2. Verify OTP
3. API returns onboarding data
4. Should navigate to `/` (homepage)

### Test Case 3: PW Existing User (New Implementation)
1. Use phone number with name but no Pi-Lens data
2. Verify OTP
3. API returns 404 for onboarding data but user has name
4. Should navigate to `/pw-welcome`
5. Wait 5 seconds to see welcome screen
6. Auto-redirect to `/onboarding?skipName=true`
7. Complete steps 2-3 (Class, Goals)

## Configuration

### Timer Duration
The welcome screen displays for **5 seconds** (5000ms).

To change the duration, modify the timeout in `PWUserWelcome` component:
```tsx
setTimeout(() => {
  navigate('/onboarding?skipName=true');
}, 5000); // Change this value
```

### Welcome Screen Customization

**Logo:** 
- Circle with π symbol
- Colors: blue-400 to blue-600 gradient

**Avatar:**
- Default emoji: 👤
- Can be replaced with actual user avatar if available

**Message:**
- Primary: "Welcome back, {user.name}"
- Secondary: "You are just a few steps away to start using Pi Lens"

## Error Handling

### PWUserWelcome Component
- If user data fails to load: Immediately redirect to onboarding
- If navigation fails: Console error logged
- Timer cleanup on component unmount

### LoginContext
- If `checkOnboardingStatus()` API fails: Defaults to 'pw-existing' if user has name, 'new' otherwise
- Maintains existing error handling for OTP verification

## Future Enhancements

1. **Add skip button** on welcome screen for impatient users
2. **Animate countdown** to show remaining time
3. **Fetch user avatar** from PhysicsWallah profile
4. **Add analytics** to track PW user conversions
5. **A/B test** different welcome messages
6. **Personalize message** based on user's PW activity

## Related Documentation

- `docs/THREE_CASE_AUTH_FLOW.md` - Original specification
- `docs/IMPLEMENTATION_SUMMARY_THREE_CASE.md` - API details
- `src/shared/services/api.service.ts` - `checkOnboardingStatus()` method
- `src/app/pages/onboarding/index.tsx` - Onboarding flow with skip logic

# Three-Case Authentication Flow

## Overview

The authentication system now supports three distinct user types with different onboarding experiences:

1. **New User** - Fresh login with no existing data
2. **Existing User** - Full Pi-Lens profile complete with all onboarding done
3. **PW Existing User** - PhysicsWallah user with name but no Pi-Lens onboarding data

## API Integration

### Onboarding Status Check

**Endpoint:** `GET /pi-lens/on-boarding`

**Headers:**
- `Authorization: Bearer {access_token}`
- `Content-Type: application/json`
- `client-type: WEB`

**Success Response:**
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "_id": "692428df34cc7c4ae74dba4e",
    "status": "Active",
    "userId": "68de194eac816795a87a29a7",
    "__v": 0,
    "board": "CBSE",
    "classes": ["11"],
    "createdAt": "2025-11-24T09:43:59.618Z",
    "exams": ["IIT-JEE"],
    "updatedAt": "2025-11-24T09:43:59.618Z"
  }
}
```

**Not Found Response (New/PW User):**
```json
{
  "success": false,
  "statusCode": 404,
  "message": "Onboarding data not found"
}
```

## User Type Determination Logic

The system determines user type based on two data points:
- **Has Name**: User profile contains a name field
- **Has Onboarding Data**: Pi-Lens onboarding API returns data

| Has Name | Has Onboarding Data | User Type | Action |
|----------|---------------------|-----------|---------|
| ❌ | ❌ | New | Start onboarding from step 1 (Name) |
| ✅ | ❌ | PW Existing | Skip step 1, start from step 2 (Class) |
| ✅ | ✅ | Existing | Skip onboarding, go to home |

## Implementation Details

### 1. AuthService.checkOnboardingStatus()

Located in: `src/shared/services/api.service.ts`

```typescript
async checkOnboardingStatus(): Promise<OnboardingStatus> {
  try {
    // Call /pi-lens/on-boarding API
    const response = await makeRequest<OnboardingDataResponse>(
      API_URLS.getOnboardingData,
      { method: 'GET' },
      false // requires auth token
    );

    const hasOnboardingData = response.success && response.data != null;
    const user = await this.getCurrentUser();
    const hasName = Boolean(user?.name);

    // Determine user type
    let userType: UserType;
    let shouldSkipNameStep = false;

    if (!hasName && !hasOnboardingData) {
      userType = 'new';
    } else if (hasName && !hasOnboardingData) {
      userType = 'pw-existing';
      shouldSkipNameStep = true;
    } else {
      userType = 'existing';
    }

    return {
      userType,
      hasName,
      hasOnboardingData,
      onboardingData: response.data,
      shouldSkipNameStep,
    };
  } catch (error) {
    // Fallback logic if API fails
    const user = await this.getCurrentUser();
    const hasName = Boolean(user?.name);
    
    return {
      userType: hasName ? 'pw-existing' : 'new',
      hasName,
      hasOnboardingData: false,
      shouldSkipNameStep: hasName,
    };
  }
}
```

### 2. LoginContext OTP Verification

Located in: `src/app/pages/loginnew/context/LoginContext.tsx`

After successful OTP verification:

```typescript
if (response.access_token) {
  console.log('OTP verified successfully');
  setFailedOtpAttempts(0);
  
  // Check onboarding status via API
  const onboardingStatus = await authService.checkOnboardingStatus();
  console.log('Onboarding status:', onboardingStatus);
  
  if (onboardingStatus.userType === 'existing') {
    // Existing user with full profile - redirect to home
    window.location.href = '/';
  } else if (onboardingStatus.userType === 'pw-existing') {
    // PW existing user - redirect to onboarding but skip name step
    window.location.href = '/onboarding?skipName=true';
  } else {
    // New user - redirect to onboarding from step 1
    window.location.href = '/onboarding';
  }
}
```

### 3. Onboarding Context Updates

Located in: `src/app/pages/onboarding/context/OnboardingContext.tsx`

**Props:**
```typescript
interface OnboardingProviderProps {
  children: ReactNode;
  skipNameStep?: boolean;  // NEW
  initialName?: string;     // NEW
}
```

**Behavior:**
- If `skipNameStep=true`, starts at step 2 (ClassStep)
- Pre-fills `name` state with `initialName` for PW users
- `handlePrevious()` respects minimum step (won't go below step 2 for PW users)

### 4. Onboarding Page URL Parameters

Located in: `src/app/pages/onboarding/index.tsx`

**URL Pattern:**
- New User: `/onboarding`
- PW Existing User: `/onboarding?skipName=true`

**Initialization Logic:**
```typescript
useEffect(() => {
  const shouldSkipName = searchParams.get('skipName') === 'true';
  
  if (shouldSkipName) {
    // Get user name from storage for PW existing users
    const user = await getUser();
    if (user?.name) {
      setInitialName(user.name);
      setSkipNameStep(true);
    }
  }
  
  setIsLoading(false);
}, [searchParams]);
```

## User Flow Diagrams

### Case 1: New User
```
┌─────────────┐
│  Login OTP  │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ checkOnboardingStatus│
│ - No name           │
│ - No onboarding data│
└──────┬──────────────┘
       │
       ▼
┌─────────────────┐
│ /onboarding     │
│ Start: Step 1   │
│ (Name Input)    │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ Step 2: Class   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ Step 3: Goals   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  Redirect to /  │
└─────────────────┘
```

### Case 2: PW Existing User
```
┌─────────────┐
│  Login OTP  │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ checkOnboardingStatus│
│ - Has name ✓        │
│ - No onboarding data│
└──────┬──────────────┘
       │
       ▼
┌──────────────────────┐
│ /onboarding?skipName │
│ Start: Step 2        │
│ (Name pre-filled)    │
│ SKIP Step 1          │
└──────┬───────────────┘
       │
       ▼
┌─────────────────┐
│ Step 2: Class   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ Step 3: Goals   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  Redirect to /  │
└─────────────────┘
```

### Case 3: Existing User
```
┌─────────────┐
│  Login OTP  │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ checkOnboardingStatus│
│ - Has name ✓        │
│ - Has onboarding ✓  │
└──────┬──────────────┘
       │
       ▼
┌─────────────────┐
│  Redirect to /  │
│  (Skip all)     │
└─────────────────┘
```

## TypeScript Types

### OnboardingData
```typescript
interface OnboardingData {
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
```

### OnboardingStatus
```typescript
interface OnboardingStatus {
  userType: 'new' | 'existing' | 'pw-existing';
  hasName: boolean;
  hasOnboardingData: boolean;
  onboardingData?: OnboardingData;
  shouldSkipNameStep: boolean;
}
```

## Testing Scenarios

### Test Case 1: New User Registration
1. Clear all storage (localStorage + chrome.storage)
2. Login with new phone number
3. Verify redirects to `/onboarding`
4. Verify starts at Step 1 (Name)
5. Complete all 3 steps
6. Verify profile saved with name, class, goals

### Test Case 2: PW Existing User
1. Mock user with name but no Pi-Lens onboarding data
2. Mock API to return 404 for `/pi-lens/on-boarding`
3. Login with credentials
4. Verify redirects to `/onboarding?skipName=true`
5. Verify starts at Step 2 (Class)
6. Verify name is pre-filled from user profile
7. Verify "Previous" button doesn't go to Step 1
8. Complete Steps 2 & 3
9. Verify profile updated with class and goals

### Test Case 3: Existing User
1. Mock user with complete profile
2. Mock API to return full onboarding data
3. Login with credentials
4. Verify redirects directly to `/`
5. Verify onboarding is completely skipped

### Test Case 4: API Failure Fallback
1. Mock `/pi-lens/on-boarding` to fail (500 error)
2. Login with user that has name
3. Verify fallback logic treats as PW existing user
4. Verify redirects to `/onboarding?skipName=true`

## Error Handling

### API Failure
If `/pi-lens/on-boarding` fails:
- Checks user.name as fallback
- Treats as `pw-existing` if name exists, `new` otherwise
- Logs error but doesn't block user flow

### Missing User Profile
If `getCurrentUser()` fails after OTP:
- Defaults to `new` user type
- Starts onboarding from Step 1
- User can proceed normally

## Console Logging

For debugging, check console logs:
```
OTP verified successfully
User: { ... }
Onboarding status: {
  userType: 'pw-existing',
  hasName: true,
  hasOnboardingData: false,
  shouldSkipNameStep: true
}
PW existing user, redirecting to onboarding (skip name step)
```

## API Constants Reference

```typescript
export const API_URLS = {
  // ... other endpoints
  getOnboardingData: '/pi-lens/on-boarding',
} as const;
```

## Storage Keys

No new storage keys added. Uses existing:
- `user` - Contains user profile with name field
- `token` - Access token for authenticated requests

## Related Files

**Core Implementation:**
- `src/shared/constants/api.constants.ts` - API endpoint definition
- `src/shared/types/auth.types.ts` - TypeScript interfaces
- `src/shared/services/api.service.ts` - checkOnboardingStatus method
- `src/app/pages/loginnew/context/LoginContext.tsx` - Post-OTP routing logic

**Onboarding:**
- `src/app/pages/onboarding/index.tsx` - URL param handling
- `src/app/pages/onboarding/context/OnboardingContext.tsx` - Skip logic
- `src/app/pages/onboarding/components/NameStep.tsx` - Step 1 (can be skipped)
- `src/app/pages/onboarding/components/ClassStep.tsx` - Step 2 (starting point for PW users)
- `src/app/pages/onboarding/components/GoalsStep.tsx` - Step 3 (final step)

## Migration Notes

**Breaking Changes:** None - backward compatible

**New Features:**
- Three distinct user types with optimized flows
- PW existing users skip redundant name input
- Existing users bypass onboarding entirely
- API-driven user type determination

**Deployment Checklist:**
1. Ensure `/pi-lens/on-boarding` endpoint is deployed
2. Verify API returns correct response structure
3. Test all three user type scenarios
4. Monitor console logs for unexpected behaviors
5. Check analytics for onboarding completion rates

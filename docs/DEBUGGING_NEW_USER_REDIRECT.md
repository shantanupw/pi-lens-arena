# Debugging New User Redirect Issue

## Problem
New users are not being redirected to the onboarding page after successful OTP verification.

## Added Logging

### 1. API Service (`src/shared/services/api.service.ts`)
The `checkOnboardingStatus()` method now logs:
- 🔍 When check starts
- 📊 API response details
- 👤 User data (hasName, userName, userId)
- ✅ Determined user type with explanation
- ❌ Any errors
- ⚠️ Fallback logic if API fails

### 2. LoginContext (`src/app/pages/loginnew/context/LoginContext.tsx`)
The `handleVerifyOtp()` method now logs:
- ✅ OTP verification success
- 👤 User from OTP response
- 🔄 Starting onboarding status check
- 📋 Onboarding status result details
- 🏠/👋/🆕 User type detection
- 🚀 Navigation path

### 3. Platform Utils (`src/shared/utils/platform.utils.ts`)
The `getNavigationHandler()` now logs:
- 🧭 Navigation function called with path
- 🌐 Platform type detected
- 📦/🌐 Actual navigation action

## How to Debug

### Step 1: Open Browser DevTools Console
1. Open your browser
2. Press F12 or Right-click → Inspect
3. Go to Console tab
4. Clear console (trash icon)

### Step 2: Test New User Flow
1. Use an unregistered phone number
2. Enter phone + country code
3. Click "Get OTP"
4. Enter the OTP you receive
5. Click "Verify"

### Step 3: Watch Console Logs

**Expected Flow for NEW USER:**

```
1. OTP Verification:
   ✅ OTP verified successfully
   👤 User from OTP response: {...}

2. Onboarding Check Start:
   🔄 Starting onboarding status check...
   🔍 Checking onboarding status...

3. API Response:
   📊 Onboarding API response: { success: false, hasData: false }

4. User Data Check:
   👤 User data: { hasName: false, userName: undefined, userId: "..." }

5. User Type Determination:
   ✅ User Type: NEW (no name, no onboarding data)

6. Status Result:
   📋 Onboarding status result: {
     userType: 'new',
     hasName: false,
     hasOnboardingData: false,
     shouldSkipNameStep: false
   }

7. Navigation Decision:
   🧭 Navigation handler ready
   🆕 NEW user detected → Redirecting to onboarding (step 1)
   🚀 Navigating to: /onboarding

8. Navigation Execution:
   🧭 getNavigationHandler.navigate called with path: /onboarding
   🌐 Platform type: web
   🌐 Web mode - navigating to: /onboarding
```

### Step 4: Identify the Issue

**Check these points in order:**

#### Point 1: Is OTP verified?
Look for: `✅ OTP verified successfully`
- ❌ If missing: OTP verification failed
- ✅ If present: Continue to Point 2

#### Point 2: Is onboarding status checked?
Look for: `🔄 Starting onboarding status check...`
- ❌ If missing: Code execution stopped before status check
- ✅ If present: Continue to Point 3

#### Point 3: What does API return?
Look for: `📊 Onboarding API response:`
- If `success: true, hasData: true` → User is EXISTING (shouldn't be NEW)
- If `success: false, hasData: false` → Correct for NEW user
- If error shown → API call failed

#### Point 4: What is user name status?
Look for: `👤 User data:`
- If `hasName: true` → User has name (would be PW-EXISTING, not NEW)
- If `hasName: false` → Correct for NEW user

#### Point 5: What user type is determined?
Look for: `✅ User Type:`
- Should see: `NEW (no name, no onboarding data)`
- If different: Logic error in user type determination

#### Point 6: Is navigation called?
Look for: `🚀 Navigating to:`
- ❌ If missing: Navigation not being called
- ✅ If present: Check actual path

#### Point 7: Does navigation execute?
Look for: `🧭 getNavigationHandler.navigate called`
- ❌ If missing: Navigation function not executed
- ✅ If present: Check if window.location.href changed

## Common Issues & Solutions

### Issue 1: User Type is 'pw-existing' instead of 'new'
**Cause:** User object has a name field populated during registration

**Debug:**
- Check: `👤 User data: { hasName: true, userName: "..." }`
- Check API response to see if name is being set during registration

**Solution:** 
- Register API should NOT include name field for truly new users
- Or modify logic to check additional field beyond just name

### Issue 2: Navigation function called but page doesn't change
**Cause:** window.location.href assignment not working

**Debug:**
- Check: All logs appear including `🧭 getNavigationHandler.navigate called`
- Check: Network tab shows no new page load

**Solution:**
- Check if there's an error thrown after navigation.navigate()
- Check browser console for JavaScript errors
- Try using React Router's useNavigate instead

### Issue 3: Code stops after OTP verification
**Cause:** Unhandled error or early return

**Debug:**
- Check: Last log before stopping
- Check browser console for errors

**Solution:**
- Add try-catch around onboarding status check
- Check if `effectiveConfig.onSuccess` is defined (would cause early return)

### Issue 4: API returns wrong data
**Cause:** Backend issue or wrong user state

**Debug:**
- Check: `📊 Onboarding API response`
- Check: Network tab for actual API response

**Solution:**
- Verify API endpoint is correct
- Check auth token is valid
- Check user ID is correct

## Testing Different User Types

### Test Case 1: New User
- Phone: Never registered before
- Expected: `userType: 'new'` → `/onboarding`

### Test Case 2: Existing User
- Phone: Has complete Pi-Lens profile
- Expected: `userType: 'existing'` → `/`

### Test Case 3: PW Existing User  
- Phone: Has PhysicsWallah account with name
- Expected: `userType: 'pw-existing'` → `/pw-welcome`

## Next Steps After Finding Issue

Once you identify where the flow stops or goes wrong, please share:
1. The last log message you see
2. Any error messages in console
3. Which test case you're running
4. Screenshots if possible

This will help pinpoint the exact issue and fix it quickly!

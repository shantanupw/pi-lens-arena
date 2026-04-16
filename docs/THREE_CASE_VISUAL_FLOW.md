# Visual Flow Diagram: Three-Case Authentication

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          USER LOGIN                                  │
│                    (Phone + Country Code)                            │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
                   ┌──────────────┐
                   │   GET OTP    │
                   └──────┬───────┘
                          │
              ┌───────────┴───────────┐
              │                       │
         ✅ Success              ❌ Fails (newUser=true)
              │                       │
              ▼                       ▼
      ┌─────────────┐        ┌──────────────┐
      │  SHOW OTP   │        │ REGISTER API │
      │   SCREEN    │        │  (New User)  │
      └──────┬──────┘        └──────┬───────┘
             │                      │
             │                      ▼
             │              ┌──────────────┐
             │              │  SHOW OTP    │
             │              │   SCREEN     │
             │              └──────┬───────┘
             │                     │
             └─────────────────────┘
                          │
                          ▼
                  ┌───────────────┐
                  │  VERIFY OTP   │
                  └───────┬───────┘
                          │
                    ✅ Success
                          │
                          ▼
              ┌──────────────────────┐
              │ checkOnboardingStatus│
              │ API: /pi-lens/       │
              │      on-boarding     │
              └──────────┬───────────┘
                         │
          ┌──────────────┼──────────────┐
          │              │              │
          ▼              ▼              ▼
    ┌─────────┐    ┌─────────┐    ┌─────────┐
    │  CASE 1 │    │  CASE 2 │    │  CASE 3 │
    │   NEW   │    │EXISTING │    │PW EXIST │
    └────┬────┘    └────┬────┘    └────┬────┘
         │              │              │
         ▼              ▼              ▼
```

---

## Case 1: New User (Fresh Registration)

```
┌───────────────────────────────────────────────────────────┐
│ CASE 1: NEW USER                                          │
├───────────────────────────────────────────────────────────┤
│ Conditions:                                               │
│ • No name in user profile                                 │
│ • No Pi-Lens onboarding data (404 from API)              │
└───────────────────────────────────────────────────────────┘
                          │
                          ▼
              ┌──────────────────────┐
              │  Navigate to:        │
              │  /onboarding         │
              └──────────┬───────────┘
                         │
            ┌────────────┼────────────┐
            │            │            │
            ▼            ▼            ▼
     ┌──────────┐ ┌──────────┐ ┌──────────┐
     │  STEP 1  │→│  STEP 2  │→│  STEP 3  │
     │  NAME    │ │  CLASS   │ │  GOALS   │
     └──────────┘ └──────────┘ └────┬─────┘
                                     │
                                     ▼
                            ┌────────────────┐
                            │  SAVE PROFILE  │
                            │  API CALL      │
                            └────────┬───────┘
                                     │
                                     ▼
                            ┌────────────────┐
                            │   REDIRECT TO  │
                            │   HOMEPAGE     │
                            └────────────────┘
```

---

## Case 2: Existing User (Full Profile)

```
┌───────────────────────────────────────────────────────────┐
│ CASE 2: EXISTING USER                                     │
├───────────────────────────────────────────────────────────┤
│ Conditions:                                               │
│ • Has name in user profile                                │
│ • Has Pi-Lens onboarding data (200 from API)             │
└───────────────────────────────────────────────────────────┘
                          │
                          ▼
              ┌──────────────────────┐
              │  Navigate to:        │
              │  / (homepage)        │
              └──────────┬───────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │   DASHBOARD/HOME     │
              │   (Skip onboarding)  │
              └──────────────────────┘
```

---

## Case 3: PW Existing User (NEW IMPLEMENTATION)

```
┌───────────────────────────────────────────────────────────┐
│ CASE 3: PW EXISTING USER                                  │
├───────────────────────────────────────────────────────────┤
│ Conditions:                                               │
│ • Has name in user profile (from PW)                      │
│ • No Pi-Lens onboarding data (404 from API)              │
└───────────────────────────────────────────────────────────┘
                          │
                          ▼
              ┌──────────────────────┐
              │  Navigate to:        │
              │  /pw-welcome         │
              └──────────┬───────────┘
                         │
                         ▼
    ┌────────────────────────────────────────────┐
    │  PW USER WELCOME SCREEN                    │
    │  ┌──────────────────────────────────────┐  │
    │  │         [Pi Lens Logo]               │  │
    │  │                                      │  │
    │  │           [User Avatar]              │  │
    │  │                                      │  │
    │  │    Welcome back, {UserName}!        │  │
    │  │                                      │  │
    │  │   You are just a few steps away     │  │
    │  │   to start using Pi Lens            │  │
    │  │                                      │  │
    │  │         • • • (loading dots)         │  │
    │  └──────────────────────────────────────┘  │
    │                                            │
    │  ⏱️  Display Duration: 5 seconds           │
    └────────────────────┬───────────────────────┘
                         │
                   (Auto-redirect)
                         │
                         ▼
              ┌──────────────────────┐
              │  Navigate to:        │
              │  /onboarding         │
              │  ?skipName=true      │
              └──────────┬───────────┘
                         │
                         │
            ┌────────────┴────────────┐
            │                         │
            ▼                         ▼
     ┌──────────┐             ┌──────────┐
     │  STEP 1  │             │  STEP 2  │
     │  NAME    │   SKIPPED   │  CLASS   │
     │  (Pre-   │────────────→│ (START   │
     │  filled) │             │  HERE)   │
     └──────────┘             └────┬─────┘
                                   │
                                   ▼
                            ┌──────────┐
                            │  STEP 3  │
                            │  GOALS   │
                            └────┬─────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │  SAVE PROFILE  │
                        │  API CALL      │
                        └────────┬───────┘
                                 │
                                 ▼
                        ┌────────────────┐
                        │   REDIRECT TO  │
                        │   HOMEPAGE     │
                        └────────────────┘
```

---

## Decision Tree

```
                        OTP Verified
                             │
                             ▼
                  checkOnboardingStatus()
                             │
                 ┌───────────┴───────────┐
                 │                       │
            Has Name?              Has Name?
                NO                      YES
                 │                       │
                 ▼                       ▼
          Has Onboarding?         Has Onboarding?
                 │                       │
          ┌──────┴──────┐         ┌──────┴──────┐
          NO           YES         NO           YES
          │             │          │             │
          ▼             ▼          ▼             ▼
     ┌────────┐    ┌────────┐ ┌─────────┐  ┌─────────┐
     │ CASE 1 │    │ ERROR  │ │ CASE 3  │  │ CASE 2  │
     │  NEW   │    │ STATE  │ │PW EXIST │  │EXISTING │
     └────────┘    └────────┘ └─────────┘  └─────────┘
         │                         │             │
         ▼                         ▼             ▼
   /onboarding              /pw-welcome      / (home)
  (Full flow)           (5s → onboarding  (Skip all)
                         step 2 only)
```

---

## API Response Examples

### Case 1 & 3: No Onboarding Data (404)
```json
{
  "success": false,
  "statusCode": 404,
  "message": "Onboarding data not found"
}
```

**User Check:**
- Has `name` field? → **CASE 3** (PW Existing)
- No `name` field? → **CASE 1** (New User)

### Case 2: Has Onboarding Data (200)
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "_id": "692428df34cc7c4ae74dba4e",
    "status": "Active",
    "userId": "68de194eac816795a87a29a7",
    "board": "CBSE",
    "classes": ["11"],
    "exams": ["IIT-JEE"],
    "createdAt": "2025-11-24T09:43:59.618Z",
    "updatedAt": "2025-11-24T09:43:59.618Z"
  }
}
```

**Result:** → **CASE 2** (Existing User) → Direct to homepage

---

## Timeline View: PW Existing User (Case 3)

```
Time: 0s
┌─────────────────────────┐
│   OTP Verification      │
│      Complete ✓         │
└─────────────────────────┘
            │
            ▼
Time: 0.5s
┌─────────────────────────┐
│ Check Onboarding Status │
│   API Call in progress  │
└─────────────────────────┘
            │
            ▼
Time: 1s
┌─────────────────────────┐
│  API Response: 404      │
│  User has name: ✓       │
│  → PW Existing User     │
└─────────────────────────┘
            │
            ▼
Time: 1.5s
┌─────────────────────────┐
│  Navigate to:           │
│  /pw-welcome            │
└─────────────────────────┘
            │
            ▼
Time: 2s - 7s
┌─────────────────────────┐
│  ╔════════════════════╗ │
│  ║  Welcome Screen    ║ │
│  ║                    ║ │
│  ║  Welcome back,     ║ │
│  ║  Shivali!          ║ │
│  ║                    ║ │
│  ║  You are just a    ║ │
│  ║  few steps away... ║ │
│  ╚════════════════════╝ │
│                         │
│  [Show for 5 seconds]   │
└─────────────────────────┘
            │
            ▼
Time: 7s
┌─────────────────────────┐
│  Auto-redirect to:      │
│  /onboarding            │
│  ?skipName=true         │
└─────────────────────────┘
            │
            ▼
Time: 7.5s onwards
┌─────────────────────────┐
│  Onboarding Step 2      │
│  (Class Selection)      │
│  Name pre-filled: ✓     │
└─────────────────────────┘
```

---

## Component Interaction Diagram

```
┌──────────────────────────────────────────────────────────┐
│                    LoginContext                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  handleVerifyOtp()                                 │  │
│  │    │                                               │  │
│  │    └─→ authService.checkOnboardingStatus()        │  │
│  │           │                                        │  │
│  │           └─→ Determine userType                  │  │
│  │                  │                                 │  │
│  │                  └─→ if 'pw-existing':            │  │
│  │                       navigate('/pw-welcome')     │  │
│  └────────────────────────────────────────────────────┘  │
└───────────────────────┬──────────────────────────────────┘
                        │
                        ▼
┌──────────────────────────────────────────────────────────┐
│                   PWUserWelcome                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  useEffect()                                       │  │
│  │    │                                               │  │
│  │    ├─→ getUser() from storage                     │  │
│  │    │                                               │  │
│  │    └─→ setTimeout(5000ms)                         │  │
│  │           │                                        │  │
│  │           └─→ navigate('/onboarding?skipName=...) │  │
│  └────────────────────────────────────────────────────┘  │
└───────────────────────┬──────────────────────────────────┘
                        │
                        ▼
┌──────────────────────────────────────────────────────────┐
│                   Onboarding                             │
│  ┌────────────────────────────────────────────────────┐  │
│  │  useEffect()                                       │  │
│  │    │                                               │  │
│  │    └─→ searchParams.get('skipName') === 'true'    │  │
│  │           │                                        │  │
│  │           └─→ setSkipNameStep(true)               │  │
│  │                                                    │  │
│  │  OnboardingProvider                               │  │
│  │    │                                               │  │
│  │    ├─→ currentStep = 2 (if skipName)              │  │
│  │    └─→ name = initialName (pre-filled)            │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

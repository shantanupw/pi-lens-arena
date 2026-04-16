# Three-Case Authentication Flow - Visual Guide

## Complete User Journey Flowchart

```
                                    ┌─────────────────┐
                                    │  User Opens App │
                                    └────────┬────────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │  Landing Page   │
                                    │  Click "Login"  │
                                    └────────┬────────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │ Enter Phone No. │
                                    │ Click "Get OTP" │
                                    └────────┬────────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │  Enter 4-Digit  │
                                    │      OTP        │
                                    └────────┬────────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │  Verify OTP     │
                                    │  Success ✓      │
                                    └────────┬────────┘
                                             │
                        ┌────────────────────┼────────────────────┐
                        │                    │                    │
                        ▼                    ▼                    ▼
              ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
              │ GET /pi-lens/    │  │ GET /pi-lens/    │  │ GET /pi-lens/    │
              │   on-boarding    │  │   on-boarding    │  │   on-boarding    │
              │   → 404          │  │   → 404          │  │   → 200 + data   │
              └────────┬─────────┘  └────────┬─────────┘  └────────┬─────────┘
                       │                     │                     │
              ┌────────▼─────────┐  ┌────────▼─────────┐  ┌────────▼─────────┐
              │ Check user.name  │  │ Check user.name  │  │ Check user.name  │
              │    → No name     │  │    → Has name ✓  │  │    → Has name ✓  │
              └────────┬─────────┘  └────────┬─────────┘  └────────┬─────────┘
                       │                     │                     │
              ┌────────▼─────────┐  ┌────────▼─────────┐  ┌────────▼─────────┐
              │  User Type:      │  │  User Type:      │  │  User Type:      │
              │      NEW         │  │   PW-EXISTING    │  │    EXISTING      │
              └────────┬─────────┘  └────────┬─────────┘  └────────┬─────────┘
                       │                     │                     │
              ┌────────▼─────────┐  ┌────────▼─────────┐          │
              │  /onboarding     │  │  /onboarding     │          │
              │                  │  │  ?skipName=true  │          │
              └────────┬─────────┘  └────────┬─────────┘          │
                       │                     │                     │
         ┌─────────────┼─────────────────────┘                     │
         │             │                                           │
         │    ┌────────▼─────────┐                                 │
         │    │   Step 1: Name   │                                 │
         │    │   Input Form     │                                 │
         │    └────────┬─────────┘                                 │
         │             │                                           │
         │    ┌────────▼─────────┐                                 │
         │    │ Click "Continue" │                                 │
         │    └────────┬─────────┘                                 │
         │             │                                           │
         └─────────────┼───────────────────────┐                   │
                       │                       │                   │
              ┌────────▼─────────┐    ┌────────▼─────────┐         │
              │  Step 2: Class   │    │  Step 2: Class   │         │
              │   (New User)     │    │ (PW User, name   │         │
              │                  │    │   pre-filled)    │         │
              └────────┬─────────┘    └────────┬─────────┘         │
                       │                       │                   │
                       └───────────┬───────────┘                   │
                                   │                               │
                          ┌────────▼─────────┐                     │
                          │  Step 3: Goals   │                     │
                          │  + Board (opt)   │                     │
                          └────────┬─────────┘                     │
                                   │                               │
                          ┌────────▼─────────┐                     │
                          │ Click "Complete" │                     │
                          └────────┬─────────┘                     │
                                   │                               │
                          ┌────────▼─────────┐                     │
                          │ PATCH /v1/users  │                     │
                          │  Save Profile    │                     │
                          └────────┬─────────┘                     │
                                   │                               │
                                   └───────────────┬───────────────┘
                                                   │
                                          ┌────────▼─────────┐
                                          │ Redirect to "/"  │
                                          │  Landing Page    │
                                          │ (Logged In)      │
                                          └──────────────────┘
```

## User Type Determination Decision Tree

```
                            ┌────────────────────────┐
                            │  After OTP Verified    │
                            │  Call API:             │
                            │  GET /pi-lens/         │
                            │    on-boarding         │
                            └───────────┬────────────┘
                                        │
                        ┌───────────────┼───────────────┐
                        │               │               │
                        ▼               ▼               ▼
              ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
              │ API Response │  │ API Response │  │ API Response │
              │   Status:    │  │   Status:    │  │   Status:    │
              │     404      │  │     404      │  │     200      │
              └──────┬───────┘  └──────┬───────┘  └──────┬───────┘
                     │                 │                 │
              ┌──────▼───────┐  ┌──────▼───────┐  ┌──────▼───────┐
              │ user.name    │  │ user.name    │  │ user.name    │
              │   exists?    │  │   exists?    │  │   exists?    │
              └──────┬───────┘  └──────┬───────┘  └──────┬───────┘
                     │                 │                 │
                     ▼                 ▼                 ▼
              ┌─────────┐      ┌──────────┐     ┌──────────┐
              │   NO    │      │   YES    │     │   YES    │
              └────┬────┘      └─────┬────┘     └─────┬────┘
                   │                 │                 │
                   ▼                 ▼                 ▼
         ┌──────────────────┐ ┌─────────────────┐ ┌───────────────┐
         │   USER TYPE:     │ │   USER TYPE:    │ │  USER TYPE:   │
         │      NEW         │ │  PW-EXISTING    │ │   EXISTING    │
         └────────┬─────────┘ └────────┬────────┘ └───────┬───────┘
                  │                    │                   │
                  ▼                    ▼                   ▼
         ┌──────────────────┐ ┌─────────────────┐ ┌───────────────┐
         │   Action:        │ │   Action:       │ │   Action:     │
         │   /onboarding    │ │   /onboarding   │ │   / (Home)    │
         │   Start: Step 1  │ │   ?skipName=true│ │   Skip All    │
         └──────────────────┘ │   Start: Step 2 │ └───────────────┘
                              └─────────────────┘
```

## Onboarding Step Flow

### Case 1: New User (3 Steps)

```
┌─────────────────────────────────┐
│         STEP 1: NAME            │
├─────────────────────────────────┤
│  Progress: ● ○ ○                │
│                                 │
│  What should we call you?       │
│                                 │
│  ┌─────────────────────────┐   │
│  │ Enter your name...      │   │
│  └─────────────────────────┘   │
│                                 │
│        [Continue →]             │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│        STEP 2: CLASS            │
├─────────────────────────────────┤
│  Progress: ● ● ○                │
│                                 │
│  Which class are you in?        │
│                                 │
│  ┌──────┐ ┌──────┐ ┌──────┐    │
│  │  8   │ │  9   │ │  10  │    │
│  └──────┘ └──────┘ └──────┘    │
│  ┌──────┐ ┌──────┐ ┌──────┐    │
│  │  11  │ │  12  │ │Dropper│   │
│  └──────┘ └──────┘ └──────┘    │
│                                 │
│  [← Back]      [Continue →]    │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│        STEP 3: GOALS            │
├─────────────────────────────────┤
│  Progress: ● ● ●                │
│                                 │
│  What are your goals?           │
│                                 │
│  ☑ JEE (Main + Advanced)        │
│  ☐ NEET                         │
│  ☐ School/Board                 │
│  ☐ Foundation                   │
│  ☐ Olympiad                     │
│                                 │
│  [If School/Board selected:]    │
│  Board: [CBSE ▼]                │
│                                 │
│  [← Back]      [Complete ✓]    │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│      PROFILE SAVED              │
│                                 │
│  Redirecting to home...         │
└─────────────────────────────────┘
```

### Case 2: PW Existing User (2 Steps - Skip Name)

```
                (Step 1 Skipped)
                      │
                      ▼
┌─────────────────────────────────┐
│        STEP 2: CLASS            │
├─────────────────────────────────┤
│  Progress: ● ●                  │
│                                 │
│  Hey John! Which class are you in?│
│  (Name pre-filled from profile) │
│                                 │
│  ┌──────┐ ┌──────┐ ┌──────┐    │
│  │  8   │ │  9   │ │  10  │    │
│  └──────┘ └──────┘ └──────┘    │
│  ┌──────┐ ┌──────┐ ┌──────┐    │
│  │  11  │ │  12  │ │Dropper│   │
│  └──────┘ └──────┘ └──────┘    │
│                                 │
│         [Continue →]            │
│  (No Back button - at min step) │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│        STEP 3: GOALS            │
├─────────────────────────────────┤
│  Progress: ● ● ●                │
│                                 │
│  What are your goals?           │
│                                 │
│  ☑ JEE (Main + Advanced)        │
│  ☐ NEET                         │
│  ☐ School/Board                 │
│  ☐ Foundation                   │
│  ☐ Olympiad                     │
│                                 │
│  [If School/Board selected:]    │
│  Board: [CBSE ▼]                │
│                                 │
│  [← Back]      [Complete ✓]    │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│      PROFILE UPDATED            │
│                                 │
│  Redirecting to home...         │
└─────────────────────────────────┘
```

### Case 3: Existing User (0 Steps - Complete Skip)

```
┌─────────────────────────────────┐
│      OTP VERIFIED               │
│                                 │
│  Welcome back!                  │
│  Loading your dashboard...      │
│                                 │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│      LANDING PAGE               │
├─────────────────────────────────┤
│  ┌─────────────────────────┐   │
│  │  User Profile Card       │   │
│  │  Name: John Doe          │   │
│  │  Class: 11th             │   │
│  │  Goals: JEE, School      │   │
│  │  [Logout]                │   │
│  └─────────────────────────┘   │
└─────────────────────────────────┘
```

## API Call Sequence

### New User Sequence

```
1. POST /v3/users/get-otp
   Request: { username: "1234567890", countryCode: "+91", organizationId: "..." }
   Response: { success: true, newUser: true }

2. POST /v3/oauth/token
   Request: { username: "1234567890", otp: "1234", grant_type: "otp", ... }
   Response: { access_token: "...", user: { _id: "...", phoneNumber: "..." } }

3. GET /pi-lens/on-boarding
   Headers: { Authorization: "Bearer ..." }
   Response: 404 { success: false, message: "Onboarding data not found" }

4. GET /v1/users/self
   Headers: { Authorization: "Bearer ..." }
   Response: { data: { _id: "...", phoneNumber: "...", name: null } }

5. → Redirect to /onboarding

6. PATCH /v1/users
   Headers: { Authorization: "Bearer ..." }
   Request: { name: "John Doe", class: "11", goals: ["JEE", "School"], board: "CBSE" }
   Response: { data: { _id: "...", name: "John Doe", class: "11", goals: [...] } }

7. → Redirect to /
```

### PW Existing User Sequence

```
1. POST /v3/users/get-otp
   Response: { success: true, newUser: false }

2. POST /v3/oauth/token
   Response: { access_token: "...", user: { _id: "...", name: "John Doe", ... } }

3. GET /pi-lens/on-boarding
   Response: 404 { success: false, message: "Onboarding data not found" }

4. GET /v1/users/self
   Response: { data: { _id: "...", name: "John Doe", phoneNumber: "..." } }

5. → Redirect to /onboarding?skipName=true

6. PATCH /v1/users
   Request: { name: "John Doe", class: "11", goals: ["JEE"], board: "CBSE" }
   Response: { data: { _id: "...", name: "John Doe", class: "11", goals: [...] } }

7. → Redirect to /
```

### Existing User Sequence

```
1. POST /v3/users/get-otp
   Response: { success: true, newUser: false }

2. POST /v3/oauth/token
   Response: { access_token: "...", user: { _id: "...", name: "John Doe", ... } }

3. GET /pi-lens/on-boarding
   Response: 200 { 
     success: true, 
     data: { 
       _id: "...", 
       userId: "...", 
       classes: ["11"], 
       exams: ["JEE"], 
       board: "CBSE" 
     } 
   }

4. GET /v1/users/self
   Response: { data: { _id: "...", name: "John Doe", class: "11", goals: [...] } }

5. → Redirect to / (Skip onboarding completely)
```

## Component State Management

### OnboardingContext State

```typescript
// New User
{
  currentStep: 1,           // Start at step 1
  skipNameStep: false,
  name: '',                 // Empty
  selectedClass: '',
  selectedGoals: [],
  selectedBoard: '',
  isCompleting: false
}

// PW Existing User
{
  currentStep: 2,           // Start at step 2 ✓
  skipNameStep: true,       // Skip first step ✓
  name: 'John Doe',         // Pre-filled ✓
  selectedClass: '',
  selectedGoals: [],
  selectedBoard: '',
  isCompleting: false
}

// Existing User - Never reaches OnboardingContext
// Redirected to home before onboarding component mounts
```

## URL Patterns

```
New User Flow:
1. /                          → Landing page
2. /login                     → Login modal opens
3. /                          → OTP entry (modal)
4. /onboarding                → Onboarding starts (Step 1)
5. /onboarding                → Step 2
6. /onboarding                → Step 3
7. /                          → Home (logged in)

PW Existing User Flow:
1. /                          → Landing page
2. /login                     → Login modal opens
3. /                          → OTP entry (modal)
4. /onboarding?skipName=true  → Onboarding starts (Step 2) ✓
5. /onboarding?skipName=true  → Step 3
6. /                          → Home (logged in)

Existing User Flow:
1. /                          → Landing page
2. /login                     → Login modal opens
3. /                          → OTP entry (modal)
4. /                          → Home (logged in) - No onboarding ✓
```

## Console Log Patterns

### New User

```
[LOGIN] Requesting OTP for: +911234567890
[LOGIN] OTP sent successfully
[LOGIN] Verifying OTP: 1234
[AUTH] makeRequest: GET /pi-lens/on-boarding
[AUTH] API Error: 404 Onboarding data not found
[AUTH] makeRequest: GET /v1/users/self
[AUTH] getCurrentUser: { _id: "...", phoneNumber: "...", name: null }
[LOGIN] Onboarding status: {
  userType: 'new',
  hasName: false,
  hasOnboardingData: false,
  shouldSkipNameStep: false
}
[LOGIN] New user, redirecting to onboarding
[ONBOARDING] Initializing with skipNameStep: false, initialName: ''
[ONBOARDING] Starting at step: 1
[ONBOARDING] Saving user profile: { name: "John", class: "11", goals: ["JEE"], board: "CBSE" }
[AUTH] makeRequest: PATCH /v1/users
[ONBOARDING] Profile saved successfully
```

### PW Existing User

```
[LOGIN] Verifying OTP: 1234
[AUTH] makeRequest: GET /pi-lens/on-boarding
[AUTH] API Error: 404 Onboarding data not found
[AUTH] makeRequest: GET /v1/users/self
[AUTH] getCurrentUser: { _id: "...", name: "John Doe", phoneNumber: "..." }
[LOGIN] Onboarding status: {
  userType: 'pw-existing',
  hasName: true,
  hasOnboardingData: false,
  shouldSkipNameStep: true
}
[LOGIN] PW existing user, redirecting to onboarding (skip name step)
[ONBOARDING] Initializing with skipNameStep: true, initialName: 'John Doe'
[ONBOARDING] Starting at step: 2
[ONBOARDING] Name pre-filled: John Doe
[ONBOARDING] Saving user profile: { name: "John Doe", class: "11", goals: ["JEE"], board: "CBSE" }
[ONBOARDING] Profile saved successfully
```

### Existing User

```
[LOGIN] Verifying OTP: 1234
[AUTH] makeRequest: GET /pi-lens/on-boarding
[AUTH] API Response: 200 { success: true, data: { ... } }
[AUTH] makeRequest: GET /v1/users/self
[AUTH] getCurrentUser: { _id: "...", name: "John Doe", class: "11", goals: [...] }
[LOGIN] Onboarding status: {
  userType: 'existing',
  hasName: true,
  hasOnboardingData: true,
  onboardingData: { _id: "...", classes: ["11"], exams: ["JEE"], ... },
  shouldSkipNameStep: false
}
[LOGIN] Existing user, redirecting to home
```

## Error Handling Flows

### API Failure Scenario

```
┌────────────────────────┐
│  OTP Verified          │
└───────┬────────────────┘
        │
        ▼
┌────────────────────────┐
│ GET /pi-lens/          │
│   on-boarding          │
│ → 500 Server Error     │
└───────┬────────────────┘
        │
        ▼
┌────────────────────────┐
│ Catch Error            │
│ Execute Fallback Logic │
└───────┬────────────────┘
        │
        ▼
┌────────────────────────┐
│ Check user.name        │
│ → Has name             │
└───────┬────────────────┘
        │
        ▼
┌────────────────────────┐
│ Assume: PW-EXISTING    │
│ shouldSkipNameStep=true│
└───────┬────────────────┘
        │
        ▼
┌────────────────────────┐
│ /onboarding?skipName   │
└────────────────────────┘

Console Output:
checkOnboardingStatus error: API Error: 500 Server Error
Onboarding status: { userType: 'pw-existing', hasName: true, hasOnboardingData: false }
PW existing user, redirecting to onboarding (skip name step)
```

## Summary Table

| Aspect | New User | PW Existing User | Existing User |
|--------|----------|------------------|---------------|
| **API /pi-lens/on-boarding** | 404 | 404 | 200 + data |
| **user.name** | null/undefined | "John Doe" | "John Doe" |
| **userType** | 'new' | 'pw-existing' | 'existing' |
| **Redirect URL** | /onboarding | /onboarding?skipName=true | / |
| **Starting Step** | 1 (Name) | 2 (Class) | N/A (skip all) |
| **Steps Shown** | 1 → 2 → 3 | 2 → 3 | None |
| **Name Input** | Required | Pre-filled | N/A |
| **Back Button Min** | Step 1 | Step 2 | N/A |
| **API Calls** | 5 | 5 | 4 |
| **Profile Update** | PATCH /v1/users | PATCH /v1/users | None |

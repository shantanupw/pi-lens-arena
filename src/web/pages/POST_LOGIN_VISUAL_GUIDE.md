# Post-Login Flow - Visual Guide

## 🎯 Complete User Journey

```
┌─────────────────────────────────────────────────────────────────────┐
│                         LANDING PAGE                                 │
│                      (Not Authenticated)                             │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  Header: [Pi Lens Logo]              [Login Button]           │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│                    Welcome to PI Lens                                │
│         Your intelligent learning companion powered by AI            │
│                                                                       │
│                    [Get Started Button]                              │
│                                                                       │
└───────────────────────────────┬───────────────────────────────────────┘
                                │
                                ▼ (Click "Get Started" or "Login")
┌─────────────────────────────────────────────────────────────────────┐
│                         LOGIN MODAL                                  │
│                                                                       │
│  ┌───────────────┐  ┌──────────────────────────────────────┐       │
│  │   Carousel    │  │  Log in or sign up                   │       │
│  │   (Images)    │  │                                       │       │
│  │               │  │  [IN +91] [Phone Number Input]       │       │
│  │               │  │                                       │       │
│  │               │  │  [Get OTP Button]                    │       │
│  │               │  │                                       │       │
│  └───────────────┘  │  Terms & Privacy links               │       │
│                     └──────────────────────────────────────┘       │
└───────────────────────────────┬───────────────────────────────────────┘
                                │
                                ▼ (OTP Sent)
┌─────────────────────────────────────────────────────────────────────┐
│                         OTP SCREEN                                   │
│                                                                       │
│  Enter OTP sent to +91 9876543210                                   │
│                                                                       │
│  [ ] [ ] [ ] [ ]  ← 4-digit OTP input                              │
│                                                                       │
│  [Verify Button]                                                     │
│  Resend OTP in: 30s                                                  │
│                                                                       │
└───────────────────────────────┬───────────────────────────────────────┘
                                │
                                ▼ (OTP Verified)
                    ┌───────────────────────┐
                    │  Profile Check        │
                    │  Complete?            │
                    └───────┬───────┬───────┘
                            │       │
                  ┌─────────┘       └─────────┐
                  │ NO                        │ YES
                  ▼                           ▼
┌─────────────────────────────────┐  ┌─────────────────────────────────┐
│    ONBOARDING - STEP 1          │  │    LANDING PAGE                 │
│         (1 of 3)                │  │    (Authenticated)              │
│                                 │  │                                 │
│  What should we call you?       │  │  ┌────────────────────────────┐ │
│                                 │  │  │ Header:                     │ │
│  [Enter your name]              │  │  │ [Logo] Welcome, Shivali!   │ │
│                                 │  │  │              [Logout]       │ │
│  [Previous] [Continue]          │  │  └────────────────────────────┘ │
│                                 │  │                                 │
└─────────────┬───────────────────┘  │  Welcome back, Shivali!        │
              │                      │                                 │
              ▼ (Continue)           │  ┌────────────────────────────┐ │
┌─────────────────────────────────┐  │  │   Your Profile             │ │
│    ONBOARDING - STEP 2          │  │  │                            │ │
│         (2 of 3)                │  │  │   Class: 10th              │ │
│                                 │  │  │   Phone: +91 9876543210    │ │
│  Nice to meet you, Shivali!     │  │  │                            │ │
│  What class are you in?         │  │  │   Goals:                   │ │
│                                 │  │  │   [School/Board] [Medical] │ │
│  ┌────┐ ┌────┐ ┌─────┐         │  │  └────────────────────────────┘ │
│  │ 8th│ │ 9th│ │ 10th│         │  └─────────────────────────────────┘
│  └────┘ └────┘ └─────┘         │
│  ┌─────┐ ┌─────┐ ┌────────┐    │
│  │ 11th│ │ 12th│ │Dropper │    │
│  └─────┘ └─────┘ └────────┘    │
│                                 │
│  [Previous] [Continue]          │
└─────────────┬───────────────────┘
              │
              ▼ (Continue)
┌─────────────────────────────────┐
│    ONBOARDING - STEP 3          │
│         (3 of 3)                │
│                                 │
│  Great! We're almost there...   │
│  What are your goals?           │
│                                 │
│  ┌──────────────────────────┐  │
│  │ ☑ School/Board Exams     │  │
│  │   ┌────────────────────┐ │  │
│  │   │ Board: [CBSE] ▼    │ │  │
│  │   └────────────────────┘ │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ ☑ Medical Entrance       │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ ☐ Engineering Entrance   │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ ☐ Others                 │  │
│  └──────────────────────────┘  │
│                                 │
│  [Previous] [Continue]          │
└─────────────┬───────────────────┘
              │
              ▼ (Complete)
    ┌─────────────────────┐
    │  API Call:           │
    │  Update User Profile │
    │  - Name: Shivali     │
    │  - Class: 10         │
    │  - Goals: [...]      │
    │  - Board: CBSE       │
    └─────────┬───────────┘
              │
              ▼
┌─────────────────────────────────┐
│    LANDING PAGE                 │
│    (Authenticated & Complete)   │
│                                 │
│  [Shows user profile]           │
│  [Logout button available]      │
└─────────────────────────────────┘
```

---

## 🔄 Logout Flow

```
┌─────────────────────────────────┐
│    LANDING PAGE                 │
│    (Authenticated)              │
│                                 │
│  User clicks [Logout] button    │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────────┐
│  Confirmation Dialog            │
│                                 │
│  "Are you sure you want to      │
│   logout?"                      │
│                                 │
│  [Cancel]  [OK]                 │
└─────────────┬───────────────────┘
              │
              ▼ (Confirm)
┌─────────────────────────────────┐
│  Clear Storage:                 │
│  - auth_context                 │
│  - token                        │
│  - refresh_token                │
│  - user                         │
│  - randomId                     │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────────┐
│  Page Reload                    │
│  window.location.reload()       │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────────┐
│    LANDING PAGE                 │
│    (Not Authenticated)          │
│                                 │
│  [Get Started] button shown     │
│  [Login] button in header       │
└─────────────────────────────────┘
```

---

## 📱 UI States

### 1. Landing Page - Not Logged In
```
┌──────────────────────────────────────────┐
│ [Pi Lens]                    [Login]     │
├──────────────────────────────────────────┤
│                                          │
│         Welcome to PI Lens               │
│   Your intelligent learning companion    │
│                                          │
│         [Get Started Button]             │
│                                          │
└──────────────────────────────────────────┘
```

### 2. Landing Page - Logged In
```
┌──────────────────────────────────────────┐
│ [Pi Lens]  Welcome, Shivali!  [Logout]  │
├──────────────────────────────────────────┤
│                                          │
│      Welcome back, Shivali!              │
│   Ready to continue your learning?       │
│                                          │
│   ┌────────────────────────────────┐    │
│   │      Your Profile              │    │
│   │                                │    │
│   │   Class: 10th                  │    │
│   │   Phone: +91 9876543210        │    │
│   │                                │    │
│   │   Goals:                       │    │
│   │   [School/Board] [Medical]     │    │
│   └────────────────────────────────┘    │
│                                          │
└──────────────────────────────────────────┘
```

### 3. Onboarding Step 1 - Name
```
┌──────────────────────────────────────────┐
│        ▬▬▬ ▬ ▬                          │ Progress
│               1 of 3                     │
│                                          │
│    What should we call you?              │
│                                          │
│    [Enter your name____________]         │
│                                          │
│                                          │
│ [Previous]              [Continue]       │
└──────────────────────────────────────────┘
```

### 4. Onboarding Step 2 - Class
```
┌──────────────────────────────────────────┐
│        ▬▬▬ ▬▬▬ ▬                        │ Progress
│               2 of 3                     │
│    Nice to meet you, Shivali!            │
│                                          │
│    What class are you in?                │
│                                          │
│    [8th]  [9th]  [10th]                 │
│    [11th] [12th] [Dropper]              │
│                                          │
│ [Previous]              [Continue]       │
└──────────────────────────────────────────┘
```

### 5. Onboarding Step 3 - Goals
```
┌──────────────────────────────────────────┐
│        ▬▬▬ ▬▬▬ ▬▬▬                      │ Progress
│               3 of 3                     │
│    Great! We're almost there...          │
│                                          │
│    What are your goals?                  │
│                                          │
│    [✓] School/Board Exams               │
│        Board: [CBSE ▼]                  │
│    [✓] Medical Entrance                 │
│    [ ] Engineering Entrance             │
│    [ ] Others                           │
│                                          │
│ [Previous]              [Continue]       │
└──────────────────────────────────────────┘
```

---

## 🎨 Design Tokens

### Colors
- **Background**: `#0a0a0a` (dark)
- **Cards**: `#1a1a1a` / `gray-800`
- **Borders**: `#404040` / `neutral-700`
- **Text Primary**: `#ffffff` (white)
- **Text Secondary**: `#a0a0a0` / `gray-400`
- **Accent**: `#10b981` (green) / `#3b82f6` (blue)

### Typography
- **Heading**: 48-60px, Bold
- **Subheading**: 24-32px, Semibold
- **Body**: 16-18px, Regular
- **Caption**: 14px, Regular

### Spacing
- **Container**: `max-w-7xl` (1280px)
- **Padding**: 16-24px (mobile), 24-48px (desktop)
- **Gap**: 16-24px

### Border Radius
- **Small**: 8px
- **Medium**: 12px
- **Large**: 16px

---

## 📐 Component Layout

### Onboarding Steps
```
Height: 100vh
Layout: Flexbox (vertical center)
Container: max-w-2xl
Padding: 24px

┌────────────────────────┐
│  Progress Dots (top)   │  ← 16px from top
├────────────────────────┤
│                        │
│  Content (center)      │  ← Vertical center
│  - Heading             │
│  - Input/Buttons       │
│                        │
├────────────────────────┤
│  Navigation (bottom)   │  ← 32px from bottom
│  [Previous] [Continue] │
└────────────────────────┘
```

### Landing Page
```
┌────────────────────────┐
│  Header (64px)         │  ← Sticky top
├────────────────────────┤
│                        │
│  Main Content          │  ← Flex-1, center
│  - Hero text           │
│  - Profile card        │
│                        │
└────────────────────────┘
```

---

## 🔧 State Management

### OnboardingContext
```typescript
{
  currentStep: 1 | 2 | 3,
  name: string,
  selectedClass: '8' | '9' | '10' | '11' | '12' | 'dropper',
  selectedGoals: string[],
  selectedBoard: 'cbse' | 'icse' | 'state' | '',
  isCompleting: boolean
}
```

### LandingPage State
```typescript
{
  user: User | null,
  loggedIn: boolean,
  loading: boolean,
  isModalOpen: boolean
}
```

---

## 🎬 Animations & Transitions

### Transitions
- **Button Hover**: 200ms ease
- **Color Change**: 200ms ease
- **Scale Transform**: 200ms ease
- **Opacity Fade**: 300ms ease

### Loading States
- **Spinner**: Rotating circle
- **Skeleton**: Pulsing gray boxes
- **Text**: "Loading..." / "Saving..."

---

## 📱 Responsive Breakpoints

```css
/* Mobile First */
Base: 0-640px (mobile)
sm:  640px+ (small tablet)
md:  768px+ (tablet)
lg:  1024px+ (desktop)
xl:  1280px+ (large desktop)
```

### Responsive Changes
- **Onboarding**: Single column always
- **Landing Header**: Stack on mobile
- **Profile Card**: Stack on mobile, grid on desktop
- **Button Text**: Shorter on mobile

---

**Created**: November 2025
**Framework**: React + TypeScript + Tailwind CSS
**Status**: ✅ Production Ready

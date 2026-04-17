--ignore this file not dev relevant
# Quiz Engagement Features — Walkthrough

## Summary

Added four engagement systems to the quiz-taking flow (`/quiz/practice`) that provide real-time feedback, motivation, and progress visibility during quiz attempts. All features are **non-blocking** — they overlay the existing UI without interrupting the student's flow.

---

## Changes Made

### New Files

| File | Purpose |
|------|---------|
| [quiz-animations.css](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/quiz-animations.css) | 10 CSS keyframe animations: slide-in/out, pop-in, shake, shimmer, pulse, option reveal, fire pulse, progress fill, count-up |
| [PercentileFeedback.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/PercentileFeedback.tsx) | Auto-dismissing percentile toast showing simulated speed/accuracy ranking every 2nd question |
| [MotivationalCallout.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/MotivationalCallout.tsx) | Conversational pill overlay triggered at milestones (streaks, halfway, 75%) |

### Modified Files

| File | What changed |
|------|-------------|
| [index.tsx (Practice)](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/index.tsx) | Added streak tracking, timer interval, callout trigger logic, speed recording state; wired new components + CSS; passes new props to children |
| [QuestionNavigation.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/QuestionNavigation.tsx) | Added question count text, countdown timer with warning glow, rounded progress bar |
| [Footer.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/Footer.tsx) | Added animated ✓/✗ icons (pop-in, shake), green shimmer on correct text, running accuracy summary |
| [QuestionContent.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/QuestionContent.tsx) | Added CSS animation classes on answer reveal for correct/incorrect option highlighting |

---

## Feature Details

### 1. Real-Time Percentile Feedback

- **When:** Every 2nd answered question (Q2, Q4, Q6…)
- **What:** Glass-morphic toast with ⚡ or 🎯 icon showing simulated percentile
- **Examples:** *"You're faster than 73% of attempts"* or *"Your accuracy is in the top 20%"*
- **UX:** Slides in from bottom after 600ms delay, auto-dismisses after 3s
- **Data:** Simulated locally from student's speed and accuracy within the session

### 2. Progress Bar + Timer

- **Question count:** `"3 of 10 questions"` shown above the progress bar
- **Timer:** `"18:42 left"` with clock icon, counts down from 30-minute default
- **Low-time warning:** When <20% time remains, timer text turns red and pulses
- **Progress bar:** Now rounded with smooth CSS transition on fill

### 3. Motivational Callouts

| Trigger | Message | Style |
|---------|---------|-------|
| First correct answer | *"Great start! Keep it going."* | Green |
| 3 correct streak | *"Nice streak! 🔥 You're on fire."* | Green |
| 5 correct streak | *"5 in a row! You really know this stuff."* | Green |
| 7+ streak (odd) | *"7 streak! Unstoppable 🚀"* | Green |
| 50% of questions done | *"Halfway there! This quiz is shareable after you finish 👀"* | Neutral |
| 75% of questions done | *"Almost done. Finish strong 💪"* | Neutral |
| Incorrect after 3+ streak | *"Tough one. Shake it off."* | Subtle |

- Maximum 1 callout per answer to avoid spam
- Auto-dismisses after 2.5s
- Positioned above the footer as a non-blocking pill

### 4. Accuracy Indicators

- **Correct:** Animated checkmark (pop-in) + green shimmer text + running score
- **Incorrect:** Animated ✗ icon (pop-in) + shake animation + running score
- **Running score:** `"5 of 7 correct (71%)"` shown below the correct/incorrect text after each answer
- **Option reveal:** Correct/incorrect option highlighting now has subtle CSS transition

---

## Architecture

```mermaid
graph TD
    PI["Practice/index.tsx"] --> QN["QuestionNavigation"]
    PI --> QC["QuestionContent"]
    PI --> FT["Footer"]
    PI --> PF["PercentileFeedback"]
    PI --> MC["MotivationalCallout"]
    PI --> CSS["quiz-animations.css"]

    PI -->|"streak, timer, callout state"| STATE["Local State"]
    STATE -->|"attemptedCount, elapsedSeconds"| QN
    STATE -->|"correctCount, attemptedCount"| FT
    STATE -->|"callout, calloutKey"| MC
    STATE -->|"attemptedCount, avgTime, lastTimestamp"| PF
```

---

## Verification

- **TypeScript:** `tsc --noEmit` passes with 0 new errors (77 pre-existing errors in unrelated files)
- **No new dependencies** — all features use React state, CSS animations, and existing Tailwind classes
- **Backwards compatible** — all new props have sensible defaults; no existing behavior changed



# Quiz Engagement Features — Walkthrough

## Summary

Enhanced the quiz-taking flow and discovery with engagement features across the sidepanel quiz UI and the floating Pi Lens icon on YouTube.

---

## Iteration 3 — Quiz CTA Nudge Badge on Floating Icon

### Problem
Only ~10% of users who see the Pi Lens floating icon actually attempt the quiz. The icon alone doesn't communicate that a quiz is available.

### Solution
Added a **persistent, attention-grabbing CTA badge** that appears above the floating icon when a quiz becomes available. Uses gaming/gambling-inspired urgency copy to drive click-through.

### What was built

#### [MODIFY] [styles.ts](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/content/features/floating-icon/styles.ts)
- Added ~90 lines of CSS for the quiz CTA badge:
  - `quizCTABounceIn` — bouncy entrance animation
  - `quizCTAPulse` — pulsing glow ring (like a notification beacon)
  - `quizCTAShimmer` — gradient shimmer cycling amber → red → amber
  - Downward-pointing arrow connecting badge to icon
  - 20px rounded pill with emoji + bold text

#### [MODIFY] [floating-icon.ts](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/content/features/floating-icon/floating-icon.ts)
- Added `QUIZ_CTA_MESSAGES` — 5 rotating messages:
  - 🎯 "Test yourself now"
  - 🔥 "Quiz ready — go!"
  - ⚡ "Check your prep"
  - 🏆 "Can you ace this?"
  - 🎰 "Try the quiz"
- `createQuizCTABadge()` — creates the DOM element
- `showQuizCTABadge()` — shows with bounce-in animation, auto-hides after 12s
- `hideQuizCTABadge()` — hides on click or timeout
- Triggered in `handleVideoEntityUpdateForFloatingIcon` when QUIZ entity state becomes `DEFAULT` (available)
- Clicking the badge opens the sidepanel directly to the quiz and permanently dismisses for the session
- Badge is hidden when the floating icon is clicked (any interaction)
- Badge is appended to the wrapper DOM on creation

### Visual layout
```
      ┌─────────────────────┐
      │ 🔥 Quiz ready — go! │  ← CTA badge (pulsing amber/red gradient)
      └────────┬────────────┘
               ▼
         ┌──────────┐
         │  Pi Lens  │  ← Floating icon (Lottie animation)
         │   icon    │
         └──────────┘
```

---

## Previous Iterations

### Iteration 1 — Quiz Attempt Engagement (4 features)
- ✅ Real-time percentile feedback (accuracy + speed)
- ✅ Progress bar with countdown timer
- ✅ Motivational callouts at streaks and milestones
- ✅ Per-question accuracy indicators with animations

### Iteration 2 — UI Refinements
- ✅ Percentile moved from toast → always-visible inline bar above question
- ✅ Callouts moved from floating popup → inline banner above footer buttons
- ✅ "Challenge a Friend" CTA added to finish modal with Web Share API

---

## All Files Changed (Cumulative)

| File | Action | Feature |
|------|--------|---------|
| [floating-icon.ts](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/content/features/floating-icon/floating-icon.ts) | Modified | Quiz CTA nudge badge system |
| [styles.ts](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/content/features/floating-icon/styles.ts) | Modified | Quiz CTA badge CSS animations |
| [Practice/index.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/index.tsx) | Modified | Streak, timer, callout state + wiring |
| [PercentileFeedback.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/PercentileFeedback.tsx) | Rewritten | Always-visible inline percentile bar |
| [MotivationalCallout.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/MotivationalCallout.tsx) | Rewritten | Inline banner above footer |
| [ExitModal.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/ExitModal.tsx) | Modified | Challenge a Friend CTA |
| [QuestionNavigation.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/QuestionNavigation.tsx) | Modified | Timer + question count |
| [Footer.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/Footer.tsx) | Modified | Animated accuracy indicators |
| [QuestionContent.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/components/QuestionContent.tsx) | Modified | Answer reveal animations |
| [quiz-animations.css](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Practice/quiz-animations.css) | New | CSS keyframe animations |

| [QuizCardActions.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Quiz/components/QuizCardActions.tsx) | Modified | Added Share Deep Link Button |
| [QuizCard.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Quiz/components/QuizCard.tsx) | Modified | Added onShareClick |
| [QuizList.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Quiz/components/QuizList.tsx) | Modified | Passed share logic from index to card |
| [Quiz/index.tsx](file:///Users/shantanupandey/Desktop/pi-lens-web-main/src/extension/sidepanel/components/Quiz/index.tsx) | Modified | Generated deep link and share text with navigator |

## Verification

- **TypeScript:** `tsc --noEmit` — 0 new errors across all changes
- **No new dependencies**
- **Backwards compatible** — all new props are optional, badge is session-scoped



Achievement Badge System — Done ✅
Badge Tiers (gaming/gambling rank ladder)
Accuracy	Tier	Emoji	Visual
95–100%	ACE	💎	Purple→Blue→Green shimmer
85–94%	MASTER	🏆	Gold gradient
70–84%	EXPERT	🔥	Orange→Red gradient
50–69%	SKILLED	⚡	Cyan→Indigo gradient
25–49%	CHALLENGER	🎯	Green gradient
0–24%	ROOKIE	🌱	Slate gradient
Where badges appear
Quiz Card (QuizCard.tsx) — displayed between the score header and action buttons when a quiz is "completed". Students see their rank every time they revisit the quiz list.

Finish Modal (ExitModal.tsx) — the achievement badge appears immediately after the stats breakdown (correct/incorrect/skipped) and before the "Challenge a Friend" CTA, so there's a clear reward moment at the exact second the quiz ends.

Files changed
[NEW] QuizAchievementBadge.tsx — self-contained badge component with XP-bar, tier label, emoji medal, animated gradient fill, and glowing border
[MODIFY] QuizCard.tsx — renders badge when quizState === "completed"
[MODIFY] ExitModal.tsx — renders badge in the finish variant
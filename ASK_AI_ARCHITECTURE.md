# Ask AI -- Feature Architecture

This document explains how the **Ask AI** feature works across the three
layers of the Pi Lens Chrome extension: **Sidepanel**, **Background
(service worker)**, and **Content Script (YouTube page)**.

---

## Table of Contents

1. [High-level architecture](#1-high-level-architecture)
2. [File inventory](#2-file-inventory)
3. [Zustand store (`useAskAiStore`)](#3-zustand-store-useaskaistore)
4. [Message actions reference](#4-message-actions-reference)
5. [Data flows](#5-data-flows)
   - 5.1 Sending a chat message (SSE)
   - 5.2 Voice / STT lifecycle
   - 5.3 Screenshot capture
6. [API integration](#6-api-integration)
7. [Voice / Speech-to-Text (Azure)](#7-voice--speech-to-text-azure)
8. [UI component tree](#8-ui-component-tree)
9. [Key hooks](#9-key-hooks)
10. [Messaging library](#10-messaging-library)
11. [Persistence and storage keys](#11-persistence-and-storage-keys)

---

## 1. High-level architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     SIDEPANEL (React app)                              │
│                                                                         │
│  AskAi page ─── MessageList ─── FooterInput ─── VoiceModeCard         │
│       │                │              │               │                 │
│       │                │              │               │                 │
│       │         ┌──────┴──────┐       │               │                 │
│       │         │             │       │               │                 │
│  useConversation│   useAskAiStore (Zustand)           │                 │
│  Messages       │      ▲  ▲  ▲       │               │                 │
│       │         │      │  │  │       │               │                 │
│       │         │      │  │  └───────┘               │                 │
│       │         │      │  │                           │                 │
│       │         │      │  └─── useAudioQueue          │                 │
│       │         │      │                              │                 │
│       │         │      └────── useSendAskAiMessage    │                 │
│       │         │                    │                │                 │
└───────┼─────────┼────────────────────┼────────────────┼─────────────────┘
        │         │                    │                │
        │  messaging.sendToBackground  │                │ chrome.runtime.onMessage
        │         │                    │                │
        │         ▼                    │                │
┌───────┼─────────────────────────┐    │                │
│       │  BACKGROUND (Service    │    │                │
│       │  Worker)                │    │                │
│       │                         │    │                │
│       │  listeners.ts handlers  │◄───┼────────────────┘
│       │  getSidepanelState()    │    │
│       │     │           │       │    │
│       │     │           │       │    │
└───────┼─────┼───────────┼───────┘    │
        │     │           │            │
        │  messaging.sendToTab         │
        │     │           │            │
        │     ▼           ▼            │
┌───────┼─────────────────────────┐    │
│       │  CONTENT SCRIPT         │    │
│       │  (YouTube tab)          │    │
│       │                         │    │
│  AskAiSpeechToTextService       │    │
│       (Azure STT)               │    │
│       │                         │    │
│  captureAskAiScreenshotIfPoss.  │    │
│       │                         │    │
│  Floating icon + dropdown       │    │
│       │                         │    │
│   chrome.storage.local ─────────┼────┘
│   (screenshot data URL)         │
└─────────────────────────────────┘    │  fetch POST (SSE stream)
                                       │
                                       ▼
                          ┌──────────────────────┐
                          │  BACKEND API (Nebula) │
                          │                      │
                          │  /v1/nebula/          │
                          │    video-co-pilot     │
                          │    conversation-list  │
                          │    messages/:id       │
                          └──────────────────────┘
```

**Key insight:** The LLM chat stream (SSE) goes **directly** from the
sidepanel to the Nebula backend via `fetch`. The background script is
**not** involved in the chat stream -- it only acts as a **router** for
voice (STT), screenshot capture, and video pause commands, forwarding
messages between the sidepanel and the content script on the active
YouTube tab.

---

## 2. File inventory

### 2.1 Sidepanel -- `src/extension/sidepanel/components/AskAi/`

| File | Purpose |
|------|---------|
| `index.tsx` | Root page: loads video context from `chrome.storage.local`, wires conversation query, scroll logic, delete/how-it-works modals |
| `index.module.css` | Background gradient styling |
| **`api/`** | |
| `useConversationList.tsx` | React Query hook -- `GET /v1/nebula/conversation-list` |
| `submit-nebula-message-feedback.api.ts` | POST thumbs-up/down feedback to Nebula |
| **`hooks/`** | |
| `useSendAskAiMessage.ts` | Core send logic: builds request, opens SSE stream, routes chunks to audio queue and store |
| `useAudioQueue.ts` | Orchestrates text display + TTS audio playback per chunk |
| `useConversationMessages.ts` | Paginated history loader, converts API messages to `AskAiMessage[]` |
| `useTypewriter.ts` | Character-by-character reveal animation for streaming text |
| `useProgressiveText.ts` | Token-by-token reveal with pause support for streaming text |
| **`utils/`** | |
| `stopVoiceIfExtension.ts` | Sends `ASKAI_VOICE_STOP` to background |
| `latexRevealUtils.ts` | Helpers for revealing LaTeX content progressively |
| `patchPartialMarkdownTable.ts` | Patches incomplete markdown tables during streaming |
| **`components/FooterInput/`** | |
| `index.tsx` | Input mode orchestrator: compact / intermediate / voice |
| `CompactInput.tsx` | Text field + mic button + send/stop button |
| `IntermediateInput.tsx` | Chooser screen: keyboard vs voice mic |
| `VoiceModeCard.tsx` | Full voice UI, listens for STT transcript updates from background |
| **`components/Message/`** | |
| `MessageList.tsx` | Renders sorted messages, IntersectionObserver for load-more, places feedback + speaker toggle |
| `Message.tsx` | Single bubble: markdown rendering (react-markdown + remark-gfm + remark-math + rehype-katex), streaming hooks |
| `AssistantAvatar.tsx` | AI avatar icon strip |
| `AssistantLoadingMessage.tsx` | Lottie "thinking" animation |
| `AssistantMessageFeedback.tsx` | Thumbs up/down UI |
| `AssistantFeedbackModal.tsx` | Negative feedback detail modal |
| `SpeakerToggle.tsx` | Mute/unmute TTS toggle (`isAudioEnabled` on store) |
| **`components/`** | |
| `DeleteChatModal/index.tsx` | Confirm delete conversation modal |
| `HowItWorksModal/index.tsx` | Onboarding / help modal |
| `HeaderActions/index.tsx` | Overflow menu: "How it works", "Delete chat" |
| `OfflineState/index.tsx` | Offline placeholder |

### 2.2 Background -- `src/extension/background/`

| File | Purpose (Ask AI relevant) |
|------|---------------------------|
| `index.ts` | Service worker entry: hydrates state, calls `setupAllListeners()` |
| `listeners.ts` | Registers all `messaging.on(...)` handlers including Ask AI voice, screenshot, pause, transcript forwarding |
| `storage.ts` | `getSidepanelState()` / `setSidepanelState()` -- which tab the sidepanel is tied to |
| `api.ts` | HTTP for video entity (not the chat stream) |

### 2.3 Content Script -- `src/extension/content/`

| File | Purpose |
|------|---------|
| `index.ts` | Bootstraps content script, imports and calls `registerAskAiVoiceHandlers()` and `registerAskAiScreenshotHandlers()` |
| `features/askai-voice/content-messaging.ts` | Registers `REQUEST_MIC_PERMISSION`, `ASKAI_VOICE_START`, `ASKAI_VOICE_STOP` handlers; forwards transcript/error to background |
| `services/askai-speech-to-text.service.ts` | `AskAiSpeechToTextService` class -- Azure Speech SDK continuous recognition |
| `constants/askaiSpeech.ts` | Azure env config: `PUBLIC_ASKAI_SPEECH_KEY`, `PUBLIC_ASKAI_SPEECH_REGION`, `PUBLIC_ASKAI_SPEECH_LANGUAGE` |
| `features/askai-screenshot/content-messaging.ts` | Registers `ASKAI_CAPTURE_SCREENSHOT`, `PAUSE_VIDEO_FOR_ASK_AI` handlers |
| `features/floating-icon/askai-screenshot.ts` | DOM: finds `<video class="video-stream">`, pauses, draws frame to canvas, stores JPEG data URL in `chrome.storage.local` |
| `features/floating-icon/dropdown.ts` | Floating menu: Ask AI row, opens sidepanel via `OPEN_SIDE_PANEL` |
| `features/floating-icon/floating-icon.ts` | Ask AI visibility/state from video entity, kill switch |

### 2.4 Shared -- `src/shared/`

| File | Purpose |
|------|---------|
| `hooks/useAskAiStore.ts` | Zustand store -- all chat state (see section 3) |
| `services/video-co-pilot.service.ts` | `sendCoPilotMessage()` -- SSE fetch to `/v1/nebula/video-co-pilot`, request/response types |
| `services/conversation-list.service.ts` | `getConversationList()` -- GET conversation list API |
| `services/conversation-messages.service.ts` | `getConversationMessages()` -- GET paginated message history |
| `services/conversation-delete.service.ts` | `deleteConversation()` -- DELETE conversation |
| `services/ask-doubt-image-upload.service.ts` | Signed URL + screenshot upload pipeline |
| `services/api-client/header-builder.ts` | `buildHeaders()` -- Authorization bearer, content-type, client-type headers |
| `lib/messaging.ts` | `MessagingClient` singleton -- `sendToBackground()`, `sendToTab()`, `on()`, `setupListener()` |
| `lib/constants/sidepanelEnums.ts` | `MessageAction`, `StorageKey`, `SidepanelOptionId` enums |
| `lib/ask-ai-unsent-drafts.lib.ts` | Per-video unsent draft state helpers |
| `lib/ask-ai-frame-upload-cache.lib.ts` | In-memory cache for uploaded video frame screenshots |
| `lib/ask-ai-kill-switch.ts` | Firebase Remote Config kill switch for Ask AI |
| `lib/ask-ai-onboarding-message.lib.ts` | Builds onboarding assistant message from Remote Config |
| `lib/ask-ai-intro-coachmark.ts` | Coachmark / first-query tracking |
| `utils/audioUtils.ts` | `hexToUint8`, `hexChunksToBlob`, `buildRevealPlanFromDuration` -- audio chunk helpers |
| `constants/api.constants.ts` | `API_BASE_URL = process.env.PUBLIC_API_URL` |

---

## 3. Zustand store (`useAskAiStore`)

**File:** `src/shared/hooks/useAskAiStore.ts`  
**Storage key:** `pi-lens-ask-ai-store` (localStorage, mirrored to `chrome.storage.local`)

### 3.1 State shape

```typescript
interface AskAiState {
  // -- Input & drafts --
  inputValue: string;                           // current text input
  unsentDrafts: AskAiUnsentDraftsState;         // per-video draft map { order: string[], byVideoId: Record<string, string> }
  pendingLegacyUnsentDraft: string | null;      // migration: old single-draft value

  // -- Voice --
  isVoiceMode: boolean;                         // voice input UI active
  hasMicPermission: boolean | null;             // mic permission status

  // -- Streaming --
  isAssistantLoading: boolean;                  // "thinking" spinner visible
  isStreaming: boolean;                          // SSE stream in progress
  activeStreamingMessageId: string | null;      // ID of the message currently being streamed
  streamingMessageIds: string[];                // all message IDs in the current streaming turn

  // -- Media --
  lastScreenshot: AskAiScreenshot | null;       // { dataUrl, time } -- ephemeral, not persisted
  isAudioEnabled: boolean;                      // TTS audio toggle
  isAudioPlaying: boolean;                      // audio currently playing

  // -- Chat --
  messages: AskAiMessage[];                     // full message list
  conversationTurn: number;                     // incremented per user send

  // -- Conversations --
  conversations?: ConversationItem[];           // cached conversation list from API
  conversationsLastFetchedAt?: number | null;   // timestamp of last fetch
}
```

### 3.2 `AskAiMessage` interface

```typescript
interface AskAiMessage {
  id: string;                    // client-generated unique ID
  role: "user" | "assistant";
  content: string;               // markdown text
  createdAt: number;             // timestamp
  screenshot?: string;           // data URL or blob URL of attached screenshot
  serverMessageId?: string;      // server message ID (groups chunked assistant messages)
  voted?: boolean | null;        // feedback vote state
  isOnboarding?: boolean;        // true for the initial welcome message
  revealMsPerToken?: number;     // progressive reveal speed (set by audio queue)
  revealPauses?: Array<{ afterToken: number; delayMs: number }>;
  isChunkComplete?: boolean;     // true when chunk reveal + audio finished
  chunkId?: number;              // SSE chunk sequence number
}
```

### 3.3 Persisted vs ephemeral fields

The store uses Zustand `persist` with `partialize` -- only these fields survive page reload:

| Persisted | Ephemeral (session-only) |
|-----------|-------------------------|
| `unsentDrafts` | `inputValue` |
| `pendingLegacyUnsentDraft` | `messages` |
| `isVoiceMode` | `isAssistantLoading` |
| `hasMicPermission` | `isStreaming` |
| `conversations` | `activeStreamingMessageId` |
| `conversationsLastFetchedAt` | `streamingMessageIds` |
| `isAudioEnabled` | `lastScreenshot` |
| | `isAudioPlaying` |
| | `conversationTurn` |

### 3.4 Key actions

| Action | What it does |
|--------|-------------|
| `setInputValueForVideo(videoId, value)` | Sets `inputValue` and upserts the per-video draft |
| `applyVideoDraftToInput(videoId)` | Restores the draft for a video into `inputValue` |
| `addUserMessage(content, screenshot?)` | Appends user message, increments `conversationTurn` |
| `addAssistantMessage(content, screenshot?, serverMessageId?)` | Appends assistant message, clears `isAssistantLoading`, returns the new message ID |
| `updateAssistantMessage(id, content)` | Updates an existing assistant message's content (used for LaTeX/table merging) |
| `setMessages(messages)` | Replaces all messages (used on initial history load) |
| `prependMessages(messages)` | Prepends older messages (used for pagination) |
| `clearChatMessages(videoId?)` | Clears all messages, resets streaming state, removes draft for video |
| `initMessagesWithDefaultIfEmpty()` | If no messages, inserts the onboarding welcome message from Remote Config |
| `markChunkComplete(messageId)` | Sets `isChunkComplete: true` on a message (triggers UI to show feedback) |

---

## 4. Message actions reference

Defined in `src/shared/lib/constants/sidepanelEnums.ts` as `MessageAction` enum.

### Ask AI specific actions

| Action | Value | Sender | Handler | Purpose |
|--------|-------|--------|---------|---------|
| `REQUEST_MIC_PERMISSION` | `"requestMicPermission"` | Sidepanel | Content | Calls `getUserMedia({ audio: true })` to check mic access |
| `ASKAI_VOICE_START` | `"askAiVoiceStart"` | Sidepanel | Background -> Content | Starts Azure STT continuous recognition |
| `ASKAI_VOICE_STOP` | `"askAiVoiceStop"` | Sidepanel | Background -> Content | Stops recognition, returns final transcript |
| `ASKAI_VOICE_TRANSCRIPT_UPDATE` | `"askAiVoiceTranscriptUpdate"` | Content | Background -> Sidepanel | Forwards interim/final transcript text |
| `ASKAI_VOICE_ERROR` | `"askAiVoiceError"` | Content | Background -> Sidepanel | Forwards STT error message |
| `ASKAI_CAPTURE_SCREENSHOT` | `"askAiCaptureScreenshot"` | Sidepanel | Background -> Content | Captures current video frame to `chrome.storage.local` |
| `PAUSE_VIDEO_FOR_ASK_AI` | `"pauseVideoForAskAi"` | Sidepanel | Background -> Content | Pauses YouTube video + shows overlay (no capture) |

### Storage keys used by Ask AI

| Key | Value | Purpose |
|-----|-------|---------|
| `ASKAI_SCREENSHOT` | JPEG data URL | Video frame screenshot stored by content script, read by sidepanel |
| `ASKAI_SCREENSHOT_TIME` | number (seconds) | Timestamp of the captured frame |
| `ASK_AI_FEATURE_ENABLED` | boolean | Firebase kill switch |
| `ASK_AI_USER_HAS_SENT_QUERY` | boolean | Tracks if user has ever sent a message |
| `ASK_AI_INTRO_COACHMARK` | object | Coachmark completion state |
| `ASK_AI_HAS_CLICKED` | boolean | Tracks if user opened Ask AI at least once |
| `STT_EDIT_NUDGE_SHOWN_COUNT` | number | Counter for the "edit your text" STT nudge |

---

## 5. Data flows

### 5.1 Sending a chat message (SSE)

```
User            FooterInput       useSendAskAiMessage     useAskAiStore     useAudioQueue     Nebula API (SSE)
  │                  │                    │                    │                 │                   │
  │─ type + send ──>│                    │                    │                 │                   │
  │                  │─ captureScreenshot()                   │                 │                   │
  │                  │  (background->content->storage)        │                 │                   │
  │                  │                    │                    │                 │                   │
  │                  │── sendMessage() ──>│                    │                 │                   │
  │                  │                    │── addUserMessage ─>│                 │                   │
  │                  │                    │── setAssistantLoading(true) ──────>│                   │
  │                  │                    │── setIsStreaming(true) ───────────>│                   │
  │                  │                    │                    │                 │                   │
  │                  │                    │──── fetch POST /v1/nebula/video-co-pilot (SSE) ──────>│
  │                  │                    │                    │                 │                   │
  │                  │                    │    ┌──── SSE CHUNK LOOP ─────────────────────────────┐  │
  │                  │                    │    │                                                  │  │
  │                  │                    │<───┼─── SSEChunk { status, text, audio_chunk }  ──────┼──│
  │                  │                    │    │                                                  │  │
  │                  │                    │    │  if status == "failed":                          │  │
  │                  │                    │────┼──> addAssistantMessage(errorText)                │  │
  │                  │                    │    │                                                  │  │
  │                  │                    │    │  if type == "audio":                             │  │
  │                  │                    │────┼──────────────────────> handleAudioChunk(hex)     │  │
  │                  │                    │    │                                                  │  │
  │                  │                    │    │  if text + status == "inprogress":               │  │
  │                  │                    │    │    if shouldMergeChunk (LaTeX/table):            │  │
  │                  │                    │────┼──> updateAssistantMessage(id, mergedText)        │  │
  │                  │                    │    │    else (new chunk):                             │  │
  │                  │                    │────┼──────────────────────> handleTextChunk(chunk)    │  │
  │                  │                    │    │                        │                         │  │
  │                  │                    │    │                        │── onDisplayText ──>     │  │
  │                  │                    │    │                        │   addAssistantMessage   │  │
  │                  │                    │    │                                                  │  │
  │                  │                    │    │  if status == "done":                            │  │
  │                  │                    │────┼──────────────────────> handleDone(messageId)     │  │
  │                  │                    │    │                                                  │  │
  │                  │                    │    └──────────────────────────────────────────────────┘  │
  │                  │                    │                    │                 │                   │
  │                  │                    │<─── stream ends (onDone) ────────────────────────────────│
  │                  │                    │  streamDoneRef = true               │                   │
  │                  │                    │  (waits for audio queue to drain)   │                   │
  │                  │                    │── setIsStreaming(false) ──>│         │                   │
  │                  │                    │── clearStreamingMessageIds ─────────>│                   │
```

**Important variables in `useSendAskAiMessage`:**

- `abortControllerRef` -- `AbortController` for cancelling the fetch
- `streamGenerationRef` -- monotonically increasing counter; prevents stale chunk processing after abort
- `streamDoneRef` -- `true` when SSE stream completes; finalization waits for audio queue drain
- `sseMessageIdRef` -- `message_id` from the first SSE chunk (used as `serverMessageId`)
- `lastDisplayedMessageIdRef` -- ID of the most recently created assistant message bubble

### 5.2 Voice / STT lifecycle

```
VoiceModeCard (Sidepanel)       Background                Content Script              Azure Speech SDK
         │                          │                          │                           │
         │                          │                          │                           │
   [User taps mic in FooterInput]   │                          │                           │
         │                          │                          │                           │
         │── sendToBackground ─────>│                          │                           │
         │   (ASKAI_VOICE_START)    │                          │                           │
         │                          │── getSidepanelState()    │                           │
         │                          │   -> tabId               │                           │
         │                          │                          │                           │
         │                          │── sendToTab(tabId, ─────>│                           │
         │                          │   ASKAI_VOICE_START)     │                           │
         │                          │                          │── ensureAskAiSpeech       │
         │                          │                          │   Service()               │
         │                          │                          │                           │
         │                          │                          │── startContinuous ────────>│
         │                          │                          │   Recognition()           │
         │                          │                          │                           │
         │                   ┌──── RECOGNITION LOOP ───────────────────────────────────┐   │
         │                   │      │                          │                       │   │
         │                   │      │                          │<── recognizing ────────┼───│
         │                   │      │                          │    (interim text)      │   │
         │                   │      │<── sendToBackground ─────│                       │   │
         │                   │      │    (TRANSCRIPT_UPDATE,   │                       │   │
         │                   │      │     isFinal: false)      │                       │   │
         │<── chrome.runtime.│──────│                          │                       │   │
         │    sendMessage    │      │                          │                       │   │
         │    (TRANSCRIPT_   │      │                          │                       │   │
         │     UPDATE)       │      │                          │                       │   │
         │                   │      │                          │                       │   │
         │  update inputValue│      │                          │<── recognized ─────────┼───│
         │  with interim text│      │                          │    (final text)        │   │
         │                   │      │<── sendToBackground ─────│                       │   │
         │                   │      │    (TRANSCRIPT_UPDATE,   │                       │   │
         │                   │      │     isFinal: true)       │                       │   │
         │<── chrome.runtime.│──────│                          │                       │   │
         │    sendMessage    │      │                          │                       │   │
         │                   │      │                          │                       │   │
         │  append final text│      │                          │                       │   │
         │  to inputValue    │      │                          │                       │   │
         │                   └──────┼──────────────────────────┼───────────────────────┘   │
         │                          │                          │                           │
   [User taps send or stop]         │                          │                           │
         │                          │                          │                           │
         │── sendToBackground ─────>│                          │                           │
         │   (ASKAI_VOICE_STOP)     │                          │                           │
         │                          │── sendToTab(tabId, ─────>│                           │
         │                          │   ASKAI_VOICE_STOP)      │                           │
         │                          │                          │── stopContinuous ─────────>│
         │                          │                          │   Recognition()           │
         │                          │<── { transcript } ───────│                           │
         │<── { transcript } ───────│                          │                           │
```

**Why STT runs in the content script:** The microphone permission is tied
to the YouTube page origin. The sidepanel runs on a `chrome-extension://`
origin and cannot access the mic with YouTube's permission grant. The
content script runs in the YouTube tab context, so `getUserMedia` uses
YouTube's mic permission.

### 5.3 Screenshot capture

```
FooterInput (Sidepanel)          Background                 Content Script              chrome.storage.local
         │                          │                          │                           │
         │── sendToBackground ─────>│                          │                           │
         │   (ASKAI_CAPTURE_        │                          │                           │
         │    SCREENSHOT)           │                          │                           │
         │                          │── getSidepanelState()    │                           │
         │                          │   -> tabId               │                           │
         │                          │                          │                           │
         │                          │── sendToTab(tabId, ─────>│                           │
         │                          │   ASKAI_CAPTURE_         │                           │
         │                          │   SCREENSHOT)            │                           │
         │                          │                          │                           │
         │                          │                          │── captureAskAiScreenshot  │
         │                          │                          │   IfPossible()            │
         │                          │                          │                           │
         │                          │                          │── video.pause()           │
         │                          │                          │   + show overlay           │
         │                          │                          │                           │
         │                          │                          │── canvas.drawImage        │
         │                          │                          │   (videoElement)           │
         │                          │                          │   -> JPEG dataUrl          │
         │                          │                          │                           │
         │                          │                          │── set ─────────────────────>│
         │                          │                          │   ASKAI_SCREENSHOT         │
         │                          │                          │   ASKAI_SCREENSHOT_TIME    │
         │                          │                          │                           │
         │                          │<── { captured: true, ────│                           │
         │                          │     time: 42 }           │                           │
         │<── { captured: true, ────│                          │                           │
         │     time: 42 }           │                          │                           │
         │                          │                          │                           │
         │── get ASKAI_SCREENSHOT ──────────────────────────────────────────────────────────>│
         │   (polls up to 5 times)  │                          │                           │
         │<── dataUrl ──────────────────────────────────────────────────────────────────────│
         │                          │                          │                           │
         │  setLastScreenshot(      │                          │                           │
         │    { dataUrl, time })    │                          │                           │
         │                          │                          │                           │
         │── remove ASKAI_SCREENSHOT ───────────────────────────────────────────────────────>│
         │   + ASKAI_SCREENSHOT_TIME│                          │                           │
```

The screenshot is stored as a **JPEG data URL** in
`chrome.storage.local` because `chrome.tabs.sendMessage` has size limits
that make passing large base64 strings unreliable.

---

## 6. API integration

### 6.1 Chat stream -- Video Co-pilot

**File:** `src/shared/services/video-co-pilot.service.ts`

| | |
|---|---|
| **Endpoint** | `POST {API_BASE_URL}/v1/nebula/video-co-pilot` |
| **Content-Type** | `application/json` |
| **Accept** | `text/event-stream` |
| **Auth** | `Authorization: Bearer <token>` (from `buildHeaders()`) |

**Request body (`VideoCoPilotRequest`):**

```typescript
{
  conversation_id: string;
  intent_type: "VIDEO_CO_PILOT";
  text: string;                            // user message
  image: string;                           // uploaded screenshot URL (or "")
  isSourceVIDEOCOPILOT: true;
  student_metadata: {
    classes: string;
    exam: string;
    first_name: string;
    last_name: string;
  };
  additional_fields: {
    video_id: string;
    video_type_id: string;
    screenshot_time: "HH:MM:SS";
    doubt_source: "PI_LENS";
    image_key: string;                     // S3 key from signed URL
    isAudioEnabled: boolean;               // whether TTS audio chunks are requested
    isCopilotLatexEnabled: true;
    // ... other fields (subject, chapter, etc.)
  };
}
```

**SSE response chunks (`SSEChunk`):**

```typescript
interface SSEChunk {
  status: "inprogress" | "done" | "failed";
  success: string;
  message_id: string;              // groups all chunks for one assistant reply
  chunk_id: number | string;       // sequence number within the reply
  type?: "text" | "audio";        // chunk type
  field?: string;                  // e.g. "category" (ignored by UI)
  text: string | null;            // markdown text content
  audio_chunk?: string;           // hex-encoded audio bytes (TTS)
  uploaded_url?: string;          // server-side uploaded image URL
  response_id?: string;
}
```

The SSE stream format: each line is `data: <json>\n`, terminated by `data: [DONE]\n`.

### 6.2 Conversation list

**File:** `src/shared/services/conversation-list.service.ts`

| | |
|---|---|
| **Endpoint** | `GET {API_BASE_URL}/v1/nebula/conversation-list` |
| **Query params** | `type=VIDEO_CO_PILOT`, `videoSource=PI_LENS`, `videoId`, `videoTypeId`, `is_live=false` |

Returns `ConversationListResponse` with `data: ConversationItem[]`.
The first item's `conversation_id` is used for all subsequent chat operations.

### 6.3 Conversation messages (history)

**File:** `src/shared/services/conversation-messages.service.ts`

| | |
|---|---|
| **Endpoint** | `GET {API_BASE_URL}/student-engagement-core/private/v1/nebula/messages/{conversationId}` |
| **Query params** | `limit` (default 20), `page_state` (pagination token) |

Returns `ConversationMessagesResponse` with paginated messages (newest first).
Messages are converted to `AskAiMessage[]` by splitting on `<START_CHUNK>` delimiters.

### 6.4 Screenshot upload

**File:** `src/shared/services/ask-doubt-image-upload.service.ts`

1. `getSignedUrlForAskDoubt()` -- gets a pre-signed S3 upload URL
2. `uploadAskDoubtScreenshotInBackground(uploadUrl, blob)` -- PUT the JPEG blob

The resulting `imageUrl` and `imageKey` are sent in the `VideoCoPilotRequest`.
A frame upload cache (`ask-ai-frame-upload-cache.lib.ts`) avoids re-uploading
the same frame for consecutive messages at the same video timestamp.

---

## 7. Voice / Speech-to-Text (Azure)

### 7.1 Service class

**File:** `src/extension/content/services/askai-speech-to-text.service.ts`

Class: `AskAiSpeechToTextService`

| Method | Purpose |
|--------|---------|
| `startContinuousRecognition(callbacks)` | Starts Azure continuous recognition from default mic |
| `stopRecognition()` | Stops recognition, returns accumulated `currentTranscript` |
| `getCurrentTranscript()` | Returns current accumulated transcript |
| `dispose()` | Disposes the recognizer and cleans up |

**State enum:** `AskAiSpeechRecognitionState` -- `IDLE`, `INITIALIZING`, `LISTENING`, `PROCESSING`, `ERROR`, `STOPPED`

**Recognition events:**
- `recognizing` -- fires for interim (partial) text; sends `onTranscriptUpdate(text, false)`
- `recognized` -- fires for final text; appends to `currentTranscript`; sends `onTranscriptUpdate(text, true)`
- `canceled` -- handles errors vs normal cancellation

### 7.2 Configuration

**File:** `src/extension/content/constants/askaiSpeech.ts`

```typescript
ASKAI_SPEECH_CONFIG = {
  SPEECH_KEY: process.env.PUBLIC_ASKAI_SPEECH_KEY,
  SPEECH_REGION: process.env.PUBLIC_ASKAI_SPEECH_REGION,
  SPEECH_RECOGNITION_LANGUAGE: process.env.PUBLIC_ASKAI_SPEECH_LANGUAGE || "en-IN",
}
```

### 7.3 Content script wiring

**File:** `src/extension/content/features/askai-voice/content-messaging.ts`

Exports `registerAskAiVoiceHandlers()` which registers three handlers:

1. `REQUEST_MIC_PERMISSION` -- `getUserMedia({ audio: true })` then stops tracks
2. `ASKAI_VOICE_START` -- disposes any stale service, creates fresh one, starts recognition with callbacks that forward transcript/error to background
3. `ASKAI_VOICE_STOP` -- stops recognition, disposes service, returns final transcript

### 7.4 Sidepanel voice UI

**File:** `src/extension/sidepanel/components/AskAi/components/FooterInput/VoiceModeCard.tsx`

Listens for `ASKAI_VOICE_TRANSCRIPT_UPDATE` and `ASKAI_VOICE_ERROR` via
`chrome.runtime.onMessage`. Filters out messages where `sender.tab` is
set (those are content script messages going to background, not
background-to-sidepanel relays).

Transcript handling:
- `isFinal: false` (interim) -- replaces the pending portion of `inputValue`
- `isFinal: true` -- appends the recognized word to `inputValue`

---

## 8. UI component tree

```
AskAi (index.tsx)
├── SidepanelHeader
│   └── HeaderActions
│       ├── "How it works" -> HowItWorksModal
│       └── "Delete chat" -> DeleteChatModal
├── [if online]
│   ├── MessageList
│   │   ├── IntersectionObserver sentinel (load more)
│   │   ├── AssistantLoadingMessage (if isLoadingHistory or isLoadingMore)
│   │   └── Message[] (for each message)
│   │       ├── AssistantAvatar (on last chunk of assistant group)
│   │       ├── Message.tsx (markdown bubble)
│   │       │   └── useTypewriter / useProgressiveText (if streaming)
│   │       ├── SpeakerToggle (on last assistant bubble, not streaming)
│   │       └── AssistantMessageFeedback (on complete, non-onboarding)
│   │           └── AssistantFeedbackModal (on thumbs-down)
│   └── FooterInput
│       ├── [if isVoiceMode] VoiceModeCard
│       ├── [if isIntermediateMode] IntermediateInput
│       └── [default] CompactInput
├── [if offline] OfflineState
├── DeleteChatModal
└── HowItWorksModal
```

### Input modes

The `FooterInput` manages three mutually exclusive modes:

1. **CompactInput** (default) -- text field with mic icon and send/stop button
2. **IntermediateInput** -- shown after tapping mic in compact mode; chooser between keyboard and voice
3. **VoiceModeCard** -- full voice recording UI with waveform, shown after mic permission is granted

Transitions:
- Compact -> mic click -> Intermediate
- Intermediate -> "Use keyboard" -> Compact
- Intermediate -> "Use voice" -> mic permission check -> VoiceModeCard
- VoiceModeCard -> send or stop -> stream ends -> VoiceModeCard exits back to non-voice
- VoiceModeCard -> keyboard icon -> Compact

---

## 9. Key hooks

### 9.1 `useSendAskAiMessage`

**File:** `src/extension/sidepanel/components/AskAi/hooks/useSendAskAiMessage.ts`

**Params:** `{ videoId, videoTypeId }`

**Returns:** `{ sendMessage, abortStream }`

`sendMessage(text, screenshot?, screenshotTime?)`:
1. Validates `videoId`, `videoTypeId`, `conversationId`
2. Handles screenshot upload (signed URL + background upload, with frame cache)
3. Adds user message to store
4. Builds `VideoCoPilotRequest` via `buildCoPilotRequest` + `buildStudentMetadata`
5. Opens SSE stream via `sendCoPilotMessage`
6. Routes chunks: failed -> error message, audio -> `handleAudioChunk`, text -> merge check or `handleTextChunk`, done -> `handleDone`

`abortStream()`:
1. Aborts the fetch via `AbortController`
2. Restores last user message content to input
3. Resets audio queue and streaming state

### 9.2 `useAudioQueue`

**File:** `src/extension/sidepanel/components/AskAi/hooks/useAudioQueue.ts`

Manages synchronized text display and TTS audio playback per SSE chunk.

**Options callbacks:**
- `onDisplayText(textChunk, revealPlan?)` -- called when a chunk should appear in the UI
- `onAudioStart(messageId, chunkId)` -- audio playback begins
- `onAudioEnd(messageId, chunkId)` -- audio playback ends
- `onQueueDrained(messageId)` -- all chunks processed

**Internal data structure per message (`AudioGroup`):**
- `textMap: Map<chunkId, SSEChunk>` -- text content per chunk
- `audioMap: Map<chunkId, Hex[]>` -- accumulated audio hex strings per chunk
- `queue: number[]` -- chunk IDs waiting to play
- `played: Set<number>` -- already-played chunk IDs
- `hasDone: boolean` -- SSE stream finished

**Two playback paths:**
- **Text-only** (audio disabled or no audio data): calculates `RevealPlan` with `buildRevealPlanFromDuration`, displays text, waits for reveal duration + buffer, then advances
- **Audio + text**: preloads audio from hex chunks -> blob -> `HTMLAudioElement`, calculates `msPerChar` from audio duration, plays audio, advances on `onended`

### 9.3 `useConversationMessages`

**File:** `src/extension/sidepanel/components/AskAi/hooks/useConversationMessages.ts`

**Params:** `conversationId?: string`

**Returns:** `{ isLoadingHistory, isLoadingMore, hasMore, loadMoreMessages }`

- On mount (when `conversationId` is available): fetches first page of history, converts API messages to `AskAiMessage[]`, calls `store.setMessages()`
- `loadMoreMessages()`: fetches next page, calls `store.prependMessages()`
- API messages are converted by splitting assistant text on `<START_CHUNK>` delimiters, fixing LaTeX/table formatting

### 9.4 `useConversationList`

**File:** `src/extension/sidepanel/components/AskAi/api/useConversationList.tsx`

React Query (`useQuery`) wrapper around `getConversationList()`. Query key: `["conversationList", { videoId, videoTypeId, isLive: false }]`. Enabled only when both `videoId` and `videoTypeId` are set.

---

## 10. Messaging library

**File:** `src/shared/lib/messaging.ts`

Singleton `MessagingClient` instance exported as `messaging`.

| Method | Usage context | What it does |
|--------|---------------|-------------|
| `sendToBackground(action, payload?)` | Content script, Sidepanel | `chrome.runtime.sendMessage({ action, payload })` |
| `sendToTab(tabId, action, payload?)` | Background | `chrome.tabs.sendMessage(tabId, { action, payload })` |
| `sendToAllTabs(urlPattern, action, payload?)` | Background | Broadcasts to all tabs matching pattern |
| `on(action, handler)` | All contexts | Registers a handler for an action |
| `setupListener()` | Background, Content | Installs `chrome.runtime.onMessage` listener that routes to registered handlers |

**Message format:**
- Request: `{ action: string, payload?: unknown }`
- Response: `{ success: boolean, data?: unknown, error?: string }`

The background acts as a **relay** for voice/screenshot: sidepanel sends
to background, background looks up the active tab via
`getSidepanelState()`, then forwards to the content script via
`sendToTab`.

---

## 11. Persistence and storage keys

### 11.1 Zustand persist

The store is persisted to localStorage under key `pi-lens-ask-ai-store`
and **mirrored** to `chrome.storage.local` (write-through).

Only the fields in `AskAiPersistedSlice` are persisted (see section 3.3).
The store includes a version migration from v0 -> v1 that converts the old
single `inputValue` draft to the new per-video `unsentDrafts` structure.

### 11.2 chrome.storage.local keys (Ask AI specific)

| Key | Set by | Read by | Type |
|-----|--------|---------|------|
| `ASKAI_SCREENSHOT` | Content script | Sidepanel | JPEG data URL string |
| `ASKAI_SCREENSHOT_TIME` | Content script | Sidepanel, Content | number (seconds) |
| `CURRENT_VIDEO_ENTITY` | Background (from video entity polling) | Sidepanel (`AskAi/index.tsx`) | `{ videoId, videoEntity }` |
| `pi-lens-ask-ai-store` | Sidepanel (Zustand mirror) | Background (hydration) | JSON state object |

### 11.3 Per-video drafts

Unsent input text is saved per video so switching between YouTube videos
preserves each video's draft. Structure:

```typescript
interface AskAiUnsentDraftsState {
  order: string[];                      // videoId queue (LRU, max ~50)
  byVideoId: Record<string, string>;    // videoId -> draft text
}
```

Managed by helpers in `src/shared/lib/ask-ai-unsent-drafts.lib.ts`.

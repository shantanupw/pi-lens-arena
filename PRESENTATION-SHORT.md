# Pi Lens - Chrome Extension

## 🎯 What is Pi Lens?

Chrome extension that enhances YouTube learning with:
- **PYQs, Quizzes & Polls** - Interactive assessments during videos
- **Video Summaries** - AI-generated with LaTeX math support
- **Resources** - PDF notes, slides, additional materials

**Tech:** React + TypeScript + Rsbuild + Chrome APIs + WebSocket + vanilla JS

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Chrome Extension                      │
├─────────────┬──────────────┬──────────────┬─────────────┤
│   Content   │  Background  │   Sidepanel  │    Popup    │
│   Script    │    Worker    │              │             │
└─────────────┴──────────────┴──────────────┴─────────────┘
  YouTube Page   Service Worker   Main UI      Quick Access
```

**4 Separate Entry Points** - Each with different capabilities:
- **Content**: Injects UI into YouTube
- **Background**: Service worker, orchestrates everything
- **Sidepanel**: Main React app with all features
- **Popup**: Quick access interface

**Key Decision:** HashRouter for extension contexts, BrowserRouter for web

---

## 🔥 Challenge 1: Cross-Domain Authentication (Auth-Sync)

### Problem
```
User logs in on pi-lens.pw.live (web app)
   ↓
Opens YouTube video
   ↓
❌ Extension doesn't know user is logged in
❌ Need to sync auth tokens across domains
```

**Challenges:**
- Extension runs on `youtube.com`
- Web app runs on `pi-lens.pw.live`
- Chrome Storage is extension-only
- LocalStorage is domain-specific
- Need bidirectional sync

### Solution: auth-sync Content Script

**Domain Filtering** - How it knows which domains to sync
```typescript
// Environment-based configuration
const allowedOriginsEnv = process.env.PUBLIC_ALLOWED_ORIGIN;
const allowedOrigins = allowedOriginsEnv.split(',').map(o => o.trim());
// Result: ['https://pi-lens.pw.live', 'https://stage-pi-lens.pw.live', 'http://localhost:3000']

// Only sync on allowed domains
const listenForLocalStorageChanges = () => {
  if (!allowedOrigins.includes(window.location.origin)) return;  // ← Guard

  // Only runs on pi-lens.pw.live, not on random websites
  window.addEventListener('storage', async (event) => {
    // Sync logic here
  });
};
```

**Why this matters:**
- ✅ Auth-sync runs on YouTube (to show extension UI)
- ✅ Auth-sync runs on pi-lens.pw.live (to sync tokens)
- ❌ Auth-sync does NOT sync on random websites (security)

**Dedicated Script** (`content/auth-sync.ts`)
```typescript
// Environment config (from build-time env vars)
const allowedOrigins = process.env.PUBLIC_ALLOWED_ORIGIN.split(',');
// ['https://pi-lens.pw.live', 'https://stage-pi-lens.pw.live', 'http://localhost:3000']

// 1. Extension → Website Sync (Works on ALL domains)
chrome.storage.local.onChanged.addListener((changes) => {
  if (changes.TOKEN_CONTEXT) {
    // Extension got new token (user logged in via popup)
    // Write to localStorage on ANY domain (YouTube, pi-lens, etc.)
    localStorage.setItem('TOKEN_CONTEXT', changes.TOKEN_CONTEXT.newValue);
    localStorage.setItem('user', changes.user.newValue);
  }
});

// 2. Website → Extension Sync (Only on ALLOWED domains)
window.addEventListener('storage', async (event) => {
  // 🔒 Security Guard: Only sync on pi-lens domains
  if (!allowedOrigins.includes(window.location.origin)) return;

  if (event.key === 'TOKEN_CONTEXT') {
    // Website got new token (user logged in via web)
    // Sync to extension storage
    await chrome.storage.local.set({
      TOKEN_CONTEXT: localStorage.getItem('TOKEN_CONTEXT'),
      user: localStorage.getItem('user')
    });
  }
});

// 3. Cross-tab sync (different tabs of same domain)
// 4. Visibility sync (for already-open tabs)
// 5. Periodic sync (every 2s as fallback)
// All with same allowedOrigins guard!
```

**Sync Scenarios Handled:**
```
1. User logs in via extension popup
   → Syncs to pi-lens.pw.live localStorage

2. User logs in via pi-lens.pw.live
   → Syncs to chrome.storage.local

3. Network hiccup causes missed sync
   → Periodic check (every 2s) catches it
```

**Two-Layer Security:**
1. **Manifest `matches`**: Chrome only injects script on these URLs
2. **`allowedOrigins` check**: Script only syncs localStorage on pi-lens domains

**Why Not Use Existing Auth SDKs?**

```typescript
// ❌ Can't use @pw-tech/web-sdk or standard auth libraries:
import { AuthSDK } from '@pw-tech/web-sdk';
const auth = new AuthSDK(); // Requires 'window' object

// Problem: Background service worker has NO window object!
// Error: "ReferenceError: window is not defined"
```

**Our Custom Solution:**
```typescript
// ✅ Built custom auth-sync for background worker compatibility
// - No window dependency
// - Works in service worker context
// - Syncs via chrome.storage and chrome.runtime
// - Handles all edge cases (sleep/wake, cross-tab, etc.)
```

**Trade-off:** More code, but full control over extension-specific auth flow

## 🔥 Challenge 2: CDN Bundling (Manifest V3)

### Problem
```html
<!-- ❌ REJECTED by Chrome Store -->
<script src="https://cdn.jsdelivr.net/katex/katex.min.js"></script>
<link href="https://cdn.jsdelivr.net/marked/marked.min.css" rel="stylesheet">
```

**Manifest V3 blocks ALL remote scripts** → Chrome Store rejection

**Why we need these libraries:**
- **KaTeX**: Renders LaTeX math equations ($\frac{d}{dx}$)
- **Marked**: Converts markdown to HTML

### Solution: Pre-Build Inlining Script

**What is "Inlining"?**

Traditional CDN Approach:
```html
<!-- Browser downloads at runtime -->
<script src="https://cdn.com/katex.js"></script>  ❌ Not allowed in MV3
```

Inline Approach:
```typescript
// Library code is a STRING CONSTANT in your source code
export const KATEX_JS = `function renderMath() { ... 350KB of code ... }`;
import { KATEX_JS } from './inlined-libraries';  ✅ Fully bundled
```

**Concept:** Convert external libraries → string constants → bundle them

---

**Step 1: The Script** (`scripts/inline-libraries.js`)
```javascript
// 1. Read libraries from node_modules as TEXT
const katexCss = fs.readFileSync("./node_modules/katex/dist/katex.min.css", "utf-8");
// Result: "body{font-size:16px}.katex{...}"  (24KB of CSS text)

const katexJs = fs.readFileSync("./node_modules/katex/dist/katex.min.js", "utf-8");
// Result: "!function(e,t){'object'==typeof exports..."  (350KB of JS text)

// 2. CRITICAL: Escape special characters for template literals
const escapeForJs = (str) => str
  .replace(/\\/g, "\\\\")      // Backslashes → Double backslashes
  .replace(/`/g, "\\`")         // Backticks → Escaped backticks
  .replace(/\${/g, "\\${");     // Template syntax → Escaped

// 3. Generate TypeScript file with escaped strings
fs.writeFileSync("src/shared/lib/utils/inlined-libraries.ts", `
  export const KATEX_CSS = \`${escapeForJs(katexCss)}\`;
  export const KATEX_JS = \`${escapeForJs(katexJs)}\`;
  export const MARKED_JS = \`${escapeForJs(markedJs)}\`;
`);
```

**Why Escaping is Critical:**

Without escaping:
```typescript
// Original KaTeX code contains backticks and ${...}
const code = "console.log(`Hello ${name}`)";

// ❌ BROKEN - generates invalid TypeScript:
export const KATEX_JS = `console.log(`Hello ${name}`)`;
//                                   ^ Breaks template literal!
```

With escaping:
```typescript
// Escaped version
const code = "console.log(\\`Hello \\${name}\\`)";

// ✅ VALID TypeScript:
export const KATEX_JS = `console.log(\`Hello \${name}\`)`;
//                                   ^ Now it's just text, not code!
```

**The Magic:**
```
Original library:       function render() { ... }
       ↓ (read as text)
String in memory:       "function render() { ... }"
       ↓ (escape special chars)
Safe string:            "function render() { ... }"  (with \\ \` \\${)
       ↓ (write to .ts file)
TypeScript constant:    export const LIB = `function render() { ... }`;
       ↓ (import in code)
Use as string:          document.write(`<script>${LIB}</script>`);
```

**Step 2: npm prebuild Hook**
```json
{
  "scripts": {
    "prebuild:prod": "npm run inline-libraries",  // ← Runs BEFORE build
    "build:prod": "rsbuild build"                  // ← Actual build
  }
}
```
When you run `npm run build:prod`, npm **automatically** runs `prebuild:prod` first!

**Step 3: Usage in Code**
```typescript
import { KATEX_CSS, KATEX_JS } from '@/shared/lib/inlined-libraries';

// For downloadable HTML files (no CDN needed!)
const html = `
  <html>
    <style>${KATEX_CSS}</style>        <!-- Inline CSS -->
    <script>${KATEX_JS}</script>       <!-- Inline JS -->
    <div>${content}</div>
  </html>
`;

// User downloads fully self-contained HTML - works offline forever!
```

**Build Flow:**
```
Developer: npm run build:prod
    ↓
npm auto-runs: npm run prebuild:prod
    ↓
inline-libraries.js reads from node_modules:
  - KaTeX CSS (24KB)
  - KaTeX JS (350KB)
  - Marked JS (48KB)
    ↓
Generates: inlined-libraries.ts (~434KB of string constants)
    ↓
rsbuild build bundles everything
    ↓
dist/ output:
  ✅ All JS is local (no CDN)
  ✅ Chrome Store approved
  ✅ Works offline
```

**Bonus: Lottie Animations**
```javascript
// Different approach for animations - static asset bundling
// rsbuild.config.ts
output: {
  copy: [
    // Copy Lottie library
    {
      from: "./src/content/lib/lottie_light.min.js",
      to: "./lottie_light.min.js"  // Bundle locally
    },
    // Copy animation files
    {
      from: "./src/content/assets",
      to: "./assets"
    }
  ]
}

// manifest.json - Make animations accessible to YouTube
"content_scripts": [{
  "js": ["lottie_light.min.js", "content/index.js"]  // Load from bundle
}],
"web_accessible_resources": [{
  "resources": [
    "assets/activeFloatingIcon.lottie",    // Accessible to page
    "assets/defaultFloatingIcon.lottie"
  ],
  "matches": ["https://www.youtube.com/*"]
}]
```

**Why different from KaTeX?**
- Lottie: Used in content script (YouTube page) → needs web_accessible_resources
- KaTeX: Used in extension UI + downloads → string inlining approach

**Result:**
- ✅ Zero CDN dependencies
- ✅ Chrome Store approved
- ✅ Fully offline-capable
- ✅ Downloaded files work forever (no external dependencies)
- ✅ Lottie animations work on YouTube pages

---

## 🔥 Challenge 3: State Across Isolated Contexts

### Problem
```
Content Script → Background Worker → Sidepanel
   (YouTube)      (Service Worker)     (React App)

❌ No shared memory
❌ Different JavaScript contexts
❌ React Context doesn't work
```

### Solution: Hybrid State Management

```typescript
// 1. Background Worker = Source of Truth
chrome.storage.local.set({ CURRENT_VIDEO_ENTITY: data });

// 2. Broadcast via Messages
chrome.runtime.sendMessage({
  action: "VIDEO_ENTITY_UPDATED",
  data: videoEntity
});

// 3. React Context for UI State
const ResourcesContext = createContext();

// 4. Sidepanel syncs from storage + messages
useEffect(() => {
  chrome.storage.local.get('CURRENT_VIDEO_ENTITY');
  chrome.runtime.onMessage.addListener(/* ... */);
}, []);
```

**Pattern:** Background orchestrates, Chrome Storage persists, Messages sync, Context for UI

---

## 🔥 Challenge 4: Real-Time Polls with WebSocket

### Problem
```
User watching video on YouTube
   ↓
Teacher creates poll for current timestamp
   ↓
❌ How to notify ALL watching users in real-time?
❌ Extension must show poll at exact timestamp
❌ Background worker can't have persistent WebSocket
```

**Challenges:**
- Service workers sleep after 30 seconds of inactivity
- Need to maintain socket connection across sleep/wake cycles
- Poll must appear at exact video timestamp
- Multiple tabs, same video = single socket connection

### Solution: Background-Managed WebSocket

```typescript
// background/socket/socketInstance.ts
let socket: Socket | null = null;
const activeConnections = new Map<string, Socket>();

export const connectSocket = (params: { videoId, userId, token }) => {
  // Reuse existing connection if available
  if (activeConnections.has(params.videoId)) {
    return activeConnections.get(params.videoId);
  }

  socket = new Socket(params.videoId, {
    reconnect: true,
    onPollReceived: (pollData) => {
      // Broadcast to sidepanel
      chrome.runtime.sendMessage({
        target: "sidepanel",
        action: "ACTIVE_POLL",
        data: pollData
      });
    }
  });

  activeConnections.set(params.videoId, socket);
  return socket;
};

// Handle service worker sleep/wake
chrome.runtime.onSuspend.addListener(() => {
  // Gracefully close sockets before sleep
  activeConnections.forEach(socket => socket.disconnect());
});
```

**Poll Flow:**
```
1. User opens video → Background connects WebSocket
   ↓
2. Teacher creates poll → Backend pushes via WebSocket
   ↓
3. Background receives poll → Broadcasts to sidepanel
   ↓
4. Sidepanel shows poll UI → User responds
   ↓
5. Response sent back via WebSocket → Backend records
```

**Handling Service Worker Sleep:**
```typescript
// Reconnect on wake
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId);
  const videoId = getVideoIdFromUrl(tab.url);

  if (videoId && !isSocketConnected(videoId)) {
    // Reconnect if socket was lost during sleep
    const { userId, token } = await getUserDetailsFromStorage();
    connectSocket({ videoId, userId, token });
  }
});
```

**Result:**
- ✅ Real-time poll notifications
- ✅ Survives service worker sleep cycles
- ✅ Connection reuse across tabs
- ✅ Automatic reconnection
- ✅ Graceful error handling

---

## 🚀 Future Improvements & Tech Debt

### 1. **Zustand for State Management + LocalStorage Persistence**
```typescript
// Main benefit: Automatic data persistence
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useSidepanelStore = create(
  persist(
    (set) => ({
      videoEntity: null,
      selectedCategory: null,
      setVideoEntity: (entity) => set({ videoEntity: entity })
    }),
    {
      name: 'sidepanel-storage',
      // Automatically persists to localStorage
      // Data survives page refresh, sidepanel close/open
    }
  )
);

// Benefits: No prop drilling, automatic persistence, better performance
```

### 2. **Better PDF Library**
```typescript
// Current: pdfjs-dist (large, complex)
// Future: React-PDF or lighter alternative
import { Document, Page } from 'react-pdf';

// Benefits: Smaller bundle, better rendering, simpler API
```

### 3. **Tech Debt: DOM Manipulation for Video Tag**
```typescript
// Current: Direct DOM queries for YouTube video element
const video = document.querySelector('video');

// Problem: Breaks when YouTube updates their DOM structure
// Future: YouTube IFrame API or more robust selectors
import { YouTubePlayer } from '@youtube/iframe-api';

// Benefits: Stable API, official support, less breakage
```

### 4. **Enhanced React Query**
```typescript
// Better caching & background refetching
const { data } = useQuery({
  queryKey: ['video-resources', videoId],
  staleTime: 5 * 60 * 1000
});
```

---

## 📊 Summary

### What We Built
✅ Multi-context Chrome extension (4 entry points)
✅ 100% Manifest V3 compliant (zero CDN)
✅ Cross-domain authentication sync
✅ Complex state management across isolated contexts
✅ Real-time WebSocket integration (polls, quizzes)
✅ LaTeX rendering in extension environment

### Key Technical Wins
- **Custom auth-sync** (couldn't use standard SDKs due to window dependency)
- **Pre-build inlining** solves Manifest V3 restrictions
- **WebSocket in service worker** with sleep/wake handling
- **Hybrid state** (Storage + Messages + Context) works across contexts
- **HashRouter** enables deep linking in extensions
- **Production-ready** with Google Analytics

### Next Evolution
- Zustand with localStorage persistence
- Better PDF library
- Improved video tag manipulation
- Analytics dashboard for learning insights

### Development Team
**Developers:**
- Roopak Gupta
- Nirmal Singh
- Shivam Jha


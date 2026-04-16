# Web auth state + extension sync

## Bidirectional login / logout (expected behaviour)

| Direction            | What happens                                                                                                                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web login**        | Tokens saved to page `localStorage` → `notifyExtensionToSyncAuthFromWebPage()` sends `SYNC_REQUEST` → content script copies to `chrome.storage.local` → extension is logged in.                                                    |
| **Extension login**  | `chrome.storage.local` updated (`TOKEN_CONTEXT` + `user`, often in two writes) → `auth-sync` debounced read pushes to page `localStorage` + `PI_LENS_AUTH_SYNC` → `useAuthExtensionBridge` hydrates Zustand → web shows logged in. |
| **Web logout**       | `clearAuthData()` clears storage + `LOGOUT_REQUEST` → content script `handleLogout` clears both sides + `LOGOUT_COMPLETE` → store `clearSession()`.                                                                                |
| **Extension logout** | Auth keys removed from `chrome.storage` → content script sees deletions → `handleLogout` on open tabs + `LOGOUT_COMPLETE` → web clears.                                                                                            |

## Source of truth

- **React UI:** Use `useAuthStore` from `@/web/stores/authStore` for “logged in”, `user`, and hydration (`authHydrated`). Do not add new `window.addEventListener("message", …)` handlers for extension auth; the single bridge is `AuthExtensionBridge` → `useAuthExtensionBridge`.
- **Persistence:** Unchanged. Tokens and user data still live in `localStorage` / `chrome.storage.local` via `@/shared/utils/storage` helpers. The content script in `src/extension/content/auth-sync.ts` keeps bidirectional sync with the web page.

## Storage keys (web / extension)

- **`TOKEN_CONTEXT`** — serialized token context (see `tokenStorage.ts`).
- **`user`** — user object (`StorageKeysTypes.USER`).
- **`token`**, **`refresh_token`**, **`randomId`**, **`deviceId`**, **`onboarding_status`** — as in `StorageKeysTypes` (`auth.types.ts`).

`clearAuthData()` clears local auth keys; after calling it from web code, also call `useAuthStore.getState().clearSession()` so the UI matches storage (until reload).

## `postMessage` bridge

- Protocol: `@/shared/messaging/web-extension-protocol.ts` — `PI_LENS_MESSAGE_SOURCE`, `PI_LENS_EXTENSION_TO_WEB_TYPES` (e.g. `AUTH_SYNC`, `LOGOUT_COMPLETE`), `PI_LENS_WEB_TO_EXTENSION_TYPES`.
- Extension → web messages are validated with `isValidExtensionToWebMessage`, `isSameWindowMessage` (no iframe relay), and origin checks in `useAuthExtensionBridge` / `waitForAuthSync`.
- **Profile-only updates:** If the access token is unchanged but `user` JSON changes, `auth-sync.ts` still syncs extension ↔ web; sidepanel `useIsLoggedIn` listens for `chrome.storage` `user` changes and refetches `getUser()`.

### Web → extension (same tab)

The `storage` event does **not** fire in the tab that called `localStorage.setItem`, so the content script cannot rely on `listenForLocalStorageChanges` for login in the same tab. After persisting auth on the **website** (localStorage path), call **`notifyExtensionToSyncAuthFromWebPage()`** — it sends `PI_LENS_SYNC_REQUEST` so `auth-sync.ts` reads `TOKEN_CONTEXT` / `user` and writes `chrome.storage.local` immediately. It no-ops when `chrome.storage.local` is already in use (extension UI). Login and token refresh already invoke this from `verification.service` and `token-manager`.

## Environment

- **`PUBLIC_ALLOWED_ORIGIN`** — comma-separated allowlist used by the extension auth-sync script (must include the web app origin for each deployed environment). See `.env.*` files.
- **Local dev:** Use **`http://localhost:3000` only** (`rsbuild.config.ts` sets `server.port: 3000`). That origin must be in `PUBLIC_ALLOWED_ORIGIN` on the **built extension** (rebuild/reload after env changes). Do not use `http://127.0.0.1:3000` — it is not in `manifest.json` content_scripts and the allowlist does not include it.

## Manual smoke checklist

- Web login → extension reflects session.
- Extension login → web header / landing update without full refresh.
- Web logout → extension storage clears; `LOGOUT_COMPLETE` path still updates the store.
- New tab: `waitForAuthSync` + protected routes behave after cold load.

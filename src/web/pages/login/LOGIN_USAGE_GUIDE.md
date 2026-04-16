# Login Component - Usage Guide

## Overview

The Login component is a flexible, configurable authentication UI that works seamlessly in both **web applications** (as a modal) and **Chrome extensions** (as a full page). It automatically adapts to the platform and provides a unified authentication experience.

## Key Features

✅ **Dual Mode Support**: Works as modal overlay or full page
✅ **Platform Detection**: Auto-detects Chrome extension vs web context
✅ **Conditional Carousel**: Shows/hides carousel based on configuration
✅ **Storage Abstraction**: Uses Chrome storage in extensions, localStorage in web
✅ **Custom Callbacks**: Flexible success/close handlers
✅ **Responsive Design**: Optimized for both mobile and desktop

## Architecture

```
LoginModal (index.tsx)
  ├─ LoginProvider (context with config)
  │   ├─ Platform detection
  │   ├─ Storage abstraction
  │   └─ Navigation handling
  └─ LoginModalContent
      ├─ Carousel (conditional)
      ├─ PhoneInputScreen / OTPScreen
      ├─ HelpModal
      └─ TermsModal
```

## Usage Examples

### 1. Web Application - Modal Mode

Display login as an overlay modal with carousel on landing page.

```tsx
import { useState } from 'react';
import { Modal, ModalBody } from '@pw-tech/omni-ui';
import LoginModal from '@/app/pages/loginnew';

const LandingPage = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsModalOpen(true)}>
        Login
      </button>

      {isModalOpen && (
        <Modal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)}
          size="large"
        >
          <ModalBody>
            <LoginModal 
              config={{
                mode: 'modal',
                showCarousel: true,
                onClose: () => setIsModalOpen(false),
                onSuccess: async () => {
                  setIsModalOpen(false);
                  // Refresh user data or redirect
                }
              }}
            />
          </ModalBody>
        </Modal>
      )}
    </>
  );
};
```

### 2. Chrome Extension - Full Page Mode

Display login as a dedicated page without carousel.

```tsx
// In extension popup or sidepanel
import LoginModal from '@/app/pages/loginnew';

const ExtensionLoginPage = () => {
  return (
    <LoginModal 
      config={{
        mode: 'page',
        showCarousel: false,
        onSuccess: async (data) => {
          // Handle successful login in extension
          console.log('User logged in:', data.user);
          // Navigate to extension home
          chrome.runtime.sendMessage({ type: 'USER_LOGGED_IN' });
        }
      }}
    />
  );
};
```

### 3. Auto-Detect Platform (Recommended)

Let the component automatically detect and configure itself. **This is now the default behavior when no config is provided!**

```tsx
import LoginModal from '@/app/pages/loginnew';

const LoginPage = () => {
  // No config needed! Auto-detects platform by default
  return <LoginModal />;
  
  // Or with custom success handler:
  return (
    <LoginModal 
      config={{
        onSuccess: async (data) => {
          // This works in both web and extension!
          console.log('Login success:', data.userType);
        }
      }}
    />
  );
};
```

### 4. Route Configuration

#### Web Application Routes
```tsx
// src/app/routes/RouteList.tsx
import { Route } from "react-router-dom";
import LoginModal from "@/app/pages/loginnew";

const RouteList = (
  <>
    <Route 
      path="/login" 
      element={
        <LoginModal 
          config={{ 
            mode: 'page',
            autoDetectPlatform: true 
          }} 
        />
      } 
    />
  </>
);
```

#### Extension Routes
```tsx
// In extension manifest or routing
{
  "chrome_url_overrides": {
    "login": "login.html"
  }
}

// login.html renders:
<LoginModal config={{ mode: 'page', showCarousel: false }} />
```

## Configuration Options

### `LoginConfig` Interface

```typescript
interface LoginConfig {
  /**
   * Display mode: 'modal' or 'page'
   * @default 'modal'
   */
  mode?: 'modal' | 'page';
  
  /**
   * Whether to show the carousel/banner
   * @default true
   */
  showCarousel?: boolean;
  
  /**
   * Custom success callback
   * Receives user data and access token
   */
  onSuccess?: (data: LoginSuccessData) => void | Promise<void>;
  
  /**
   * Custom close callback (modal mode)
   */
  onClose?: () => void;
  
  /**
   * Show close button in modal
   * @default true
   */
  showCloseButton?: boolean;
  
  /**
   * Custom redirect path after login
   */
  redirectPath?: string;
  
  /**
   * Additional CSS classes
   */
  className?: string;
  
  /**
   * Auto-detect platform and configure
   * Overrides mode and showCarousel
   * @default false
   */
  autoDetectPlatform?: boolean;
}
```

### `LoginSuccessData` Interface

```typescript
interface LoginSuccessData {
  user: User;                    // User object with profile data
  accessToken: string;           // JWT access token
  redirectPath?: string;         // Suggested redirect path
  userType: 'new' | 'existing' | 'pw-existing';
}
```

## Platform-Specific Behavior

### Web Application
- Uses `localStorage` for data persistence
- Navigation via `window.location.href`
- Full carousel displayed by default
- Modal overlay on landing pages

### Chrome Extension
- Uses `chrome.storage.local` for data persistence
- Extension-aware navigation
- Carousel hidden by default (space optimization)
- Full page in popup/sidepanel

## Storage Layer

The component uses an abstracted storage layer that automatically detects the platform:

```typescript
// src/shared/utils/storage.utils.ts
const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage;

// Automatically uses chrome.storage or localStorage
await setStorageItem('auth_context', tokenContext);
const user = await getStorageItem('user');
```

## Navigation Handling

Platform-aware navigation utilities:

```typescript
import { getNavigationHandler } from '@/shared/utils/platform.utils';

const navigation = getNavigationHandler();

// Works correctly in both web and extension
navigation.navigate('/home');
navigation.reload();
```

## API Integration

The authentication service automatically uses the correct storage:

```typescript
// src/shared/services/api.service.ts
import { setTokenContext, setUser } from '@/shared/utils/storage.utils';

// Stores in chrome.storage (extension) or localStorage (web)
await setTokenContext(response.token_context);
await setUser(response.user);
```

## Best Practices

### 1. Use Auto-Detection for Universal Components
```tsx
// Works everywhere!
<LoginModal config={{ autoDetectPlatform: true }} />
```

### 2. Custom Success Handlers for Complex Flows
```tsx
<LoginModal 
  config={{
    onSuccess: async (data) => {
      if (data.userType === 'new') {
        // Custom onboarding flow
      } else {
        // Direct to dashboard
      }
    }
  }}
/>
```

### 3. Modal Mode for Web Landing Pages
```tsx
// Wrap in your modal component
<Modal isOpen={showLogin}>
  <LoginModal config={{ mode: 'modal', showCarousel: true }} />
</Modal>
```

### 4. Page Mode for Extension
```tsx
// Full page in extension
<LoginModal config={{ mode: 'page', showCarousel: false }} />
```

## Styling Customization

### Custom Container Classes
```tsx
<LoginModal 
  config={{
    mode: 'page',
    className: 'shadow-2xl rounded-lg border border-gray-700'
  }}
/>
```

### Override Carousel Visibility
```tsx
// Show carousel even in page mode
<LoginModal 
  config={{
    mode: 'page',
    showCarousel: true  // Explicitly enable
  }}
/>
```

## Testing

### Test Web Modal
```bash
# Start dev server
pnpm dev

# Navigate to landing page
# Click "Login" button
# Modal should open with carousel
```

### Test Extension Page
```bash
# Build extension
pnpm build:extension

# Load in Chrome
# Navigate to /login route
# Should show full page without carousel
```

## Migration Guide

### From Old Login Component

**Before:**
```tsx
import Login from '@/app/pages/login';
<Login />
```

**After:**
```tsx
import LoginModal from '@/app/pages/loginnew';
<LoginModal config={{ autoDetectPlatform: true }} />
```

### From Hardcoded Navigation

**Before:**
```tsx
// In LoginContext
window.location.href = '/home';
```

**After:**
```tsx
// Uses navigation handler
const navigation = getNavigationHandler();
navigation.navigate('/home');
```

## Troubleshooting

### Carousel Not Hiding in Extension
```tsx
// Explicitly set showCarousel
<LoginModal config={{ showCarousel: false }} />
```

### Storage Not Persisting in Extension
```typescript
// Check manifest.json has permission
{
  "permissions": ["storage"]
}
```

### Navigation Not Working
```typescript
// Use platform-aware navigation
import { getNavigationHandler } from '@/shared/utils/platform.utils';
const nav = getNavigationHandler();
nav.navigate('/path');
```

## Related Files

- **Component**: `/src/app/pages/loginnew/index.tsx`
- **Context**: `/src/app/pages/loginnew/context/LoginContext.tsx`
- **Types**: `/src/app/pages/loginnew/types/login-config.types.ts`
- **Storage**: `/src/shared/utils/storage.utils.ts`
- **Platform**: `/src/shared/utils/platform.utils.ts`
- **API Service**: `/src/shared/services/api.service.ts`

## Support

For issues or questions:
1. Check the implementation examples above
2. Review the type definitions
3. Inspect browser console for errors
4. Check chrome.storage permissions (extension)

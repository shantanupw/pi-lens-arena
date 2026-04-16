# Login Component

A flexible, platform-aware authentication component that works seamlessly in both web applications and Chrome extensions.

## Quick Start

### Simple Usage (Auto-Detects Platform)
```tsx
import LoginModal from '@/app/pages/loginnew';

// That's it! Automatically configures for web or extension
<LoginModal />
```

### Web Modal Usage (Explicit)
```tsx
import LoginModal from '@/app/pages/loginnew';

<LoginModal config={{ 
  mode: 'modal', 
  showCarousel: true 
}} />
```

### Extension Page Usage (Explicit)
```tsx
import LoginModal from '@/app/pages/loginnew';

<LoginModal config={{ 
  mode: 'page', 
  showCarousel: false 
}} />
```

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `mode` | `'modal' \| 'page'` | `'modal'` | Display as modal or full page |
| `showCarousel` | `boolean` | `true` | Show/hide left carousel panel |
| `autoDetectPlatform` | `boolean` | `false` | Auto-configure based on environment |
| `onSuccess` | `function` | - | Custom callback after successful login |
| `onClose` | `function` | - | Custom callback for closing modal |
| `redirectPath` | `string` | - | Custom redirect after login |
| `className` | `string` | - | Additional CSS classes |

## Key Features

✅ Single component for web and extension  
✅ Automatic platform detection  
✅ Carousel conditionally rendered  
✅ Chrome storage in extensions  
✅ localStorage in web apps  
✅ Platform-aware navigation  
✅ Custom success handlers  
✅ TypeScript support  

## Documentation

- **[Complete Usage Guide](./LOGIN_USAGE_GUIDE.md)** - Comprehensive examples and patterns
- **[Implementation Summary](./OPTIMIZATION_SUMMARY.md)** - Architecture and design decisions

## Example: Complete Web Integration

```tsx
import { useState } from 'react';
import { Modal, ModalBody } from '@pw-tech/omni-ui';
import LoginModal from '@/app/pages/loginnew';

const MyPage = () => {
  const [showLogin, setShowLogin] = useState(false);

  return (
    <>
      <button onClick={() => setShowLogin(true)}>Login</button>
      
      {showLogin && (
        <Modal isOpen={showLogin} onClose={() => setShowLogin(false)}>
          <ModalBody>
            <LoginModal 
              config={{
                mode: 'modal',
                showCarousel: true,
                onSuccess: async (data) => {
                  console.log('Logged in:', data.user);
                  setShowLogin(false);
                },
                onClose: () => setShowLogin(false)
              }}
            />
          </ModalBody>
        </Modal>
      )}
    </>
  );
};
```

## Example: Extension Integration

```tsx
import LoginModal from '@/app/pages/loginnew';

const ExtensionLogin = () => {
  return (
    <LoginModal 
      config={{
        mode: 'page',
        showCarousel: false,
        onSuccess: async (data) => {
          // Store in chrome.storage
          chrome.runtime.sendMessage({
            type: 'LOGIN_SUCCESS',
            user: data.user
          });
        }
      }}
    />
  );
};
```

## Platform Detection

The component automatically detects if it's running in a Chrome extension:

```typescript
// Detects chrome.storage availability
if (typeof chrome !== 'undefined' && chrome.storage) {
  // Extension context - uses chrome.storage
} else {
  // Web context - uses localStorage
}
```

## Project Structure

```
src/app/pages/loginnew/
├── index.tsx                    # Main component
├── exports.ts                   # Module exports
├── context/
│   └── LoginContext.tsx         # State management
├── types/
│   └── login-config.types.ts    # TypeScript types
├── components/
│   ├── Carousel.tsx             # Left panel carousel
│   ├── PhoneInputScreen.tsx     # Phone input UI
│   ├── OTPScreen.tsx            # OTP verification UI
│   ├── HelpModal.tsx            # Help dialog
│   └── TermsModal.tsx           # Terms & Privacy
├── LOGIN_USAGE_GUIDE.md         # Detailed usage guide
├── OPTIMIZATION_SUMMARY.md      # Implementation details
└── README.md                    # This file
```

## API Integration

The component uses the existing API service which already handles:
- Chrome storage vs localStorage abstraction
- Token management
- User profile storage
- Platform-aware navigation

No API changes were needed for this optimization.

## Related Utilities

**Platform Detection**: `src/shared/utils/platform.utils.ts`
```typescript
import { isExtensionContext, getNavigationHandler } from '@/shared/utils/platform.utils';
```

**Storage Abstraction**: `src/shared/utils/storage.utils.ts`
```typescript
import { getStorageItem, setStorageItem } from '@/shared/utils/storage.utils';
```

## Migration from Old Component

```diff
- import Login from '@/app/pages/login';
+ import LoginModal from '@/app/pages/loginnew';

- <Login />
+ <LoginModal config={{ autoDetectPlatform: true }} />
```

## Support

For detailed examples, troubleshooting, and advanced usage patterns, see [LOGIN_USAGE_GUIDE.md](./LOGIN_USAGE_GUIDE.md).

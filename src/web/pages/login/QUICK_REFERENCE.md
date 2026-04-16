# Login Component - Quick Reference Card

## 📦 Import

```tsx
import LoginModal from '@/app/pages/loginnew';
import type { LoginConfig, LoginSuccessData } from '@/app/pages/loginnew/types/login-config.types';
```

## 🚀 Quick Usage

### Auto-Detect (Default & Recommended)
```tsx
// Just use it - auto-detects platform!
<LoginModal />
```

### Web Modal (Explicit)
```tsx
<LoginModal config={{ mode: 'modal', showCarousel: true }} />
```

### Extension Page (Explicit)
```tsx
<LoginModal config={{ mode: 'page', showCarousel: false }} />
```

## ⚙️ Configuration Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'modal' \| 'page'` | `'modal'` | Display mode |
| `showCarousel` | `boolean` | `true` | Show left panel |
| `autoDetectPlatform` | `boolean` | `false` | Auto-configure |
| `onSuccess` | `(data: LoginSuccessData) => void` | - | Success callback |
| `onClose` | `() => void` | - | Close callback |
| `redirectPath` | `string` | - | Custom redirect |
| `className` | `string` | - | Extra CSS classes |
| `showCloseButton` | `boolean` | `true` | Show close btn |

## 📊 Success Data

```typescript
interface LoginSuccessData {
  user: User;                    // User profile
  accessToken: string;           // JWT token
  redirectPath?: string;         // Suggested path
  userType: 'new' | 'existing' | 'pw-existing';
}
```

## 🎯 Common Patterns

### Pattern 1: Modal with Close Handler
```tsx
const [show, setShow] = useState(false);

<Modal isOpen={show} onClose={() => setShow(false)}>
  <LoginModal config={{
    mode: 'modal',
    onClose: () => setShow(false),
    onSuccess: () => setShow(false)
  }} />
</Modal>
```

### Pattern 2: Extension Full Page
```tsx
<LoginModal config={{
  mode: 'page',
  showCarousel: false,
  onSuccess: async (data) => {
    chrome.runtime.sendMessage({ type: 'LOGIN', user: data.user });
  }
}} />
```

### Pattern 3: Custom Redirect
```tsx
<LoginModal config={{
  onSuccess: async (data) => {
    if (data.userType === 'new') navigate('/onboarding');
    else navigate('/dashboard');
  }
}} />
```

## 🔧 Platform Detection

```typescript
import { isExtensionContext, getPlatformType } from '@/shared/utils/platform.utils';

if (isExtensionContext()) {
  // Running in Chrome extension
} else {
  // Running in web browser
}
```

## 💾 Storage

Automatically uses:
- **Extension**: `chrome.storage.local`
- **Web**: `localStorage`

```typescript
import { getStorageItem, setStorageItem } from '@/shared/utils/storage.utils';

// Works in both contexts
await setStorageItem('key', value);
const data = await getStorageItem('key');
```

## 🧭 Navigation

```typescript
import { getNavigationHandler } from '@/shared/utils/platform.utils';

const nav = getNavigationHandler();
nav.navigate('/home');  // Platform-aware
nav.reload();           // Platform-aware
```

## 📱 Responsive Classes

Component automatically applies responsive classes:

| Mode | Classes |
|------|---------|
| Modal | `max-h-[600px] flex-col md:flex-row` |
| Page | `min-h-screen flex-row` |

## ✅ Checklist

### For Web Application
- [ ] Import LoginModal
- [ ] Wrap in Modal component
- [ ] Set `mode: 'modal'`
- [ ] Set `showCarousel: true`
- [ ] Add `onClose` handler
- [ ] Add `onSuccess` handler

### For Extension
- [ ] Import LoginModal
- [ ] Set `mode: 'page'`
- [ ] Set `showCarousel: false`
- [ ] Add `onSuccess` with chrome.runtime.sendMessage
- [ ] Verify chrome.storage permission in manifest

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Carousel showing in extension | Set `showCarousel: false` |
| Storage not persisting | Check manifest permissions |
| Navigation not working | Use `getNavigationHandler()` |
| Modal not closing | Add `onClose` handler |

## 📚 Documentation

- **[README.md](./README.md)** - Overview & quick start
- **[LOGIN_USAGE_GUIDE.md](./LOGIN_USAGE_GUIDE.md)** - Complete guide
- **[OPTIMIZATION_SUMMARY.md](./OPTIMIZATION_SUMMARY.md)** - Technical details
- **[examples/](./examples/)** - Code examples

## 🔗 Related Files

```
src/
├── app/pages/loginnew/
│   ├── index.tsx                       # Main component
│   ├── context/LoginContext.tsx        # State management
│   ├── types/login-config.types.ts     # TypeScript types
│   └── examples/                       # Usage examples
├── shared/utils/
│   ├── platform.utils.ts               # Platform detection
│   └── storage.utils.ts                # Storage abstraction
└── shared/services/
    └── api.service.ts                  # Authentication API
```

## 💡 Tips

1. **Always use `autoDetectPlatform: true`** for universal components
2. **Provide `onSuccess` callback** for custom flows
3. **Hide carousel in extensions** to save space
4. **Use platform utils** for navigation
5. **Check storage permissions** in extension manifest

---

**Need help?** Check [LOGIN_USAGE_GUIDE.md](./LOGIN_USAGE_GUIDE.md) for detailed examples!

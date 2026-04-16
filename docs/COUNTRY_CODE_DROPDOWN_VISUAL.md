# Country Code Dropdown - Visual Guide

## Component Structure

### Phone Input (Closed State)
```
┌────────────────────────────────────────────────┐
│  🇮🇳 IN +91  ▼  │  Enter your number here     │
└────────────────────────────────────────────────┘
```

### Phone Input (Open State)
```
┌────────────────────────────────────────────────┐
│  🇮🇳 IN +91  ▲  │  Enter your number here     │
└────────────────────────────────────────────────┘
┌────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────┐  │
│  │ 🔍 Search for country                    │  │
│  └──────────────────────────────────────────┘  │
├────────────────────────────────────────────────┤
│  🇦🇩 AD +376        Andorra                   │
│  🇦🇪 AE +971        United Arab Emirates      │
│  🇦🇫 AF +93         Afghanistan               │
│  🇦🇬 AG +1268       Antigua and Barbuda       │
│  🇦🇮 AI +1 264      Anguilla                  │
│  🇦🇱 AL +355        Albania                   │
│  🇦🇲 AM +374        Armenia                   │
│  🇦🇴 AO +244        Angola                    │
│  🇦🇷 AR +54         Argentina                 │
│  🇦🇸 AS +1 684      American Samoa            │
│  🇦🇹 AT +43         Austria                   │
│  🇦🇺 AU +61         Australia                 │
│  ...                                           │
└────────────────────────────────────────────────┘
```

### With Search Active
```
┌────────────────────────────────────────────────┐
│  🇮🇳 IN +91  ▲  │  Enter your number here     │
└────────────────────────────────────────────────┘
┌────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────┐  │
│  │ 🔍 india                              ✕ │  │
│  └──────────────────────────────────────────┘  │
├────────────────────────────────────────────────┤
│  🇮🇳 IN +91         India                     │
└────────────────────────────────────────────────┘
```

## Color Scheme (Dark Mode)

- **Background**: `#1a1a1a` (Dark gray)
- **Borders**: `#404040` (Neutral-700)
- **Text Primary**: `#ffffff` (White)
- **Text Secondary**: `#a3a3a3` (Neutral-400)
- **Hover**: `#262626` (Neutral-800)
- **Selected**: `#262626` (Neutral-800)
- **Search Icon**: `#7B7F86` (Gray)

## Interactive States

### Button States
1. **Default**: Border-right separator, white text
2. **Hover**: Subtle background overlay `bg-neutral-800/30`
3. **Disabled**: 50% opacity, no pointer events
4. **Loading**: Shows "Loading..." text

### Dropdown States
1. **Closed**: Not rendered in DOM
2. **Open**: Appears with fade-in animation
3. **Search Focus**: Border highlight on search box
4. **Country Hover**: Background changes to `neutral-800`
5. **Country Selected**: Background persists as `neutral-800`

## Keyboard Navigation

1. **Tab**: Focus country selector button
2. **Enter/Space**: Open dropdown
3. **Type**: Auto-focus search and filter
4. **Escape**: Close dropdown (future enhancement)
5. **Arrow Keys**: Navigate countries (future enhancement)

## Mobile Considerations

- Dropdown scrolls independently
- Max height: 300px with overflow scroll
- Touch-friendly tap targets (48px height)
- Search input auto-focuses for quick filtering

## Accessibility Features

- Semantic `<button>` for country selector
- Proper `type="button"` to prevent form submission
- Disabled state properly conveyed
- Click outside to close behavior
- Clear visual focus states
- Descriptive placeholders

## Implementation Details

### Component Hierarchy
```
PhoneInputScreen
├── Country Selector Button
│   ├── Flag Emoji (selectedCountry.e)
│   ├── Country Code (selectedCountry.c)
│   ├── Dial Code (countryCode)
│   └── Chevron Icon (rotates when open)
└── CountryCodeDropdown
    ├── Search Box
    │   ├── Search Icon
    │   ├── Input Field
    │   └── Clear Button (conditional)
    └── Country List (scrollable)
        └── Country Items
            ├── Flag + Code + Dial
            └── Country Name
```

### State Management
- `isDropdownOpen`: Controls dropdown visibility
- `searchQuery`: Filters country list
- `selectedCountry`: Current selection from LoginContext
- `countries`: Full list from LoginContext
- `isLoadingCountries`: Loading state from LoginContext

## Data Flow

1. **On Mount**: LoginContext fetches countries from CDN
2. **User Clicks**: `setIsDropdownOpen(true)` → Dropdown appears
3. **User Searches**: `setSearchQuery()` → List filters
4. **User Selects**: `onCountrySelect()` → Updates countryCode, clears phone
5. **Click Outside**: `onClose()` → Dropdown closes

## API Integration

- **Endpoint**: `https://static.pw.live/auth-fe/assets/json/app-constants.json`
- **Cache**: Results cached after first fetch
- **Fallback**: 8 default countries if fetch fails
- **Error Handling**: Silent fallback, logs to console

# Country Code Dropdown Implementation

## Overview
Implemented a dynamic country code dropdown using the same data source as `auth-web-sdk`, fetching from PhysicsWallah's CDN.

## Files Created/Modified

### New Files
1. **`types/country.types.ts`** - TypeScript interface for Country data
2. **`utils/countryUtils.ts`** - Utility functions for fetching and managing countries
3. **`components/CountryCodeDropdown.tsx`** - Dropdown component with search functionality

### Modified Files
1. **`context/LoginContext.tsx`** - Added country data state and fetching logic
2. **`components/PhoneInputScreen.tsx`** - Replaced hardcoded select with dynamic dropdown

## Data Structure
Countries are fetched from: `https://static.pw.live/auth-fe/assets/json/app-constants.json`

Each country object has:
```typescript
{
  c: string; // Country code (e.g., "IN", "US")
  e: string; // Emoji flag (e.g., "🇮🇳")
  n: string; // Country name (e.g., "India")
  d: string; // Dial code (e.g., "+91")
}
```

## Features

### CountryCodeDropdown Component
- **Search functionality**: Filter countries by name, code, or dial code
- **Visual indicators**: Shows flag emoji, country code, and dial code
- **Keyboard support**: Auto-focus search on open
- **Click outside to close**: Automatic dropdown closure
- **Responsive design**: Matches existing UI design system
- **Loading states**: Handles loading and error states gracefully

### LoginContext Updates
- Fetches countries on mount
- Provides default fallback countries if fetch fails
- Caching implemented to prevent repeated API calls
- Exposes `countries` and `isLoadingCountries` to components

### PhoneInputScreen Updates
- Replaced `<select>` with custom button + dropdown
- Shows flag emoji, country code, and dial code
- Clears phone number when country changes
- Smooth animations and transitions
- Disabled state during loading

## Key Utilities

### `fetchCountries()`
- Fetches from PW CDN
- Caches results
- Returns fallback list on error

### `getDefaultCountries()`
- Provides 8 common countries as fallback
- Includes: India, US, UK, Australia, Japan, UAE, Canada, Singapore

### `searchCountries()`
- Filters by name, dial code, or country code
- Case-insensitive search

### `findCountryByDialCode()` & `findCountryByCode()`
- Helper functions to locate specific countries

## UI/UX Improvements
1. **Visual Consistency**: Matches PhysicsWallah's design system
2. **Better UX**: Shows flag emoji for quick visual identification
3. **Search**: Users can quickly find any country
4. **Accessibility**: Proper button semantics and keyboard navigation
5. **Performance**: Cached data, single API call

## Testing Checklist
- [ ] Dropdown opens/closes correctly
- [ ] Search filters countries properly
- [ ] Country selection updates state
- [ ] Phone number clears on country change
- [ ] Click outside closes dropdown
- [ ] Loading state displays correctly
- [ ] Fallback countries work if API fails
- [ ] Works in both modal and page modes
- [ ] Works in extension context

## Future Enhancements
- Add country code validation based on phone number format
- Add support for countries with multiple dial codes
- Store user's last selected country in localStorage
- Add auto-detection based on IP geolocation
- Add keyboard arrow navigation in dropdown list

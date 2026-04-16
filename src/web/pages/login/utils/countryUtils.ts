import { Country } from '../types/country.types';

const COUNTRY_CODES_URL = 'https://static.pw.live/auth-fe/assets/json/app-constants.json';

let cachedCountries: Country[] | null = null;

/**
 * Fetches country codes from the PW static CDN
 * Results are cached after first fetch
 */
export async function fetchCountries(): Promise<Country[]> {
  if (cachedCountries) {
    return cachedCountries;
  }

  try {
    const response = await fetch(COUNTRY_CODES_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch countries: ${response.statusText}`);
    }
    const data: Country[] = await response.json();
    cachedCountries = data;
    return data;
  } catch (error) {
    console.error('Error fetching country codes:', error);
    // Return a fallback list with common countries
    return getDefaultCountries();
  }
}

/**
 * Default fallback country list
 */
export function getDefaultCountries(): Country[] {
  return [
    { c: "IN", e: "🇮🇳", n: "India", d: "+91" },
    { c: "US", e: "🇺🇸", n: "United States", d: "+1" },
    { c: "GB", e: "🇬🇧", n: "United Kingdom", d: "+44" },
    { c: "AU", e: "🇦🇺", n: "Australia", d: "+61" },
    { c: "JP", e: "🇯🇵", n: "Japan", d: "+81" },
    { c: "AE", e: "🇦🇪", n: "United Arab Emirates", d: "+971" },
    { c: "CA", e: "🇨🇦", n: "Canada", d: "+1" },
    { c: "SG", e: "🇸🇬", n: "Singapore", d: "+65" },
  ];
}

/**
 * Find country by dial code
 */
export function findCountryByDialCode(countries: Country[], dialCode: string): Country | undefined {
  return countries.find(c => c.d === dialCode);
}

/**
 * Find country by country code
 */
export function findCountryByCode(countries: Country[], code: string): Country | undefined {
  return countries.find(c => c.c === code);
}

/**
 * Search countries by name or dial code
 */
export function searchCountries(countries: Country[], query: string): Country[] {
  const lowerQuery = query.toLowerCase();
  return countries.filter(country => 
    country.n.toLowerCase().includes(lowerQuery) ||
    country.d.includes(lowerQuery) ||
    country.c.toLowerCase().includes(lowerQuery)
  );
}

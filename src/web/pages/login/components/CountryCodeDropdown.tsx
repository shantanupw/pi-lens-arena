import { useState, useRef, useEffect } from 'react';
import { Country } from '../types/country.types';
import { searchCountries } from '../utils/countryUtils';

interface CountryCodeDropdownProps {
  countries: Country[];
  selectedDialCode: string;
  onCountrySelect: (country: Country) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const CountryCodeDropdown = ({
  countries,
  selectedDialCode,
  onCountrySelect,
  isOpen,
  onClose
}: CountryCodeDropdownProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredCountries = searchQuery
    ? searchCountries(countries, searchQuery)
    : countries;

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Focus search input when opened
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Clear search when closed
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCountryClick = (country: Country) => {
    onCountrySelect(country);
    onClose();
    setSearchQuery('');
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute top-full left-0 mt-1 w-full bg-[#1a1a1a] border border-neutral-700 rounded-lg shadow-lg z-50 max-h-[220px] overflow-hidden flex flex-col"
    >
      {/* Search Box */}
      <div className="sticky top-0 bg-[#1a1a1a] border-b border-neutral-700 p-3">
        <div className="flex items-center gap-2 bg-transparent border border-neutral-700 rounded-lg px-3 py-2">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="flex-shrink-0"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M7 1.5C3.96243 1.5 1.5 3.96243 1.5 7C1.5 10.0376 3.96243 12.5 7 12.5C8.51899 12.5 9.89296 11.8852 10.8891 10.8891C11.8852 9.89296 12.5 8.51899 12.5 7C12.5 3.96243 10.0376 1.5 7 1.5ZM0 7C0 3.13401 3.13401 0 7 0C10.866 0 14 3.13401 14 7C14 8.66252 13.4197 10.1906 12.4517 11.3911L15.7803 14.7197C16.0732 15.0126 16.0732 15.4874 15.7803 15.7803C15.4874 16.0732 15.0126 16.0732 14.7197 15.7803L11.3911 12.4517C10.1906 13.4197 8.66252 14 7 14C3.13401 14 0 10.866 0 7Z"
              fill="#7B7F86"
            />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search for country"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-white text-sm border-none outline-none placeholder:text-neutral-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-neutral-400 hover:text-white text-lg leading-none cursor-pointer bg-transparent border-none p-0"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Country List */}
      <div className="overflow-y-auto flex-1">
        {filteredCountries.length === 0 ? (
          <div className="p-4 text-center text-neutral-400 text-sm">
            No countries found
          </div>
        ) : (
          filteredCountries.map((country) => (
            <div
              key={country.c}
              onClick={() => handleCountryClick(country)}
              className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors duration-150 hover:bg-neutral-800 ${
                country.d === selectedDialCode ? 'bg-neutral-800' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{country.e}</span>
                <div className="flex items-center gap-2">
                  <span className="text-white text-sm font-medium">
                    {country.c}
                  </span>
                  <span className="text-white text-sm">{country.d}</span>
                </div>
              </div>
              <span className="text-neutral-400 text-sm">{country.n}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

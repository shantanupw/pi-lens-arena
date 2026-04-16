import { DropdownMenu, Typography } from "@pw-tech/omni-ui";
import { useState, useRef, useEffect } from "react";

interface SelectFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  options?: Array<{ value: string; displayName: string; [key: string]: any }>;
  isMultiSelect?: boolean;
  selectedValues?: string[];
}

const SelectField = (props: SelectFieldProps) => {
  const {
    label,
    value,
    placeholder = "Select option",
    onChange,
    options = [],
    isMultiSelect = false,
    selectedValues = [],
  } = props;

  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Convert config options to dropdown format
  const dropdownOptions = options.map((opt) => ({
    label: opt.displayName || opt.value,
    value: opt.value,
  }));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showDropdown]);

  const handleClick = () => {
    setShowDropdown(!showDropdown);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
      <Typography
        variant="regular"
        weight="medium"
        className="flex-shrink-0 w-full sm:w-[140px] lg:w-[180px]"
        style={{ color: "#BFBFBF" }}
      >
        {label}
      </Typography>
      <div
        className="flex-1 w-full sm:max-w-[300px] relative"
        ref={dropdownRef}
      >
        <button
          type="button"
          onClick={handleClick}
          className="w-full bg-[#09090b] border border-[#5a5a6c] rounded px-4 py-3 text-left flex items-center justify-between text-[#BFBFBF] hover:border-[#5a5a6c] focus:outline-none"
        >
          <Typography
            variant="regular"
            weight="medium"
            className="truncate"
            style={{ color: "#BFBFBF" }}
          >
            {isMultiSelect && selectedValues.length > 0
              ? `${selectedValues.length} selected`
              : dropdownOptions.find((opt) => opt.value === value)?.label ||
                value ||
                placeholder}
          </Typography>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M6 9L12 15L18 9" fill="#D9D9DA" />
          </svg>
        </button>
        {showDropdown && (
          <div
            className="absolute top-14 right-[-4px] z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <DropdownMenu
              type={isMultiSelect ? "checkbox" : "radio"}
              options={dropdownOptions}
              values={isMultiSelect ? selectedValues : value ? [value] : []}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                event.stopPropagation();
                onChange?.(event.target.value);
                if (!isMultiSelect) {
                  setShowDropdown(false);
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default SelectField;

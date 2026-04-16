import type { CalculatorInput } from "../components/CalculatorKeypad";

/**
 * Check if the input is a numeric digit (0-9)
 */
export const isNumericInput = (input: string): boolean => /^[0-9]$/.test(input);

/**
 * Check if the value is a valid number that can be submitted
 */
export const isValidNumber = (value: string): boolean => {
  const trimmedValue = value.trim();
  return (
    trimmedValue !== "" &&
    trimmedValue !== "-" &&
    trimmedValue !== "." &&
    trimmedValue !== "-." &&
    !Number.isNaN(Number(trimmedValue))
  );
};

/**
 * Process calculator input and return the new value
 */
export const processInput = (
  currentValue: string,
  input: CalculatorInput
): string => {
  switch (input) {
    case "backspace":
      return currentValue.slice(0, -1);

    case "+/-":
      if (currentValue.startsWith("-")) {
        return currentValue.slice(1);
      }
      return currentValue !== "" ? `-${currentValue}` : currentValue;

    case ".":
      if (currentValue.includes(".")) {
        return currentValue;
      }
      return currentValue === "" ? "0." : `${currentValue}.`;

    default:
      if (isNumericInput(input)) {
        // Prevent multiple leading zeros
        if (currentValue === "0" && input === "0") {
          return currentValue;
        }
        // Replace leading zero with the new digit (except if there's a decimal point)
        if (currentValue === "0" && !currentValue.includes(".")) {
          return input;
        }
        return currentValue + input;
      }
      return currentValue;
  }
};

/**
 * Check if a keyboard key should be handled by the calculator
 */
export const isHandledKey = (key: string): boolean => {
  return (
    /^[0-9]$/.test(key) ||
    key === "Backspace" ||
    key === "Delete" ||
    key === "." ||
    key === "Enter" ||
    key === "-" ||
    key === "+"
  );
};

/**
 * Format display value for better readability
 * Adds thousand separators for large numbers
 */
export const formatDisplayValue = (value: string): string => {
  if (!value || value === "" || value === "-") return value;

  // Don't format if still typing decimal or negative
  if (value.endsWith(".") || value === "-.") return value;

  const numValue = parseFloat(value);
  if (Number.isNaN(numValue)) return value;

  // Split into integer and decimal parts
  const parts = value.split(".");
  const integerPart = parts[0];
  const decimalPart = parts[1];

  // Format integer part with thousand separators
  const formatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  // Reconstruct with decimal part if exists
  return decimalPart !== undefined ? `${formatted}.${decimalPart}` : formatted;
};

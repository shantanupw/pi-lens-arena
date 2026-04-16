import { useState, useEffect, useCallback, useRef } from "react";
import type { IntegerCalculatorProps } from "../types";
import { CalculatorKeypad, type CalculatorInput } from "./CalculatorKeypad";
import {
  processInput,
  isValidNumber,
  isHandledKey,
} from "../utils/calculatorUtils";

export const IntegerCalculator = ({
  value,
  onChange,
  onSubmit,
  disabled = false,
}: IntegerCalculatorProps) => {
  const [displayValue, setDisplayValue] = useState(value || "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  const handleInput = useCallback(
    (input: CalculatorInput) => {
      if (disabled) return;

      const newValue = processInput(displayValue, input);

      if (newValue !== displayValue) {
        setDisplayValue(newValue);
        onChange(newValue);
      }
    },
    [disabled, displayValue, onChange]
  );

  const handleSubmit = useCallback(() => {
    if (isValidNumber(displayValue) && !disabled) {
      onSubmit?.();
    }
  }, [displayValue, disabled, onSubmit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (disabled) return;

      const key = e.key;

      // Prevent default for keys we handle
      if (isHandledKey(key)) {
        e.preventDefault();
      }

      // Handle numeric input
      if (/^[0-9]$/.test(key)) {
        handleInput(key as CalculatorInput);
      }
      // Handle backspace/delete
      else if (key === "Backspace" || key === "Delete") {
        handleInput("backspace");
      }
      // Handle decimal point
      else if (key === ".") {
        handleInput(".");
      }
      // Handle sign toggle
      else if (key === "-" || key === "+") {
        handleInput("+/-");
      }
      // Handle enter/return for submit
      else if (key === "Enter") {
        handleSubmit();
      }
    },
    [disabled, handleInput, handleSubmit]
  );

  const isSubmitDisabled = disabled || !isValidNumber(displayValue);

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Display Input */}
      <div className="bg-grey-white border border-[#005d43] border-solid flex gap-3 h-16 items-center px-3 py-2 rounded-xl shrink-0 w-full">
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={displayValue || "0"}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className="flex flex-col font-['Reddit_Sans',sans-serif] font-normal justify-center leading-0 flex-1 shrink-0 text-lg text-text-heading bg-transparent border-none outline-none text-right cursor-default focus:outline-none focus:ring-0"
          style={{ caretColor: "transparent" }}
          aria-label="Enter your answer (use keyboard or calculator buttons)"
          placeholder="0"
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      {/* Calculator Keypad */}
      <CalculatorKeypad onInput={handleInput} disabled={disabled} />
    </div>
  );
};

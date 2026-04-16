import { CalculatorButton } from "./CalculatorButton";

type CalculatorInput =
  | "backspace"
  | "+/-"
  | "."
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9";

interface CalculatorKeypadProps {
  onInput: (input: CalculatorInput) => void;
  disabled: boolean;
}

export const CalculatorKeypad = ({
  onInput,
  disabled,
}: CalculatorKeypadProps) => {
  const buttonBaseClass =
    "bg-grey-white border border-grey-300 rounded-lg h-12 text-text-heading font-['Reddit_Sans',sans-serif] font-normal text-lg hover:bg-grey-50 active:bg-grey-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

  const numericButtons: CalculatorInput[][] = [
    ["7", "8", "9"],
    ["4", "5", "6"],
    ["1", "2", "3"],
  ];

  return (
    <div className="grid grid-cols-4 gap-2 w-full">
      {/* Rows 1-3: Numbers and operations */}
      {numericButtons.map((row, rowIndex) => (
        <div key={rowIndex} className="col-span-4 grid grid-cols-4 gap-2">
          {row.map((num) => (
            <CalculatorButton
              key={num}
              value={num}
              onClick={() => onInput(num)}
              disabled={disabled}
              className={buttonBaseClass}
            />
          ))}
          {rowIndex === 0 && (
            <CalculatorButton
              value="⌫"
              onClick={() => onInput("backspace")}
              disabled={disabled}
              className={buttonBaseClass}
              ariaLabel="Backspace"
            />
          )}
          {rowIndex === 1 && (
            <CalculatorButton
              value="+/-"
              onClick={() => onInput("+/-")}
              disabled={disabled}
              className={buttonBaseClass}
              ariaLabel="Toggle sign"
            />
          )}
          {rowIndex === 2 && (
            <CalculatorButton
              value="."
              onClick={() => onInput(".")}
              disabled={disabled}
              className={buttonBaseClass}
              ariaLabel="Decimal point"
            />
          )}
        </div>
      ))}

      {/* Row 4: 0 spanning full width */}
      <CalculatorButton
        value="0"
        onClick={() => onInput("0")}
        disabled={disabled}
        className={`${buttonBaseClass} col-span-4`}
      />
    </div>
  );
};

export type { CalculatorInput };

interface CalculatorButtonProps {
  value: string;
  onClick: () => void;
  disabled: boolean;
  className: string;
  ariaLabel?: string;
}

export const CalculatorButton = ({
  value,
  onClick,
  disabled,
  className,
  ariaLabel,
}: CalculatorButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={className}
    aria-label={ariaLabel || value}
  >
    {value}
  </button>
);

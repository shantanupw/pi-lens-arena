import { useState, useEffect } from "react";
import styles from "./index.module.css";

interface GoalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  options:
    | Array<{ value: string; displayName: string; [key: string]: any }>
    | string[];
  selectedGoals: string[];
  onToggle: (goal: string) => void;
  onSave: (otherGoalsText: string) => void | Promise<void>;
  isMultiSelect?: boolean;
  initialOtherGoalsText?: string;
}

const GoalsModal = (props: GoalsModalProps) => {
  const {
    isOpen,
    onClose,
    options,
    selectedGoals,
    onToggle,
    onSave,
    isMultiSelect = true,
    initialOtherGoalsText = "",
  } = props;
  const [otherGoalsText, setOtherGoalsText] = useState(initialOtherGoalsText);
  const [showError, setShowError] = useState(false);

  // Update state when modal opens with new initial value
  useEffect(() => {
    if (isOpen) {
      setOtherGoalsText(initialOtherGoalsText);
      setShowError(false);
    }
  }, [isOpen, initialOtherGoalsText]);

  // Handle escape key to close modal
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Normalize options to handle both array of strings and array of objects
  const normalizedOptions = options.map((opt) =>
    typeof opt === "string" ? { value: opt, displayName: opt } : opt
  );

  const isOthersSelected = selectedGoals.some(
    (goal) => goal.toLowerCase() === "others" || goal.toLowerCase() === "other"
  );

  const handleSave = async () => {
    // Validate if "Others" is selected and text is empty
    if (isOthersSelected && !otherGoalsText.trim()) {
      setShowError(true);
      return;
    }
    setShowError(false);
    await onSave(otherGoalsText);
    setOtherGoalsText(""); // Reset after save
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Add Goal</h2>
          <button
            onClick={onClose}
            className={styles.closeButton}
            aria-label="Close modal"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Body */}
        <div className={styles.body}>
          <div className={styles.optionsContainer}>
            {normalizedOptions.map((option) => {
              const isChecked = selectedGoals.includes(option.value);
              return (
                <label
                  key={option.value}
                  className={`${styles.optionItem} ${
                    isChecked ? styles.optionItemChecked : ""
                  }`}
                >
                  <input
                    type={isMultiSelect ? "checkbox" : "radio"}
                    name="goals"
                    value={option.value}
                    checked={isChecked}
                    onChange={() => onToggle(option.value)}
                    className={styles.checkboxInput}
                  />
                  <span className={styles.checkboxCustom}></span>
                  <span className={styles.optionLabel}>
                    {option.displayName}
                  </span>
                </label>
              );
            })}

            {isOthersSelected && (
              <div className={styles.textAreaContainer}>
                <textarea
                  placeholder="Tell us about your other goals"
                  value={otherGoalsText}
                  onChange={(e) => setOtherGoalsText(e.target.value)}
                  className={`${styles.textArea} ${
                    showError ? styles.textAreaError : ""
                  }`}
                  rows={4}
                />
                {showError && (
                  <div className={styles.errorMessage}>
                    Please describe your other goals
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <button onClick={onClose} className={styles.cancelButton}>
            Cancel
          </button>
          <button onClick={handleSave} className={styles.saveButton}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// Close Icon Component
const CloseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
  >
    <path
      d="M15 5L5 15M5 5L15 15"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default GoalsModal;

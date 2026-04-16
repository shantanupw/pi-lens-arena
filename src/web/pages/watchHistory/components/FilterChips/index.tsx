import { Typography } from "@pw-tech/omni-ui";
import { FilterChip as FilterChipType } from "../../types";
import styles from "./index.module.css";

interface FilterChipsProps {
  chips: FilterChipType[];
  onChipClick: (chipId: string) => void;
  onChipRemove?: (chipId: string) => void;
}

const FilterChips = (props: FilterChipsProps) => {
  const { chips, onChipClick, onChipRemove } = props;

  return (
    <div className={styles.container}>
      {chips.map((chip) => (
        <div
          key={chip.id}
          className={`${styles.chip} ${chip.isActive ? styles.chipActive : styles.chipInactive}`}
          onClick={() => onChipClick(chip.id)}
        >
          <div className={styles.chipContent}>
            <Typography
              variant="small"
              weight="medium"
              style={{ color: "#BFBFBF" }}
            >
              {chip.label}
            </Typography>
          </div>
          {chip.isActive && onChipRemove && (
            <button
              type="button"
              className={styles.removeButton}
              onClick={(e) => {
                e.stopPropagation();
                onChipRemove(chip.id);
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 4L4 12M4 4L12 12"
                  stroke="#BFBFBF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default FilterChips;

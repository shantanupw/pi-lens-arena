import { Typography } from "@pw-tech/omni-ui";
import styles from "../ProfileField/index.module.css";

interface PhoneNumberFieldProps {
  value: string;
  placeholder?: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  countryCode?: string;
  countryGroup?: string;
}

const PhoneNumberField = (props: PhoneNumberFieldProps) => {
  const {
    value,
    placeholder = "Enter phone number",
    readOnly = false,
    onChange,
    countryCode = "+91",
    countryGroup = "IN",
  } = props;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
      <Typography
        variant="regular"
        weight="medium"
        className="flex-shrink-0 w-full sm:w-[140px] lg:w-[180px]"
        style={{ color: "#BFBFBF" }}
      >
        Phone No.
      </Typography>
      <div className="flex-1 w-full sm:max-w-[280px]">
        <div className="flex gap-2 items-center">
          <div className="flex items-center gap-1 px-4 py-3 border border-[#3a3a46] rounded bg-grey-10 flex-shrink-0">
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#777777" }}
            >
              {countryGroup}
            </Typography>
            <Typography
              variant="regular"
              weight="medium"
              style={{ color: "#777777" }}
            >
              {countryCode}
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
          </div>
          <input
            type="tel"
            value={value}
            readOnly={readOnly}
            placeholder={placeholder}
            onChange={(e) => onChange?.(e.target.value)}
            className={`flex-1 bg-grey-10 border border-[#3a3a46] rounded px-4 py-3 text-[#BFBFBF] placeholder:text-[#a1a3a4] focus:outline-none focus:border-[#3a3a46] ${readOnly ? "cursor-not-allowed" : ""} ${styles.inputField}`}
            style={{ caretColor: "#d9d9da" }}
          />
        </div>
      </div>
    </div>
  );
};

export default PhoneNumberField;

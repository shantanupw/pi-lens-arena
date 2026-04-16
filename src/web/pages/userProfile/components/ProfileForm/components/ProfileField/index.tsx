import { Typography } from "@pw-tech/omni-ui";
import styles from "./index.module.css";

interface ProfileFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  type?: "text" | "tel";
  readOnly?: boolean;
  children?: React.ReactNode;
}

const ProfileField = (props: ProfileFieldProps) => {
  const {
    label,
    value,
    placeholder = "",
    type = "text",
    readOnly = false,
    children,
  } = props;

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
      <div className="flex-1 w-full sm:max-w-[300px]">
        {children || (
          <input
            type={type}
            value={value}
            readOnly={readOnly}
            placeholder={placeholder}
            className={`w-full bg-grey-10 border border-[#3a3a46] rounded px-4 py-3 text-[#BFBFBF] placeholder:text-[#a1a3a4] focus:outline-none focus:border-[#3a3a46] cursor-not-allowed ${styles.inputField}`}
            style={{ caretColor: "#d9d9da" }}
          />
        )}
      </div>
    </div>
  );
};

export default ProfileField;

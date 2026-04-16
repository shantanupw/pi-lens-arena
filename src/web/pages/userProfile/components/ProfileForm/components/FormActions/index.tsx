import { Button } from "@pw-tech/omni-ui";
import styles from "./index.module.css";

interface FormActionsProps {
  onCancel: () => void;
  onSave: () => void;
}

const FormActions = (props: FormActionsProps) => {
  const { onCancel, onSave } = props;

  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-end p-4 sm:p-6 border-t border-[#3a3a46]">
      <Button
        variant="primary"
        onClick={onCancel}
        className={`${styles.cancelButton} w-full sm:w-auto`}
      >
        Cancel
      </Button>
      <Button
        variant="secondary"
        onClick={onSave}
        className={`${styles.saveButton} w-full sm:w-auto`}
      >
        Save Changes
      </Button>
    </div>
  );
};

export default FormActions;

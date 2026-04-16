import {
  Typography,
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ListItem,
} from "@pw-tech/omni-ui";
import styles from "../FormActions/index.module.css";

interface SelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  options: string[];
  selectedValue: string;
  onSelect: (value: string) => void;
}

const SelectionModal = (props: SelectionModalProps) => {
  const { isOpen, onClose, title, options, selectedValue, onSelect } = props;

  const handleSelect = (option: string) => {
    onSelect(option);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small">
      <ModalHeader>
        <Typography
          variant="heading4"
          weight="semi-bold"
          style={{ color: "#1B2124" }}
        >
          {title}
        </Typography>
      </ModalHeader>
      <ModalBody>
        <div className="flex flex-col">
          {options.map((option) => (
            <ListItem
              key={option}
              type="radio"
              name={title.toLowerCase().replace(/\s+/g, "-")}
              value={option}
              checked={selectedValue === option}
              onChange={() => handleSelect(option)}
              reverse
            >
              {option}
            </ListItem>
          ))}
        </div>
      </ModalBody>
      <ModalFooter>
        <div className="flex gap-4 justify-end w-full">
          <Button
            variant="secondary"
            onClick={onClose}
            className={styles.cancelButton}
          >
            Cancel
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
};

export default SelectionModal;


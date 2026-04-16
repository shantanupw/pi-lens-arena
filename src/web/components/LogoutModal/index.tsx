import { useState } from "react";
import { Modal, Button, Typography } from "@pw-tech/omni-ui";
import styles from "./logoutModal.module.css";

interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

const LogoutModal = (props: LogoutModalProps) => {
  const { isOpen, onClose, onConfirm } = props;
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    try {
      setIsLoading(true);
      await onConfirm();
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="small"
      className={styles.modal}
      backdropClassName={styles.backdrop}
      showCloseIcon={true}
    >
      <Typography
        variant="heading4"
        weight="semi-bold"
        style={{ color: "#FFFFFF" }}
      >
        Logout
      </Typography>

      <div className={styles.body}>
        <Typography
          variant="regular"
          weight="regular"
          style={{ color: "#D4D4D8", lineHeight: 1.5 }}
        >
          Are you sure you want to logout from the app?
        </Typography>
      </div>

      <div className={styles.footer}>
        <Button
          variant="secondary"
          onClick={handleClose}
          className={styles.cancelButton}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleConfirm}
          className={styles.confirmButton}
          disabled={isLoading}
        >
          {isLoading ? "Logging out..." : "Logout"}
        </Button>
      </div>
    </Modal>
  );
};

export default LogoutModal;

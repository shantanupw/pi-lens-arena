import { useState } from "react";
import { Modal, Button, Typography } from "@pw-tech/omni-ui";
import styles from "./rateUsModal.module.css";
import rateUs from "@icons/rate_pi_lens.svg";

interface RateUsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ModalStep = "rating" | "thank-you" | "chrome-store-prompt";

const CHROME_STORE_URL = "https://chromewebstore.google.com/detail/pi-lens/your-extension-id";

const StarIcon = ({ filled, onClick }: { filled: boolean; onClick: () => void }) => (
  <button type="button" onClick={onClick} className={styles.starButton}>
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill={filled ? "#FBBF24" : "none"}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
        stroke={filled ? "#FBBF24" : "#6B7280"}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </button>
);

const RatingIllustration = () => (
  <div className={styles.illustration}>
    <img src={rateUs} alt="rate us" />
  </div>
);

const RateUsModal = (props: RateUsModalProps) => {
  const { isOpen, onClose } = props;
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [step, setStep] = useState<ModalStep>("rating");

  const handleClose = () => {
    // Reset state when closing
    setRating(0);
    setHoveredRating(0);
    setStep("rating");
    onClose();
  };

  const handleStarClick = (starIndex: number) => {
    setRating(starIndex);
  };

  const handleSubmit = () => {
    if (rating === 0) return;

    if (rating <= 3) {
      // Low rating: Thank and close
      setStep("thank-you");
      // Auto close after 2 seconds
      setTimeout(() => {
        handleClose();
      }, 2000);
    } else {
      // High rating (4-5): Prompt for Chrome store
      setStep("chrome-store-prompt");
    }
  };

  const handleMaybeLater = () => {
    handleClose();
  };

  const handleRateOnChromeStore = () => {
    window.open(CHROME_STORE_URL, "_blank");
    handleClose();
  };

  const handleNoThanks = () => {
    handleClose();
  };

  const displayRating = hoveredRating || rating;

  const renderRatingStep = () => (
    <>
      <RatingIllustration />

      <Typography
        variant="heading4"
        weight="semi-bold"
        style={{ color: "#FFFFFF", textAlign: "center" }}
      >
        Your Opinion Matters to Us
      </Typography>

      <Typography
        variant="regular"
        weight="medium"
        style={{ color: "#9CA3AF", textAlign: "center", marginTop: "8px" }}
      >
        Your rating will help us improve.
        <br />
        Kindly rate us!
      </Typography>

      <div
        className={styles.starsContainer}
        onMouseLeave={() => setHoveredRating(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <div
            key={star}
            onMouseEnter={() => setHoveredRating(star)}
          >
            <StarIcon
              filled={star <= displayRating}
              onClick={() => handleStarClick(star)}
            />
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        <Button
          variant="secondary"
          onClick={handleMaybeLater}
          className={styles.secondaryButton}
        >
          Maybe Later
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          className={styles.primaryButton}
          disabled={rating === 0}
        >
          Submit
        </Button>
      </div>
    </>
  );

  const renderThankYouStep = () => (
    <>
      <div className={styles.thankYouIcon}>
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M22 11.08V12a10 10 0 1 1-5.93-9.14"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 4L12 14.01l-3-3"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <Typography
        variant="heading4"
        weight="semi-bold"
        style={{ color: "#FFFFFF", textAlign: "center" }}
      >
        Feedback Submitted!
      </Typography>

      <Typography
        variant="regular"
        weight="medium"
        style={{ color: "#9CA3AF", textAlign: "center", marginTop: "8px" }}
      >
        Thanks for rating our App.
        <br />
        Your feedback helps us improve!
      </Typography>
    </>
  );

  const renderChromeStorePromptStep = () => (
    <>
      <div className={styles.thankYouIcon}>
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M22 11.08V12a10 10 0 1 1-5.93-9.14"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 4L12 14.01l-3-3"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <Typography
        variant="heading4"
        weight="semi-bold"
        style={{ color: "#FFFFFF", textAlign: "center" }}
      >
        Feedback Submitted!
      </Typography>

      <Typography
        variant="regular"
        weight="medium"
        style={{ color: "#9CA3AF", textAlign: "center", marginTop: "8px" }}
      >
        Thanks for rating our App. We would appreciate if
        <br />
        you tell others about Pi Lens on Chrome Web Store.
      </Typography>

      <div className={styles.singleButtonFooter}>
        <Button
          variant="primary"
          onClick={handleRateOnChromeStore}
          className={styles.chromeStoreButton}
        >
          Rate on Chrome Web Store
        </Button>
        <button
          type="button"
          onClick={handleNoThanks}
          className={styles.noThanksButton}
        >
          No, Thanks
        </button>
      </div>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="small"
      className={styles.modal}
      backdropClassName={styles.backdrop}
      showCloseIcon={true}
    >
      <div className={styles.content}>
        {step === "rating" && renderRatingStep()}
        {step === "thank-you" && renderThankYouStep()}
        {step === "chrome-store-prompt" && renderChromeStorePromptStep()}
      </div>
    </Modal>
  );
};

export default RateUsModal;

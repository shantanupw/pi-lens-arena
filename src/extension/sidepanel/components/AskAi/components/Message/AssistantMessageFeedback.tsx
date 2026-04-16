import { useState } from "react";
import ThumbsDown from "@/extension/sidepanel/assets/ThumbsDown";
import ThumbsUp from "@/extension/sidepanel/assets/ThumbsUp";
import AssistantFeedbackModal from "./AssistantFeedbackModal";
import styles from "./AssistantMessageFeedback.module.css";
import { submitNebulaMessageFeedback } from "../../api/submit-nebula-message-feedback.api";
import { useAskAiStore } from "@/shared/hooks";

interface AssistantMessageFeedbackProps {
  messageId: string;
  clientMessageId: string;
  conversationId: string;
  answerText: string;
  voted: boolean | null;
}

const AssistantMessageFeedback = (props: AssistantMessageFeedbackProps) => {
  const { messageId, clientMessageId, conversationId, answerText, voted } = props;
  const [isFeedbackSubmitted, setIsFeedbackSubmitted] = useState(false);
  const [localVote, setLocalVote] = useState<boolean | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [otherReason, setOtherReason] = useState("");

  const handleThumbsUpClick = async () => {
    try {
      setIsSubmitting(true);
      console.log("assistant message feedback submitted", {
        messageId,
        rating: 6,
        reasons: [],
        description: "",
      });

      await submitNebulaMessageFeedback({
        entityId: messageId,
        conversationId,
        answerText,
        feedbackRating: 6,
        feedback: "",
        questionText: "",
        toolsUsed: [],
      });

      useAskAiStore.getState().setMessageVoted(clientMessageId, true);
      setLocalVote(true);
      setIsFeedbackSubmitted(true);
    } catch (error) {
      console.error("Thumbs up nebula feedback failed", {
        error,
        messageId,
        conversationId,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleThumbsDownClick = () => {
    setIsModalOpen(true);
  };

  const handleReasonToggle = (reason: string) => {
    setSelectedReasons((prevReasons) =>
      prevReasons.includes(reason)
        ? prevReasons.filter((item) => item !== reason)
        : [...prevReasons, reason],
    );
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedReasons([]);
    setOtherReason("");
  };

  const handleSubmit = async () => {
    const description = selectedReasons
      .map((reason) => (reason === "Other" ? otherReason.trim() : reason))
      .join(", ");

    try {
      setIsSubmitting(true);
      console.log("assistant message feedback submitted", {
        messageId,
        rating: 0,
        reasons: selectedReasons,
        description,
      });

      await submitNebulaMessageFeedback({
        entityId: messageId,
        conversationId,
        answerText,
        feedbackRating: 0,
        feedback: description,
        questionText: "",
        toolsUsed: [],
      });

      setIsModalOpen(false);
      useAskAiStore.getState().setMessageVoted(clientMessageId, false);
      setLocalVote(false);
      setIsFeedbackSubmitted(true);
      setSelectedReasons([]);
      setOtherReason("");
    } catch (error) {
      console.error("Thumbs down nebula feedback failed", {
        error,
        messageId,
        conversationId,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasVoted = isFeedbackSubmitted || voted !== null;
  const effectiveVote = isFeedbackSubmitted ? localVote : voted;

  if (hasVoted) {
    return (
      <div className={styles.feedbackActions}>
        <button
          type="button"
          aria-label="Thumbs up feedback"
          className={styles.feedbackButton}
          disabled
        >
          <ThumbsUp isFilled={effectiveVote === true} />
        </button>
        <button
          type="button"
          aria-label="Thumbs down feedback"
          className={styles.feedbackButton}
          disabled
        >
          <ThumbsDown isFilled={effectiveVote === false} />
        </button>
      </div>
    );
  }

  return (
    <>
      <div className={styles.feedbackActions}>
        <button
          type="button"
          aria-label="Thumbs up feedback"
          className={styles.feedbackButton}
          disabled={isSubmitting}
          onClick={handleThumbsUpClick}
        >
          <ThumbsUp isFilled={false} />
        </button>
        <button
          type="button"
          aria-label="Thumbs down feedback"
          className={styles.feedbackButton}
          disabled={isSubmitting}
          onClick={handleThumbsDownClick}
        >
          <ThumbsDown isFilled={false} />
        </button>
      </div>
      <AssistantFeedbackModal
        isOpen={isModalOpen}
        selectedReasons={selectedReasons}
        otherReason={otherReason}
        onReasonToggle={handleReasonToggle}
        onOtherReasonChange={setOtherReason}
        onClose={handleModalClose}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />
    </>
  );
};

export default AssistantMessageFeedback;

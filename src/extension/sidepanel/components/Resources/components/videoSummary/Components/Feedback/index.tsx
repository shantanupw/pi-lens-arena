import { useState, useEffect } from "react";
import ThumbsUp from "@/extension/sidepanel/assets/ThumbsUp";
import ThumbsDown from "@/extension/sidepanel/assets/ThumbsDown";
import FeedbackModal, { FeedbackSubmitData } from "../FeedbackModal";
import {
  submitFeedback,
  checkFeedbackStatus,
} from "../../../../api/submit-feedback.api";
import { FeedbackTypes } from "@/shared/types/feedback.types";
import styles from "./index.module.css";
import { Typography } from "@pw-tech/omni-ui";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";
import { toResourceKey } from "../../../../lib/resource-analytics.lib";
import { useSidepanelContext } from "@/extension/sidepanel/SidePanelContext";

interface FeedbackProps {
  entityId: string | null;
  sectionName?: string;
  resourceTitle?: string;
  /** Required for RESOURCE_ITEM (PDF) feedback; omit for RESOURCE_SUMMARY (video summary read more) */
  pdfUrl?: string;
}

const Feedback = (props: FeedbackProps) => {
  const { entityId, sectionName, resourceTitle, pdfUrl } = props;
  const { videoEntity } = useSidepanelContext();
  const videoLanguage =
    videoEntity?.language || videoEntity?.data?.language || null;
  const [isRated, setIsRated] = useState<boolean>(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(true);
  const [selectedFeedback, setSelectedFeedback] = useState<
    "up" | "down" | null
  >(null);
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);

  // RESOURCE_ITEM = PDF/chapter feedback (needs pdfUrl); RESOURCE_SUMMARY = video summary read more (no url)
  const feedbackType = pdfUrl
    ? FeedbackTypes.RESOURCE_ITEM
    : FeedbackTypes.RESOURCE_SUMMARY;

  // Check feedback status on mount
  useEffect(() => {
    const checkStatus = async () => {
      setIsCheckingStatus(true);
      setIsRated(false);
      setShowThankYou(false);

      if (!entityId) {
        setIsCheckingStatus(false);
        return;
      }

      try {
        const response = await checkFeedbackStatus({
          typeId: entityId,
          type: feedbackType,
          ...(pdfUrl ? { url: pdfUrl } : {}),
        });
        setIsRated(response?.data?.isRated || false);
      } catch (error) {
        console.error("Error checking feedback status", {
          error,
          entityId,
          pdfUrl,
          feedbackType,
        });
        setIsRated(false);
      } finally {
        setIsCheckingStatus(false);
      }
    };

    checkStatus();
  }, [entityId, pdfUrl]);

  const handleThumbsUpClick = async () => {
    if (!entityId) {
      console.error("Feedback entityId is missing");
      return;
    }

    const sectionKey = toResourceKey(sectionName || "video_summary");
    const resourceKey = toResourceKey(resourceTitle || "video_summary");

    setIsSubmitting(true);
    try {
      await submitFeedback({
        typeId: entityId,
        type: feedbackType,
        reasons: [],
        rating: 1,
        description: "",
        feedbackItem: {
          sectionName: sectionName || "",
          title: resourceTitle,
          ...(pdfUrl ? { url: pdfUrl } : {}),
        },
      });
      setIsRated(true);
      setShowThankYou(true);
      setSelectedFeedback(null);
      console.log("Thumbs up feedback submitted successfully", { entityId });
      trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
        action: "upvote_click",
        section: sectionKey,
        resource_name: resourceKey,
        feedback: "upvote",
        language: videoLanguage,
      });
    } catch (error) {
      console.error("Thumbs up feedback submission error", { error, entityId });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleThumbsDownClick = () => {
    if (selectedFeedback === "down") {
      // If already selected, close modal
      setShowModal(false);
      setSelectedFeedback(null);
    } else {
      setSelectedFeedback("down");
      setShowModal(true);
    }

    const sectionKey = toResourceKey(sectionName || "video_summary");
    const resourceKey = toResourceKey(resourceTitle || "video_summary");

    trackGaEvent(GAEventName.PI_LENS_RESOURCES_PAGE_ACTION, {
      action: "downvote_click",
      section: sectionKey,
      resource_name: resourceKey,
      feedback: "downvote",
      language: videoLanguage,
    });
  };

  const handleModalClose = () => {
    setShowModal(false);
    if (selectedFeedback === "down") {
      setSelectedFeedback(null);
    }
  };

  const handleModalSubmit = async (data: FeedbackSubmitData) => {
    if (!entityId) {
      console.error("Feedback entityId is missing");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitFeedback({
        typeId: entityId,
        type: feedbackType,
        reasons: data.reasons,
        rating: 0,
        description: data.description,
        feedbackItem: {
          sectionName: sectionName || "",
          title: resourceTitle,
          ...(pdfUrl ? { url: pdfUrl } : {}),
        },
      });
      setShowModal(false);
      setIsRated(true);
      setShowThankYou(true);
      setSelectedFeedback(null);
      console.log("Feedback submitted successfully", { entityId, data });
    } catch (error) {
      console.error("Feedback submission error", { error, entityId, data });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingStatus || !entityId) {
    return null;
  }

  if (isRated && showThankYou) {
    return (
      <div className={styles.feedbackContainer}>
        <p className={styles.feedbackText}>Thank you for the feedback</p>
      </div>
    );
  }

  if (isRated && !showThankYou) {
    return null;
  }

  return (
    <>
      <div className={styles.feedbackContainer}>
        <p className={styles.feedbackText}>How was your experience?</p>
        {/* @ts-ignore */}
        <Typography variant="small" weight="medium" color="#BFBFBF">
          Your rating will help us improve
        </Typography>
        <div className={styles.feedbackButtons}>
          <button
            onClick={handleThumbsUpClick}
            className={styles.feedbackButton}
            aria-label="Thumbs up"
            disabled={isSubmitting}
          >
            <ThumbsUp isFilled={false} />
          </button>
          <button
            onClick={handleThumbsDownClick}
            className={styles.feedbackButton}
            aria-label="Thumbs down"
            disabled={isSubmitting}
          >
            <ThumbsDown />
          </button>
        </div>
      </div>
      <FeedbackModal
        isOpen={showModal}
        onClose={handleModalClose}
        onSubmit={handleModalSubmit}
        isSubmitting={isSubmitting}
        feedbackType={feedbackType}
      />
    </>
  );
};

export default Feedback;

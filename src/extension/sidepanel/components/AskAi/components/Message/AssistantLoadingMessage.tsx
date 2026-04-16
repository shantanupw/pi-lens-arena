import AiGuruThinking from "../../assets/lotties/AiGuruThinking";
import styles from "./AssistantLoadingMessage.module.css";

interface AssistantLoadingMessageProps {}

const AssistantLoadingMessage = (props: AssistantLoadingMessageProps) => {
  const {} = props;

  return (
    <div className="flex w-full items-center justify-start gap-2">
      <div className={styles.thinkingAvatarCircle}>
        <AiGuruThinking />
      </div>
      <div className="flex max-w-[80%] flex-col justify-center gap-2">
        <div className={`${styles.loadingMessageEnter} ${styles.loadingBubble}`}>
          <div className={styles.dotContainer} aria-label="Assistant is typing">
            <span className={styles.dot} />
            <span className={styles.dot} />
            <span className={styles.dot} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssistantLoadingMessage;

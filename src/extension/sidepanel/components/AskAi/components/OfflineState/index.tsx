import { useEffect } from "react";
import { trackAskAiOfflineShown } from "@/shared/services/analytics/pi-lens-tracking";
import styles from "./index.module.css";

const OfflineState = () => {
  useEffect(() => {
    trackAskAiOfflineShown();
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.iconCircle} aria-hidden="true">
        <div className={styles.iconContent}>
          <span className={styles.dotLarge} />
          <span className={styles.dotMedium} />
          <span className={styles.pill} />
          <span className={styles.dotSmall} />
          <span className={styles.dotMediumAlt} />
          <span className={styles.dotTiny} />
        </div>
      </div>
      <div className={styles.textBlock}>
        <h3 className={styles.title}>You&apos;re currently offline</h3>
        <p className={styles.subtitle}>
          Please reconnect to get your doubts resolved from Ask AI
        </p>
      </div>
    </div>
  );
};

export default OfflineState;

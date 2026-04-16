import { Typography } from "@pw-tech/omni-ui";
import { WatchHistoryGroup } from "../../types";
import WatchHistoryCard from "../WatchHistoryCard";
import styles from "./index.module.css";

interface WatchHistoryListProps {
  groups: WatchHistoryGroup[];
  onDelete?: (activityId: string) => void;
}

const WatchHistoryList = (props: WatchHistoryListProps) => {
  const { groups, onDelete } = props;

  return (
    <div className={styles.container}>
      {groups.map((group) => (
        <div key={group.date} className={styles.group}>
          <Typography variant="regular" weight="semi-bold" color="text-body-2">
            {group.date}
          </Typography>
          <div className={styles.cardsGrid}>
            {group.items.map((item, index) => (
              <WatchHistoryCard
                key={`${index}-${item?.id}`}
                item={item}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default WatchHistoryList;

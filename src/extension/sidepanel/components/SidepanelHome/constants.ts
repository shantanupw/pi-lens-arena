import { SidepanelOptionId } from "@/shared/lib/constants";

export const FONT = "font-['Reddit_Sans',sans-serif]";

/** “For this video” row icons — 40×40 px (matches AssistantAvatar) */
export const FOR_VIDEO_MODULE_ICON_SIZE_PX = 40;

export type ForThisVideoRowItem =
  | {
      id: SidepanelOptionId.ASK_AI;
      label: string;
      useAssistantAvatar: true;
    }
  | {
      id: Exclude<SidepanelOptionId, SidepanelOptionId.ASK_AI>;
      label: string;
      iconPath: string;
    };

export const FOR_VIDEO_ITEMS: ForThisVideoRowItem[] = [
  {
    id: SidepanelOptionId.ASK_AI,
    label: "Ask AI",
    useAssistantAvatar: true,
  },
  {
    id: SidepanelOptionId.RESOURCES,
    label: "Resources",
    iconPath: "icons/Seekbar/Resources_Seekbar.svg",
  },
  {
    id: SidepanelOptionId.PYQS,
    label: "PYQs",
    iconPath: "icons/Seekbar/Pyq_Seekbar.svg",
  },
  {
    id: SidepanelOptionId.QUIZ,
    label: "Quiz",
    iconPath: "icons/Seekbar/Quiz_Seekbar.svg",
  },
  {
    id: SidepanelOptionId.POLLS,
    label: "Polls",
    iconPath: "icons/Seekbar/Polls_Seekbar.svg",
  },
];

export const studyEntryUrl =
  (process.env.PUBLIC_NOTIFICATION_CLICK_URL || "").trim() ||
  (process.env.PUBLIC_HOST_URL || "").replace(/\/$/, "");

export enum DropdownCoachmarkVariant {
  ASK_AI_INTRO = "ask-ai-intro",
  STUCK_ANYWHERE = "stuck-anywhere",
}

export interface DropdownCoachmarkContent {
  title: string;
  description: string;
  cancelLabel?: string;
  primaryLabel?: string;
  showHero: boolean;
  showActions: boolean;
}

const DROPDOWN_COACHMARK_CONTENT: Record<
  DropdownCoachmarkVariant,
  DropdownCoachmarkContent
> = {
  [DropdownCoachmarkVariant.ASK_AI_INTRO]: {
    title: "Introducing Ask AI",
    description: "Have a question from this video? Ask it, and get quick help.",
    cancelLabel: "Cancel",
    primaryLabel: "Try now",
    showHero: true,
    showActions: true,
  },
  [DropdownCoachmarkVariant.STUCK_ANYWHERE]: {
    title: "Stuck anywhere?",
    description: "You can ask your doubts from this video",
    cancelLabel: "Cancel",
    primaryLabel: "Try now",
    showHero: false,
    showActions: true,
  },
};

export const getDropdownCoachmarkContent = (
  variant: DropdownCoachmarkVariant,
): DropdownCoachmarkContent => {
  return DROPDOWN_COACHMARK_CONTENT[variant];
};

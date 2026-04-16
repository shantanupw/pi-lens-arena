import { snakeCaseClick } from "@/shared/services/ga-tracking/constants";

export const toResourceKey = (label: string): string => {
  const normalizedLabel = label || "";
  const snakeWithClick = snakeCaseClick(normalizedLabel);

  if (!snakeWithClick.endsWith("_click")) {
    return snakeWithClick;
  }

  return snakeWithClick.slice(0, -"_click".length);
};


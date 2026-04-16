import type { User } from "@/shared/types/auth.types";
import { getPiLensRemoteConfig } from "@/shared/services/firebase-remote-config.service";
import { getUser } from "@/shared/utils/storage/userStorage";

const USER_NAME_PLACEHOLDER = "<user_name>";
const EMPTY_TEMPLATE_FALLBACK = `Welcome Back, ${USER_NAME_PLACEHOLDER}`;

export const getAskAiOnboardingDisplayName = (user: User | null): string => {
  const first = user?.firstName?.trim() ?? "";
  const last = user?.lastName?.trim() ?? "";
  const joined = [first, last].filter(Boolean).join(" ");
  return joined || "there";
};

export const interpolateAskAiOnboardingTemplate = (
  template: string,
  user: User | null,
): string => {
  const displayName = getAskAiOnboardingDisplayName(user);
  return template.replaceAll(USER_NAME_PLACEHOLDER, displayName);
};

export const buildAskAiOnboardingAssistantContent = async (): Promise<string> => {
  const [config, user] = await Promise.all([
    getPiLensRemoteConfig(),
    getUser(),
  ]);

  let template = config.askAiOnboardingMessageTemplate?.trim() ?? "";
  if (!template) {
    template = EMPTY_TEMPLATE_FALLBACK;
  }

  return interpolateAskAiOnboardingTemplate(template, user);
};

import { useState } from "react";
import { SidepanelOptionId } from "@/shared/lib/constants";
import AssistantAvatar from "@/extension/sidepanel/components/AskAi/components/Message/AssistantAvatar";
import { getExtensionUrl } from "@/shared/utils/platform.utils";
import type {
  SidepanelOptionAvailability,
  SidepanelOptionUiState,
} from "@/shared/utils/sidepanel-option-availability";
import { FONT, FOR_VIDEO_ITEMS } from "./constants";
import { ChevronRight } from "./icons";
import Video from "@icons/Video.svg";

interface ForThisVideoSectionProps {
  optionStates: Record<SidepanelOptionId, SidepanelOptionAvailability>;
  onForVideoRow: (id: SidepanelOptionId, label: string) => void | Promise<void>;
}

const getTooltipMessage = (
  state: SidepanelOptionUiState,
  label: string,
): string => {
  const verb = label.endsWith("s") ? "are" : "is";
  switch (state) {
    case "loading":
      return `${label} ${verb} being prepared for this video...`;
    case "disabled":
      return `${label} ${verb} not available for this video`;
    case "retry":
      return `${label} processing failed. Please try again later`;
    default:
      return "";
  }
};

interface TooltipProps {
  message: string;
  children: React.ReactNode;
  show: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

function Tooltip({
  message,
  children,
  show,
  onMouseEnter,
  onMouseLeave,
}: TooltipProps) {
  if (!message) {
    return <>{children}</>;
  }

  return (
    <div
      className="relative"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {children}
      {show && (
        <div
          className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#2A2A35] px-3 py-2 text-xs font-medium text-[#D9D9DA] shadow-lg"
          role="tooltip"
        >
          {message}
          <div className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-[#2A2A35]" />
        </div>
      )}
    </div>
  );
}

function LoadingSpinner() {
  return (
    <svg
      className="size-5 animate-spin text-[#9387FF]"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export function ForThisVideoSection(props: ForThisVideoSectionProps) {
  const { optionStates, onForVideoRow } = props;
  const [hoveredId, setHoveredId] = useState<SidepanelOptionId | null>(null);

  return (
    <section className="flex w-full flex-col gap-4 px-4 py-6">
      <div className="flex items-center gap-2 px-2">
        <img src={Video} alt="Video" className="size-6" />

        <h2
          className={`text-[16px] font-bold leading-6 text-[#D9D9DA] ${FONT}`}
        >
          For this video
        </h2>
      </div>
      <div className="flex flex-col gap-2">
        {FOR_VIDEO_ITEMS.map((item) => {
          const st = optionStates[item.id];
          if (!st?.visible) {
            return null;
          }
          const blocked =
            st.state === "loading" ||
            st.state === "disabled" ||
            st.state === "retry";
          const tooltipMessage = blocked
            ? getTooltipMessage(st.state, item.label)
            : "";

          return (
            <Tooltip
              key={item.id}
              message={tooltipMessage}
              show={blocked && hoveredId === item.id}
              onMouseEnter={() => blocked && setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <button
                type="button"
                disabled={blocked}
                onClick={() => void onForVideoRow(item.id, item.label)}
                className={[
                  "flex w-full items-center gap-4 rounded-2xl border border-solid border-[#9387FF] p-4 text-left",
                  "bg-gradient-to-b from-[rgba(124,88,241,0.25)] to-black",
                  blocked
                    ? st.state === "loading"
                      ? "cursor-wait opacity-70"
                      : "cursor-not-allowed opacity-45"
                    : "active:scale-[0.99] hover:border-[#B8AFFF]",
                ].join(" ")}
              >
                <div className="relative size-10 shrink-0 overflow-hidden">
                  {item.id === SidepanelOptionId.ASK_AI ? (
                    <AssistantAvatar />
                  ) : (
                    <img
                      src={getExtensionUrl(item.iconPath)}
                      alt=""
                      className="size-full object-contain"
                      width={40}
                      height={40}
                    />
                  )}
                </div>
                <span
                  className={`min-w-0 flex-1 text-[18px] font-bold leading-[26px] text-[#D9D9DA] ${FONT}`}
                >
                  {item.label}
                </span>
                {st.state === "loading" ? <LoadingSpinner /> : <ChevronRight />}
              </button>
            </Tooltip>
          );
        })}
      </div>
    </section>
  );
}

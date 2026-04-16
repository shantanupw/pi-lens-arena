import { FONT, studyEntryUrl } from "./constants";
import { IconLockMicro, IconPlayBadge12, MetaDot } from "./icons";
import idea from "@icons/Idea.svg";

interface RecommendedSectionProps {
  recommendedBlocked: boolean;
  recommendedTitle: string;
  thumbUrl: string | null;
  scheduleMeta: string | null;
  onOpenResources: () => void | Promise<void>;
  onOpenExternal: (label: string) => void;
}

export function RecommendedSection(props: RecommendedSectionProps) {
  const {
    recommendedBlocked,
    recommendedTitle,
    thumbUrl,
    scheduleMeta,
    onOpenResources,
    onOpenExternal,
  } = props;

  return (
    <section className="flex w-full flex-col gap-4 px-4 py-6">
      <div className="flex items-center gap-2 px-2">
        <img src={idea} alt="Idea" className="size-8" />
        <h2
          className={`text-[16px] font-bold leading-6 text-[#D9D9DA] ${FONT}`}
        >
          Recommended
        </h2>
      </div>

      <div className="w-full overflow-hidden rounded-2xl border-[0.5px] border-solid border-[#EDB84F] bg-[#17171C]">
        <div className="flex flex-col gap-4 p-4">
          <button
            type="button"
            disabled={recommendedBlocked}
            title={
              recommendedBlocked
                ? "Resources are not available for this video yet"
                : "Open resources for this video"
            }
            onClick={() => void onOpenResources()}
            className={`flex w-full items-start gap-3 rounded-xl p-0 text-left transition ${recommendedBlocked ? "cursor-not-allowed opacity-45" : "hover:opacity-95 active:scale-[0.99]"}`}
          >
            <div className="relative size-[72px] shrink-0">
              <div className="size-[72px] overflow-hidden rounded-lg bg-[#2A2830]">
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : null}
              </div>
              <div className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full bg-[#09090B]">
                <IconPlayBadge12 />
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-normal leading-[18px] text-[#BFBFBF]">
                <span>Lecture</span>
                {scheduleMeta ? (
                  <>
                    <MetaDot />
                    <span>{scheduleMeta}</span>
                  </>
                ) : null}
              </div>
              <p
                className={`line-clamp-2 text-[16px] font-semibold leading-6 text-[#D9D9DA] ${FONT}`}
              >
                {recommendedTitle}
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={!studyEntryUrl}
            onClick={() => onOpenExternal("unlock_infinity")}
            className={`flex h-9 w-full items-center justify-center gap-1 rounded-md bg-[#101014] px-4 py-2 ${studyEntryUrl ? "hover:bg-[#141418]" : "opacity-40"}`}
          >
            <IconLockMicro />
            <span
              className={`text-center text-[12px] font-semibold leading-[18px] text-[#BFBFBF] ${FONT}`}
            >
              Unlock with
            </span>
            <span
              className={`text-[12px] font-semibold leading-[18px] text-[#44BC7F] ${FONT}`}
            >
              INFINITY
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}

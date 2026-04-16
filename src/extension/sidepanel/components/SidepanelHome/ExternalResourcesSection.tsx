import { FONT, studyEntryUrl } from "./constants";
import layers from "@icons/Layers.svg";
import bank from "@icons/Bank.svg";
import askAi from "@icons/AskAi.svg";
interface ExternalResourcesSectionProps {
  onOpenExternal: (label: string) => void;
}

export function ExternalResourcesSection(props: ExternalResourcesSectionProps) {
  const { onOpenExternal } = props;

  return (
    <section className="flex w-full flex-col gap-4 px-4 py-6">
      <div className="flex items-center gap-2 px-2">
        <img src={layers} alt="Layers" className="size-8" />
        <h2
          className={`text-[16px] font-bold leading-6 text-[#D9D9DA] ${FONT}`}
        >
          External resources
        </h2>
      </div>
      <div className="flex w-full gap-4">
        <button
          type="button"
          disabled={!studyEntryUrl}
          onClick={() => onOpenExternal("pdf_bank")}
          className={`flex min-h-0 flex-1 flex-row items-center gap-4 rounded-2xl border border-solid border-[#3A3A46] bg-[#17171C] p-4 text-left transition disabled:opacity-40 ${!studyEntryUrl ? "" : "active:scale-[0.99] hover:border-[#4A4A56]"}`}
        >
          <img src={bank} alt="PDF Bank" className="size-10" />
          <span
            className={`text-[18px] font-bold leading-[26px] text-[#D9D9DA] ${FONT}`}
          >
            PDF Bank
          </span>
        </button>
        <button
          type="button"
          disabled={!studyEntryUrl}
          onClick={() => onOpenExternal("ai_guru")}
          className={`flex min-h-0 flex-1 flex-row items-center gap-4 rounded-2xl border border-solid border-[#3A3A46] bg-[#17171C] p-4 text-left transition disabled:opacity-40 ${!studyEntryUrl ? "" : "active:scale-[0.99] hover:border-[#4A4A56]"}`}
        >
          <img src={askAi} alt="Ask AI" className="size-10" />
          <span
            className={`text-[18px] font-bold leading-[26px] text-[#D9D9DA] ${FONT}`}
          >
            AI Guru
          </span>
        </button>
      </div>
    </section>
  );
}

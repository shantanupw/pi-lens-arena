import { FONT } from "./constants";

export function SidepanelHomeHeader() {
  return (
    <header className="w-full shrink-0 bg-[#17171C] px-4 py-4">
      <h1
        className={`text-[20px] font-bold leading-[30px] text-[#D9D9DA] ${FONT}`}
      >
        Pi Lens
      </h1>
    </header>
  );
}

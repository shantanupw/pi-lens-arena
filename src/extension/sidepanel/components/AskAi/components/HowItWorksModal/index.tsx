import { createPortal } from "react-dom";

import Close from "@/extension/sidepanel/assets/Close";
import askAiHowItWorksGif from "@/extension/sidepanel/assets/svg/AskAiWeb.gif";


interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HowItWorksModal = (props: HowItWorksModalProps) => {
  const { isOpen, onClose } = props;

  if (!isOpen) {
    return null;
  }

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative mx-4 w-full max-w-sm overflow-hidden rounded-[var(--p-8,8px)] bg-[var(--GreyColors-White,#09090B)] shadow-[0_12px_36px_rgba(0,0,0,0.1)]">
        <div className="relative pt-6 pb-0 px-6">
          <h3 className="text-[20px] font-semibold leading-[30px] text-[#D9D9DA]">
            How it works
          </h3>
          <div className="absolute right-5 top-6">
            <button
              type="button"
              className="rounded-md p-1 hover:bg-[#1A1A22] transition-colors"
              onClick={onClose}
              aria-label="Close"
            >
              <Close />
            </button>
          </div>
        </div>
        <div className="px-6 pb-7 pt-2">
          <img
            src={askAiHowItWorksGif}
            alt="Ask AI: open the side panel, use suggested prompts, and read answers"
            className="block w-full max-h-[200px] rounded-[var(--p-8,8px)] object-contain"
          />
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default HowItWorksModal;

import { createPortal } from "react-dom";
import Close from "@/extension/sidepanel/assets/Close";

// Figma reference: https://www.figma.com/design/4RRbWPIKY4lIN8y3ApDpE6/Pi-Lens?node-id=13178-32072&m=dev
interface DeleteChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => void;
}

const DeleteChatModal = (props: DeleteChatModalProps) => {
  const { isOpen, onClose, onConfirmDelete } = props;

  if (!isOpen) {
    return null;
  }

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative mx-4 w-full max-w-sm overflow-hidden rounded-2xl bg-grey-50 shadow-[0_12px_36px_rgba(0,0,0,0.1)]">
        <div className="relative pt-6 pb-0 px-6">
          <h3 className="text-[20px] font-semibold leading-[30px] text-[#D9D9DA]">
              Are you sure?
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
        <div className="px-6 py-2">
          <p className="text-[16px] font-normal leading-6 text-[#BFBFBF]">
            Your chat history will be deleted for this video.
          </p>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 pt-3 pb-7">
          <button
            type="button"
            className="h-12 rounded-md border border-[#42424D] px-6 py-3 text-[16px] font-semibold leading-6 text-[#BFBFBF] transition-colors hover:bg-[#15151D]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="h-12 rounded-md bg-[#D9D9DA] px-6 py-3 text-[16px] font-semibold leading-6 text-[#09090B] transition-opacity hover:opacity-90"
            onClick={onConfirmDelete}
          >
            Yes, Delete
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default DeleteChatModal;

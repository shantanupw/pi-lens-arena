import { useState } from "react";

import DeleteChatIcon from "../../assets/DeleteChatIcon";
import MenuInfoIcon from "../../assets/MenuInfoIcon";
import MoreMenuIcon from "../../assets/MoreMenuIcon";

interface HeaderActionsProps {
  onHowItWorksClick: () => void;
  onDeleteChatClick: () => void;
}

const HeaderActions = (props: HeaderActionsProps) => {
  const { onHowItWorksClick, onDeleteChatClick } = props;
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-[#1A1A22] transition-colors"
        onClick={() => {
          setIsMenuOpen((previousValue) => !previousValue);
        }}
        aria-label="Open chat actions"
      >
        <MoreMenuIcon />
      </button>

      {isMenuOpen ? (
        <div
          className="absolute right-0 top-10 z-20 flex min-w-[180px] flex-col overflow-hidden rounded-xl border border-[#2A2A36] bg-[#111118] py-1 shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
          role="menu"
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 px-4 py-3 text-left text-[16px] font-normal text-[#D9D9DA] transition-colors hover:bg-[#1A1A22]"
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setIsMenuOpen(false);
              onHowItWorksClick();
            }}
          >
            <MenuInfoIcon />
            <span>How it works</span>
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 border-t border-[#2A2A36] px-4 py-3 text-left text-[16px] font-normal text-[#D9D9DA] transition-colors hover:bg-[#1A1A22]"
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setIsMenuOpen(false);
              onDeleteChatClick();
            }}
          >
            <DeleteChatIcon />
            <span>Delete chat</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default HeaderActions;

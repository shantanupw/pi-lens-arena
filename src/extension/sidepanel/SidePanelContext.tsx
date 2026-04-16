import React, { createContext, useContext, useState } from "react";

interface SidepanelContextValue {
  currentVideoId: string | null;
  videoEntity: any | null;
  isVideoEntityLoading: boolean;
  isSidepanelLoading: boolean;
  setCurrentVideoId: (value: string | null) => void;
  setVideoEntity: (value: any | null) => void;
  setIsSidepanelLoading: (value: boolean) => void;
  sidePanelText: string;
  setSidePanelText: (value: string) => void;
}

const SidepanelContext = createContext<SidepanelContextValue | undefined>(
  undefined
);

const SidepanelProvider = (props: { children?: React.ReactNode }) => {
  const { children } = props;
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);
  const [videoEntity, setVideoEntity] = useState<any | null>(null);
  const [isVideoEntityLoading] = useState<boolean>(false);
  const [isSidepanelLoading, setIsSidepanelLoading] = useState<boolean>(false);
  const [sidePanelText, setSidePanelText] = useState<string>("Loading...");

  const value: SidepanelContextValue = {
    currentVideoId,
    videoEntity,
    isVideoEntityLoading,
    isSidepanelLoading,
    setCurrentVideoId,
    setVideoEntity,
    setIsSidepanelLoading,
    sidePanelText,
    setSidePanelText,
  };

  return (
    <SidepanelContext.Provider value={value}>
      {children}
    </SidepanelContext.Provider>
  );
};

export const useSidepanelContext = () => {
  const ctx = useContext(SidepanelContext);

  if (!ctx) {
    throw new Error(
      "useSidepanelContext must be used within SidepanelProvider"
    );
  }

  return ctx;
};

export default SidepanelProvider;

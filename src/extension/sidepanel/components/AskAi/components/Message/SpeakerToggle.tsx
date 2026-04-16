import SpeakerIcon from "@/extension/sidepanel/assets/SpeakerIcon";
import SpeakerMuteIcon from "@/extension/sidepanel/assets/SpeakerMuteIcon";
import { useAskAiStore } from "@/shared/hooks";

const SpeakerToggle = () => {
  const isAudioEnabled = useAskAiStore((s) => s.isAudioEnabled);
  const setIsAudioEnabled = useAskAiStore((s) => s.setIsAudioEnabled);

  return (
    <button
      type="button"
      aria-label={isAudioEnabled ? "Disable audio responses" : "Enable audio responses"}
      className="flex items-center justify-center rounded-lg border-none bg-transparent p-1 cursor-pointer transition-opacity hover:opacity-80 active:opacity-60"
      onClick={() => setIsAudioEnabled(!isAudioEnabled)}
    >
      {isAudioEnabled ? <SpeakerIcon /> : <SpeakerMuteIcon />}
    </button>
  );
};

export default SpeakerToggle;

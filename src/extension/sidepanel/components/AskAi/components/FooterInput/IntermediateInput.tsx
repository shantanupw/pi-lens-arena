import BlackMicIcon from "../../assets/BlackMicIcon";
import KeyboardInputIcon from "../../assets/KeyboardInputIcon";

interface IntermediateInputProps {
  onSelectKeyboard: () => void;
  onSelectMic: () => void;
}

const IntermediateInput = (props: IntermediateInputProps) => {
  const { onSelectKeyboard, onSelectMic } = props;

  return (
    <div className="relative flex w-full bg-[#1E1E24] p-5 border-t border-t-[#42424D]">
      <div className="absolute left-5 flex items-start">
        <button
          type="button"
          className="flex rounded-full bg-[#17171C] p-3"
          onClick={onSelectKeyboard}
        >
          <KeyboardInputIcon />
        </button>
      </div>
      <div className="flex w-full items-start justify-center">
        <button
          type="button"
          className="flex rounded-full bg-gradient-to-b from-[#84CAFF] to-[#9B8AFB] p-3"
          onClick={onSelectMic}
        >
          <BlackMicIcon />
        </button>
      </div>
    </div>
  );
};

export default IntermediateInput;


import MicIcon from "../../assets/MicIcon";
import SendIcon from "../../assets/SendIcon";
import StopIcon from "../../assets/StopIcon";

interface CompactInputProps {
  value: string;
  onChange: (value: string) => void;
  onClickMic: () => void;
  onClickSend: () => void;
  isAwaitingAssistant?: boolean;
  onStopReply?: () => void;
  containerClassName: string;
}

const CompactInput = (props: CompactInputProps) => {
  const {
    value,
    onChange,
    onClickMic,
    onClickSend,
    isAwaitingAssistant = false,
    onStopReply,
    containerClassName,
  } = props;

  return (
    <div className={containerClassName}>
      <div className="flex w-full items-center justify-between rounded-xl bg-[#111118] px-4 py-4">
        <input
          type="text"
          value={value}
          placeholder="Type your doubt here."
          className="mr-3 flex-1 bg-transparent text-sm text-[#A1A1AA] outline-none placeholder:text-[#A1A1AA]"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              if (isAwaitingAssistant) {
                event.preventDefault();
                return;
              }
              if (value.trim().length > 0) {
                event.preventDefault();
                onClickSend();
              }
            }
          }}
        />
        <button
          type="button"
          className="flex h-8 w-8 shrink-0 items-center justify-center"
          onClick={() => {
            if (isAwaitingAssistant) {
              onStopReply?.();
              return;
            }
            if (value.trim().length > 0) {
              onClickSend();
              return;
            }

            onClickMic();
          }}
        >
          {isAwaitingAssistant ? (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5E5E5]">
              <StopIcon />
            </span>
          ) : value.trim().length > 0 ? (
            <SendIcon />
          ) : (
            <MicIcon />
          )}
        </button>
      </div>
    </div>
  );
};

export default CompactInput;

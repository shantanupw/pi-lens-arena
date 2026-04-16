import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import styles from "./Message.module.css";
import { useTypewriter } from "../../hooks/useTypewriter";
import { useProgressiveText } from "../../hooks/useProgressiveText";

interface ImagePreviewModalProps {
  isOpen: boolean;
  src: string;
  alt: string;
  onClose: () => void;
}

const ImagePreviewModal = (props: ImagePreviewModalProps) => {
  const { isOpen, src, alt, onClose } = props;

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
      onClick={onClose}
    >
      <div className="relative max-h-[90vh] max-w-[90vw]">
        <img
          src={src}
          alt={alt}
          className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
        />
      </div>
    </div>
  );
};

export type MessageRole = "user" | "assistant";

interface MessageProps {
  role: MessageRole;
  content: string;
  screenshot?: string;
  trailingContent?: ReactNode;
  leadingContent?: ReactNode;
  footerContent?: ReactNode;
  messageId?: string;
  isStreamingMessage?: boolean;
  onStreamingComplete?: () => void;
  revealMsPerToken?: number;
  revealPauses?: Array<{ afterToken: number; delayMs: number }>;
  isChunkComplete?: boolean;
  /** Defaults true — single bubble when omitted */
  isFirstChunkInGroup?: boolean;
  /** Defaults true — single bubble when omitted */
  isLastChunkInGroup?: boolean;
}

const Message = (props: MessageProps) => {
  const {
    role,
    content,
    screenshot,
    trailingContent,
    leadingContent,
    footerContent,
    isStreamingMessage = false,
    onStreamingComplete,
    revealMsPerToken,
    isChunkComplete = false,
    isFirstChunkInGroup = true,
    isLastChunkInGroup = true,
  } = props;

  const isUser = role === "user";

  const bubbleRadiusStyle: CSSProperties = useMemo(() => {
    if (!isUser) {
      if (isFirstChunkInGroup && !isLastChunkInGroup) {
        return {
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          borderBottomRightRadius: 24,
          borderBottomLeftRadius: 4,
        };
      }
      if (!isFirstChunkInGroup && isLastChunkInGroup) {
        return {
          borderTopLeftRadius: 4,
          borderTopRightRadius: 24,
          borderBottomRightRadius: 24,
          borderBottomLeftRadius: 24,
        };
      }
      if (!isFirstChunkInGroup && !isLastChunkInGroup) {
        return {
          borderTopLeftRadius: 4,
          borderTopRightRadius: 24,
          borderBottomRightRadius: 24,
          borderBottomLeftRadius: 4,
        };
      }
      return {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderBottomRightRadius: 24,
        borderBottomLeftRadius: 4,
      };
    }

    if (isFirstChunkInGroup && !isLastChunkInGroup) {
      return {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderBottomRightRadius: 4,
        borderBottomLeftRadius: 24,
      };
    }
    if (!isFirstChunkInGroup && isLastChunkInGroup) {
      return {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 4,
        borderBottomRightRadius: 24,
        borderBottomLeftRadius: 24,
      };
    }
    if (!isFirstChunkInGroup && !isLastChunkInGroup) {
      return {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 4,
        borderBottomRightRadius: 4,
        borderBottomLeftRadius: 24,
      };
    }
    return {
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderBottomRightRadius: 4,
      borderBottomLeftRadius: 24,
    };
  }, [isUser, isFirstChunkInGroup, isLastChunkInGroup]);

  const assistantBorderStyle: CSSProperties | undefined = useMemo(() => {
    if (isUser) return undefined;
    const color = "#3A3A46";
    const solid = "1px solid " + color;
    if (isFirstChunkInGroup && isLastChunkInGroup) {
      return { border: solid };
    }
    if (isFirstChunkInGroup && !isLastChunkInGroup) {
      return {
        borderTop: solid,
        borderLeft: solid,
        borderRight: solid,
        borderBottom: "none",
      };
    }
    if (!isFirstChunkInGroup && !isLastChunkInGroup) {
      return {
        borderTop: "none",
        borderLeft: solid,
        borderRight: solid,
        borderBottom: "none",
      };
    }
    return {
      borderTop: "none",
      borderLeft: solid,
      borderRight: solid,
      borderBottom: solid,
    };
  }, [isUser, isFirstChunkInGroup, isLastChunkInGroup]);

  const bubbleCombinedStyle: CSSProperties = useMemo(
    () => ({ ...bubbleRadiusStyle, ...assistantBorderStyle }),
    [bubbleRadiusStyle, assistantBorderStyle],
  );
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);

  const useAudioSyncedReveal = !isUser && isStreamingMessage && revealMsPerToken != null;

  const progressiveText = useProgressiveText(
    content,
    useAudioSyncedReveal,
    isChunkComplete,
    revealMsPerToken ?? 55,
    onStreamingComplete,
  );

  const { displayText: typewriterText } = useTypewriter(
    content,
    !isUser && isStreamingMessage && !useAudioSyncedReveal,
    120,
    onStreamingComplete,
  );

  let displayContent: string;
  if (isUser) {
    displayContent = content;
  } else if (useAudioSyncedReveal) {
    displayContent = isChunkComplete ? content : progressiveText;
  } else if (isStreamingMessage) {
    displayContent = typewriterText;
  } else {
    displayContent = content;
  }

  return (
    <div>
      <div className={`flex w-full gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
        {!isUser && leadingContent ? (
          <div className="mr-2 flex items-end pb-1">{leadingContent}</div>
        ) : null}
        <div className="flex max-w-[80%] flex-col gap-2">
          <div className="flex items-end gap-2">
            <div
              style={isUser ? bubbleRadiusStyle : bubbleCombinedStyle}
              className={`${styles.messageEnter} flex-1 px-4 py-3 font-sans text-base leading-6 break-words ${
                isUser
                  ? "bg-gradient-to-r from-[#84CAFF] to-[#9B8AFB] text-grey-white whitespace-pre-wrap"
                  : "overflow-x-auto bg-[var(--Auxillary-Link-100,#333D47)] text-text-heading"
              }`}
            >
              {screenshot ? (
                <button
                  type="button"
                  className="mb-1 w-full cursor-zoom-in"
                  onClick={() => {
                    setIsImagePreviewOpen(true);
                  }}
                >
                  <img
                    src={screenshot}
                    alt="Video snapshot"
                    className="max-h-40 w-full rounded-md object-fill"
                  />
                </button>
              ) : null}
              {isUser ? (
                <div className="break-all">{content}</div>
              ) : (
                <div className={styles.assistantMarkdown}>
                  <Markdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      table: ({ children, ...tableProps }) => (
                        <div className={styles.tableWrapper}>
                          <table {...tableProps}>{children}</table>
                        </div>
                      ),
                    }}
                  >
                    {displayContent}
                  </Markdown>
                </div>
              )}
            </div>
            {trailingContent ? <div className="flex items-end">{trailingContent}</div> : null}
          </div>
          {screenshot ? (
            <ImagePreviewModal
              isOpen={isImagePreviewOpen}
              src={screenshot}
              alt="Video snapshot"
              onClose={() => {
                setIsImagePreviewOpen(false);
              }}
            />
          ) : null}
        </div>
      </div>
      {footerContent ? <div className={!isUser ? "pl-14" : ""}>{footerContent}</div> : null}
    </div>
  );
};

export default Message;


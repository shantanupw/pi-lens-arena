import { useCallback, useEffect, useState } from "react";
import { useAskAiStore } from "@/shared/hooks";
import type { AskAiMessage } from "@/shared/hooks/useAskAiStore";
import {
  getConversationMessages,
  type ConversationMessage,
} from "@/shared/services/conversation-messages.service";

const HISTORY_PAGE_LIMIT = 5;

/**
 * Convert display math ($$...$$) to inline math ($...$) inside markdown table rows
 * so KaTeX renders them inline within table cells.
 */
const fixDisplayMathInTables = (text: string): string => {
  return text.replace(
    /^(\|.+\|)$/gm,
    (row) => row.replace(/\$\$(.*?)\$\$/g, (_, expr) => `$${expr.trim()}$`),
  );
};

/**
 * Repair common LaTeX commands broken by escape-sequence interpretation.
 * e.g. \neq → the \n became a newline/space, leaving "\ eq" or "\<newline>eq".
 * Only applied inside math delimiters ($..$ or $$..$$).
 */
const repairBrokenLatexCommands = (text: string): string => {
  // Map of broken suffix → correct command
  const brokenCommands: Record<string, string> = {
    eq: "\\neq", eqslant: "\\neqslant", eg: "\\neg",
    u: "\\nu", abla: "\\nabla", ot: "\\not",
    less: "\\nless", leq: "\\nleq", geq: "\\ngeq",
    gtr: "\\ngtr", mid: "\\nmid", otin: "\\notin",
    heta: "\\theta", au: "\\tau", imes: "\\times",
    ext: "\\text", extbf: "\\textbf", extit: "\\textit",
    o: "\\to", riangle: "\\triangle", ilde: "\\tilde",
    ho: "\\rho", ight: "\\right", angle: "\\rangle",
  };

  // Build a pattern that matches \ followed by whitespace then one of the suffixes
  const suffixes = Object.keys(brokenCommands)
    .sort((a, b) => b.length - a.length); // longest first
  const suffixPattern = suffixes.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

  const commandRegex = new RegExp(`\\\\\\s+(${suffixPattern})(?![a-zA-Z])`, "g");

  // Apply only inside math delimiters
  const fixInMath = (math: string) =>
    math.replace(commandRegex, (_, suffix: string) => brokenCommands[suffix] ?? `\\${suffix}`);

  // Fix display math $$...$$
  let result = text.replace(/\$\$[\s\S]*?\$\$/g, fixInMath);
  // Fix inline math $...$
  result = result.replace(/\$(?!\$)((?:[^$\\]|\\.)+?)\$/g, (match) => fixInMath(match));

  return result;
};

const isAssistantApiMessage = (msg: ConversationMessage): boolean => {
  return (
    msg.metadata?.some((m) => m.type === "video_copilot_response") ?? false
  );
};

const convertApiMessageToAskAiMessages = (
  msg: ConversationMessage,
): AskAiMessage[] => {
  const isAssistant = isAssistantApiMessage(msg);
  const createdAt = new Date(msg.created_at).getTime();

  if (!isAssistant) {
    return [
      {
        id: msg.id,
        role: "user" as const,
        content: msg.text || "",
        createdAt,
        screenshot: msg.media_url || undefined,
      },
    ];
  }

  const voted = msg.voted === true || msg.voted === false ? (msg.voted as boolean) : null;

  // Split assistant message on <START_CHUNK> to produce separate bubbles
  const rawChunks = (msg.text || "").split(/<START_CHU?N?K?>?/g).filter((c) => c.trim());

  if (rawChunks.length === 0) {
    return [
      {
        id: msg.id,
        role: "assistant" as const,
        content: "",
        createdAt,
        serverMessageId: msg.id,
        voted,
      },
    ];
  }

  return rawChunks.map((chunk, idx) => {
    let content = chunk.trim();
    content = fixDisplayMathInTables(content);
    content = repairBrokenLatexCommands(content);
    return {
      id: idx === 0 ? msg.id : `${msg.id}-chunk-${idx}`,
      role: "assistant" as const,
      content,
      createdAt,
      serverMessageId: msg.id,
      voted,
    };
  });
};

interface UseConversationMessagesReturn {
  isLoadingHistory: boolean;
  isLoadingMore: boolean;
  isHistoryLoaded: boolean;
  hasMore: boolean;
  loadMoreMessages: () => Promise<void>;
}

export const useConversationMessages = (
  conversationId?: string,
): UseConversationMessagesReturn => {
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [isHistoryLoaded, setIsHistoryLoaded] = useState(false);

  // Reset state when conversationId changes
  useEffect(() => {
    setIsHistoryLoaded(false);
    setNextPageToken(null);
  }, [conversationId]);

  // Load initial history when conversationId is available
  useEffect(() => {
    if (!conversationId || isHistoryLoaded || isLoadingHistory) {
      return;
    }

    const loadHistory = async () => {
      setIsLoadingHistory(true);

      try {
        const response = await getConversationMessages({
          conversationId,
          limit: HISTORY_PAGE_LIMIT,
        });

        const apiMessages = response.data?.messages ?? [];

        if (apiMessages.length > 0) {
          const converted = apiMessages
            .filter((m) => !m.is_deleted)
            .flatMap(convertApiMessageToAskAiMessages)
            .reverse(); // API returns newest first, we need chronological order

          useAskAiStore.getState().setMessages(converted);
        }

        setNextPageToken(response.data?.next_page_token ?? null);
      } catch (error) {
        console.error("[useConversationMessages] Failed to load history", {
          error,
          conversationId,
        });
      } finally {
        setIsLoadingHistory(false);
        setIsHistoryLoaded(true);
      }
    };

    void loadHistory();
  }, [conversationId, isHistoryLoaded, isLoadingHistory]);

  const loadMoreMessages = useCallback(async () => {
    if (!conversationId || !nextPageToken || isLoadingMore) {
      return;
    }

    setIsLoadingMore(true);

    try {
      const response = await getConversationMessages({
        conversationId,
        limit: HISTORY_PAGE_LIMIT,
        pageState: nextPageToken,
      });

      const apiMessages = response.data?.messages ?? [];

      if (apiMessages.length > 0) {
        const converted = apiMessages
          .filter((m) => !m.is_deleted)
          .flatMap(convertApiMessageToAskAiMessages)
          .reverse();

        useAskAiStore.getState().prependMessages(converted);
      }

      setNextPageToken(response.data?.next_page_token ?? null);
    } catch (error) {
      console.error("[useConversationMessages] Failed to load more", {
        error,
        conversationId,
      });
    } finally {
      setIsLoadingMore(false);
    }
  }, [conversationId, nextPageToken, isLoadingMore]);

  return {
    isLoadingHistory,
    isLoadingMore,
    isHistoryLoaded,
    hasMore: !!nextPageToken,
    loadMoreMessages,
  };
};

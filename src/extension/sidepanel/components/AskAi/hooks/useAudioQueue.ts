import { useCallback, useRef } from "react";
import {
  hexChunksToBlob,
  buildRevealPlanFromDuration,
  DEFAULT_MS_PER_CHAR,
  MIN_MS_PER_CHAR,
  MAX_MS_PER_CHAR,
  type RevealPlan,
} from "@/shared/utils/audioUtils";
import type { SSEChunk } from "@/shared/services/video-co-pilot.service";

type Hex = string;

interface AudioGroup {
  currentChunkId?: number;
  queue: number[];
  audioMap: Map<number, Hex[]>;
  textMap: Map<number, SSEChunk>;
  played: Set<number>;
  hasDone: boolean;
  audioBoundaryConfirmed: Set<number>;
  maxTextChunkId: number;
  playingChunkId?: number;
  preparedUrlMap: Map<number, string>;
  preparedCountMap: Map<number, number>;
  preloadedAudioMap: Map<number, { audio: HTMLAudioElement; durationMs: number }>;
  preloadingChunks: Set<number>;
}

interface UseAudioQueueOptions {
  onDisplayText: (
    textChunk: SSEChunk,
    revealPlan?: RevealPlan,
  ) => void;
  onAudioStart?: (messageId: string, chunkId: number) => void;
  onAudioEnd?: (messageId: string, chunkId: number) => void;
  onQueueDrained?: (messageId: string) => void;
  isAudioEnabled?: boolean;
}

export function useAudioQueue({
  onDisplayText,
  onAudioStart,
  onAudioEnd,
  onQueueDrained,
  isAudioEnabled = false,
}: UseAudioQueueOptions) {
  const groupsRef = useRef<Map<string, AudioGroup>>(new Map());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playingRef = useRef<boolean>(false);
  const startingRef = useRef<boolean>(false);
  const currentUrlRef = useRef<string | null>(null);
  const currentPlayingMessageIdRef = useRef<string | null>(null);
  const textRevealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAudioEnabledRef = useRef<boolean>(isAudioEnabled);
  isAudioEnabledRef.current = isAudioEnabled;

  const getGroup = (messageId: string): AudioGroup => {
    let g = groupsRef.current.get(messageId);
    if (!g) {
      g = {
        currentChunkId: undefined,
        queue: [],
        audioMap: new Map(),
        textMap: new Map(),
        played: new Set(),
        hasDone: false,
        playingChunkId: undefined,
        preparedUrlMap: new Map(),
        preparedCountMap: new Map(),
        audioBoundaryConfirmed: new Set(),
        maxTextChunkId: -1,
        preloadedAudioMap: new Map(),
        preloadingChunks: new Set(),
      };
      groupsRef.current.set(messageId, g);
    }
    return g;
  };

  const safeStopAndRevoke = () => {
    if (textRevealTimeoutRef.current) {
      clearTimeout(textRevealTimeoutRef.current);
      textRevealTimeoutRef.current = null;
    }
    try {
      if (audioRef.current) {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    } catch {
      // ignore
    }
    try {
      if (currentUrlRef.current) URL.revokeObjectURL(currentUrlRef.current);
    } catch {
      // ignore
    }
    currentUrlRef.current = null;
    audioRef.current = null;
    playingRef.current = false;
    startingRef.current = false;
  };

  const revokePrepared = (g: AudioGroup, chunkId: number, currentUrl?: string | null) => {
    const url = g.preparedUrlMap.get(chunkId);
    if (!url) return;
    try {
      if (!currentUrl || url !== currentUrl) URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
    g.preparedUrlMap.delete(chunkId);
    g.preparedCountMap.delete(chunkId);
  };

  const pruneChunkBuffers = (g: AudioGroup, chunkId: number) => {
    g.audioMap.delete(chunkId);
    revokePrepared(g, chunkId, currentUrlRef.current);
    g.textMap.delete(chunkId);
    const preloaded = g.preloadedAudioMap.get(chunkId);
    if (preloaded) {
      try {
        preloaded.audio.src = "";
      } catch {
        // ignore
      }
      g.preloadedAudioMap.delete(chunkId);
    }
    g.preloadingChunks.delete(chunkId);
  };

  const buildPreparedFor = (g: AudioGroup, chunkId: number) => {
    const hexList = g.audioMap.get(chunkId) || [];
    const count = hexList.length;
    const prevCount = g.preparedCountMap.get(chunkId) || 0;
    if (count === 0 || count === prevCount) return;

    revokePrepared(g, chunkId, currentUrlRef.current);

    const blob = hexChunksToBlob(hexList);
    const url = URL.createObjectURL(blob);
    g.preparedUrlMap.set(chunkId, url);
    g.preparedCountMap.set(chunkId, count);
  };

  const preloadAudioForChunk = (g: AudioGroup, messageId: string, chunkId: number) => {
    if (g.preloadedAudioMap.has(chunkId) || g.preloadingChunks.has(chunkId)) return;
    if (g.played.has(chunkId)) return;

    const hexList = g.audioMap.get(chunkId) || [];
    if (hexList.length === 0) return;

    g.preloadingChunks.add(chunkId);

    buildPreparedFor(g, chunkId);
    const url = g.preparedUrlMap.get(chunkId);
    if (!url) {
      g.preloadingChunks.delete(chunkId);
      return;
    }

    const audio = new Audio(url);
    audio.preload = "auto";

    const cleanup = () => {
      audio.removeEventListener("loadedmetadata", handleMetadata);
      audio.removeEventListener("error", handleError);
      clearTimeout(timeoutId);
    };

    const handleMetadata = () => {
      cleanup();
      const durationMs =
        isFinite(audio.duration) && audio.duration > 0
          ? Math.round(audio.duration * 1000)
          : 0;
      g.preloadedAudioMap.set(chunkId, { audio, durationMs });
      g.preloadingChunks.delete(chunkId);
      setTimeout(() => void maybePlayCurrent(messageId), 0);
    };

    const handleError = () => {
      cleanup();
      g.preloadingChunks.delete(chunkId);
      g.preloadedAudioMap.set(chunkId, { audio, durationMs: 0 });
      setTimeout(() => void maybePlayCurrent(messageId), 0);
    };

    const timeoutId = setTimeout(() => {
      cleanup();
      g.preloadingChunks.delete(chunkId);
      g.preloadedAudioMap.set(chunkId, { audio, durationMs: 0 });
      setTimeout(() => void maybePlayCurrent(messageId), 0);
    }, 500);

    if (audio.readyState >= 1) {
      handleMetadata();
    } else {
      audio.addEventListener("loadedmetadata", handleMetadata, { once: true });
      audio.addEventListener("error", handleError, { once: true });
    }
  };

  const maybePlayCurrent = (messageId: string) => {
    const g = getGroup(messageId);
    const chunkId = g.currentChunkId;
    if (chunkId == null) return;

    if (currentPlayingMessageIdRef.current && currentPlayingMessageIdRef.current !== messageId) {
      safeStopAndRevoke();
      currentPlayingMessageIdRef.current = null;
    }

    if (playingRef.current || startingRef.current) return;

    const hexList = g.audioMap.get(chunkId) || [];
    const hasAudio = isAudioEnabledRef.current && hexList.length > 0;

    const audioBoundaryReady = g.audioBoundaryConfirmed.has(chunkId) || g.hasDone;
    if (hasAudio && !audioBoundaryReady) return;

    if (g.played.has(chunkId)) {
      if (g.queue.length > 0) {
        const nextId = g.queue.shift()!;
        g.currentChunkId = nextId;
        setTimeout(() => void maybePlayCurrent(messageId), 0);
      } else {
        g.currentChunkId = undefined;
        if (g.hasDone) onQueueDrained?.(messageId);
        if (g.hasDone) groupsRef.current.delete(messageId);
      }
      return;
    }

    startingRef.current = true;
    buildPreparedFor(g, chunkId);

    const textChunk = g.textMap.get(chunkId);
    const textForChunk = textChunk?.text ?? "";
    const textLength = textForChunk.length;

    // ========= TEXT-ONLY PATH (audio disabled or no audio data) =========
    if (!hasAudio) {
      startingRef.current = false;
      playingRef.current = true;
      currentPlayingMessageIdRef.current = messageId;
      g.playingChunkId = chunkId;

      const msPerChar = DEFAULT_MS_PER_CHAR;
      const baseTotalDuration = Math.max(200, textLength * msPerChar);
      const plan = buildRevealPlanFromDuration(textForChunk, baseTotalDuration);

      if (textChunk) {
        onDisplayText(textChunk, plan);
      }

      const pauseTotal = plan.pauses.reduce((sum, p) => sum + p.delayMs, 0);
      const actualRevealDuration = Math.max(200, textLength * plan.msPerToken + pauseTotal);
      const CHUNK_TRANSITION_BUFFER_MS = 500;
      const duration = actualRevealDuration + CHUNK_TRANSITION_BUFFER_MS;

      const finishAndAdvanceTextOnly = () => {
        g.played.add(chunkId);
        g.playingChunkId = undefined;
        playingRef.current = false;
        onAudioEnd?.(messageId, chunkId);
        pruneChunkBuffers(g, chunkId);

        if (g.queue.length > 0) {
          const nextId = g.queue.shift()!;
          g.currentChunkId = nextId;
          if (g.audioBoundaryConfirmed.has(nextId) || g.hasDone) {
            preloadAudioForChunk(g, messageId, nextId);
          }
          setTimeout(() => void maybePlayCurrent(messageId), 0);
        } else {
          g.currentChunkId = undefined;
          if (g.hasDone) onQueueDrained?.(messageId);
          if (g.hasDone) groupsRef.current.delete(messageId);
        }
      };

      textRevealTimeoutRef.current = setTimeout(finishAndAdvanceTextOnly, duration);
      return;
    }

    // ========= AUDIO + TEXT PATH =========
    const preloaded = g.preloadedAudioMap.get(chunkId);

    if (!preloaded) {
      if (g.preloadingChunks.has(chunkId)) {
        startingRef.current = false;
        return;
      }
      startingRef.current = false;
      preloadAudioForChunk(g, messageId, chunkId);
      return;
    }

    const audio = preloaded.audio;
    const audioDurationMs = preloaded.durationMs;

    audioRef.current = audio;
    currentUrlRef.current = g.preparedUrlMap.get(chunkId) || null;
    g.playingChunkId = chunkId;

    let msPerChar: number;
    if (audioDurationMs && audioDurationMs > 0 && textLength > 0) {
      msPerChar = Math.max(
        MIN_MS_PER_CHAR,
        Math.min(MAX_MS_PER_CHAR, Math.floor(audioDurationMs / textLength)),
      );
    } else if (textLength > 0) {
      const estimatedBytes = hexList.reduce((sum, hex) => sum + hex.length / 2, 0);
      const estimatedDurationMs =
        estimatedBytes > 0 ? (estimatedBytes / 2000) * 1000 : textLength * 50;
      msPerChar = Math.max(
        MIN_MS_PER_CHAR,
        Math.min(MAX_MS_PER_CHAR, Math.floor(estimatedDurationMs / textLength)),
      );
    } else {
      msPerChar = 50;
    }

    const plan: RevealPlan = {
      msPerToken: msPerChar,
      pauses: [],
    };

    playingRef.current = true;
    startingRef.current = false;
    currentPlayingMessageIdRef.current = messageId;

    if (textChunk) {
      onDisplayText(textChunk, plan);
    }

    onAudioStart?.(messageId, chunkId);

    const AUDIO_CHUNK_TRANSITION_BUFFER_MS = 100;

    const finishAndAdvance = () => {
      g.played.add(chunkId);
      g.playingChunkId = undefined;

      onAudioEnd?.(messageId, chunkId);
      safeStopAndRevoke();
      pruneChunkBuffers(g, chunkId);

      if (g.queue.length > 0) {
        const nextId = g.queue.shift()!;
        g.currentChunkId = nextId;

        if (g.audioBoundaryConfirmed.has(nextId) || g.hasDone) {
          preloadAudioForChunk(g, messageId, nextId);
        }

        setTimeout(() => void maybePlayCurrent(messageId), AUDIO_CHUNK_TRANSITION_BUFFER_MS);
      } else {
        g.currentChunkId = undefined;
        if (g.hasDone) onQueueDrained?.(messageId);
        if (g.hasDone) groupsRef.current.delete(messageId);
      }
    };

    audio.onended = () => finishAndAdvance();
    audio.onerror = () => finishAndAdvance();

    const shouldMute = !isAudioEnabledRef.current;
    audio.muted = shouldMute;
    audio.volume = shouldMute ? 0 : 1;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        audio.play().catch(() => {
          finishAndAdvance();
        });
      });
    });
  };

  const handleTextChunk = useCallback((chunk: SSEChunk): boolean => {
    const messageId = chunk.message_id;
    const chunkId =
      typeof chunk.chunk_id === "string"
        ? parseInt(chunk.chunk_id, 10)
        : chunk.chunk_id;

    if (chunkId === undefined || isNaN(chunkId)) {
      return false;
    }

    const g = getGroup(messageId);
    g.textMap.set(chunkId, chunk);

    if (chunkId > g.maxTextChunkId) {
      for (const [prevId] of g.textMap.entries()) {
        if (prevId < chunkId && !g.audioBoundaryConfirmed.has(prevId)) {
          g.audioBoundaryConfirmed.add(prevId);
          preloadAudioForChunk(g, messageId, prevId);
        }
      }
      g.maxTextChunkId = chunkId;

      if (g.currentChunkId != null && g.audioBoundaryConfirmed.has(g.currentChunkId)) {
        preloadAudioForChunk(g, messageId, g.currentChunkId);
        setTimeout(() => void maybePlayCurrent(messageId), 0);
      }
    }

    if (g.currentChunkId == null) {
      g.currentChunkId = chunkId;
      buildPreparedFor(g, chunkId);
      return true;
    }

    g.queue.push(chunkId);
    setTimeout(() => void maybePlayCurrent(messageId), 0);
    return false;
  }, []);

  const handleAudioChunk = useCallback(
    (messageId: string, chunkId: number, audioHex: string) => {
      const g = getGroup(messageId);
      if (g.played.has(chunkId)) return;

      const arr = g.audioMap.get(chunkId) ?? [];
      arr.push(audioHex);
      g.audioMap.set(chunkId, arr);

      if (!g.queue.includes(chunkId) && g.currentChunkId !== chunkId) {
        g.queue.push(chunkId);
      }
    },
    [],
  );

  const handleDone = useCallback((messageId: string) => {
    const g = getGroup(messageId);
    g.hasDone = true;

    for (const [chunkId] of g.textMap.entries()) {
      if (!g.audioBoundaryConfirmed.has(chunkId)) {
        g.audioBoundaryConfirmed.add(chunkId);
        preloadAudioForChunk(g, messageId, chunkId);
      }
    }
    setTimeout(() => void maybePlayCurrent(messageId), 0);
  }, []);

  const reset = useCallback((messageId?: string) => {
    if (messageId) {
      const g = groupsRef.current.get(messageId);
      if (g) {
        for (const [, url] of g.preparedUrlMap.entries()) {
          try {
            if (url !== currentUrlRef.current) URL.revokeObjectURL(url);
          } catch {
            // ignore
          }
        }
        for (const [, preloaded] of g.preloadedAudioMap.entries()) {
          try {
            preloaded.audio.src = "";
          } catch {
            // ignore
          }
        }
      }
      groupsRef.current.delete(messageId);
      if (currentPlayingMessageIdRef.current === messageId) {
        currentPlayingMessageIdRef.current = null;
      }
    } else {
      for (const g of groupsRef.current.values()) {
        for (const [, url] of g.preparedUrlMap.entries()) {
          try {
            if (url !== currentUrlRef.current) URL.revokeObjectURL(url);
          } catch {
            // ignore
          }
        }
        for (const [, preloaded] of g.preloadedAudioMap.entries()) {
          try {
            preloaded.audio.src = "";
          } catch {
            // ignore
          }
        }
      }
      groupsRef.current.clear();
      currentPlayingMessageIdRef.current = null;
    }
    safeStopAndRevoke();
  }, []);

  const syncMuteState = useCallback(() => {
    if (!audioRef.current) return;
    try {
      const shouldMute = !isAudioEnabledRef.current;
      audioRef.current.muted = shouldMute;
      audioRef.current.volume = shouldMute ? 0 : 1;
    } catch {
      // ignore
    }
  }, []);

  const isPlaybackIdle = useCallback(() => {
    return (
      groupsRef.current.size === 0 &&
      !playingRef.current &&
      !startingRef.current &&
      textRevealTimeoutRef.current == null
    );
  }, []);

  return {
    handleTextChunk,
    handleAudioChunk,
    handleDone,
    reset,
    syncMuteState,
    isPlaybackIdle,
  };
}

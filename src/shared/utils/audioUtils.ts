/**
 * Audio utility functions for TTS playback.
 * Converts hex-encoded audio data from SSE stream into playable blobs.
 * Also provides text-reveal timing utilities for audio-synced progressive text.
 */

export const MIN_MS_PER_CHAR = 20;
export const MAX_MS_PER_CHAR = 100;
export const DEFAULT_MS_PER_CHAR = 55;

export interface RevealPlan {
  msPerToken: number;
  pauses: Array<{ afterToken: number; delayMs: number }>;
}

/**
 * Tokenizes a string into individual characters for smooth reveal.
 */
export const tokenize = (s: string): string[] => (s ? s.split("") : []);

/**
 * Computes pause timings for punctuation characters.
 * Sentence-ending marks get longer pauses than commas/semicolons.
 */
export function computePauses(
  tokens: string[],
  baseMs: number,
): Array<{ afterToken: number; delayMs: number }> {
  const pauses: Array<{ afterToken: number; delayMs: number }> = [];

  for (let i = 0; i < tokens.length; i++) {
    const char = tokens[i];
    if (!char) continue;

    if (char === "\n") {
      pauses.push({ afterToken: i + 1, delayMs: Math.round(baseMs * 3) });
    } else if (/[.?!]/.test(char)) {
      pauses.push({ afterToken: i + 1, delayMs: Math.round(baseMs * 4) });
    } else if (/[,;:]/.test(char)) {
      pauses.push({ afterToken: i + 1, delayMs: Math.round(baseMs * 2) });
    }
  }

  return pauses;
}

/**
 * Builds a reveal plan that distributes `totalMs` across characters,
 * weighting punctuation more heavily so pauses feel natural.
 * Used to sync character reveal speed with audio duration.
 */
export function buildRevealPlanFromDuration(
  text: string,
  totalMs: number,
): RevealPlan {
  const tokens = tokenize(text);
  const charCount = Math.max(1, tokens.length);

  let pauseMultiplier = 0;
  for (const char of tokens) {
    if (char === "\n") {
      pauseMultiplier += 3;
    } else if (/[.?!]/.test(char)) {
      pauseMultiplier += 4;
    } else if (/[,;:]/.test(char)) {
      pauseMultiplier += 2;
    }
  }

  const effectiveCharCount = charCount + pauseMultiplier;
  let msPerChar = Math.floor(totalMs / effectiveCharCount);
  msPerChar = Math.max(MIN_MS_PER_CHAR, Math.min(MAX_MS_PER_CHAR, msPerChar));

  const pauses = computePauses(tokens, msPerChar);
  return { msPerToken: msPerChar, pauses };
}

/** Convert a hex string to Uint8Array */
export const hexToUint8 = (hex: string): Uint8Array => {
  const clean = hex.replace(/\s+/g, "").replace(/^0x/i, "");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    out[i / 2] = parseInt(clean.substr(i, 2), 16);
  }
  return out;
};

/** Detect MIME type from the first few bytes of hex-encoded audio */
export const detectMimeFromHex = (hex: string): string => {
  const clean = hex.replace(/\s+/g, "").replace(/^0x/i, "");
  if (clean.startsWith("494433")) return "audio/mpeg";
  const b0 = parseInt(clean.slice(0, 2), 16);
  const b1 = parseInt(clean.slice(2, 4), 16);
  if (b0 === 0xff && (b1 & 0xe0) === 0xe0) return "audio/mpeg";
  return "audio/mpeg";
};

/** Concatenate multiple Uint8Array parts into one */
export const concatUint8 = (parts: Uint8Array[]): Uint8Array => {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
};

/** Convert an array of hex-encoded audio chunks into a single playable Blob */
export const hexChunksToBlob = (hexChunks: string[]): Blob => {
  const bytes = concatUint8(hexChunks.map(hexToUint8));
  const mime = detectMimeFromHex(hexChunks[0] ?? "");
  return new Blob([bytes], { type: mime });
};

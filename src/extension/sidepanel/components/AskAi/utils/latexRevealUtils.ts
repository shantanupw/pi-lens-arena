/**
 * LaTeX-aware progressive reveal helpers (ported from pw-video-player patterns).
 * Math segments render fully in one shot; text reveals char-by-char (or snaps past in typewriter mode).
 */

export function looksLikeMathContent(inner: string): boolean {
  if (inner.length === 0) return false;
  if (inner.includes("\\") || /[a-zA-Z{^_]/.test(inner)) return true;
  if (/[+\-*/=<>]/.test(inner) && /\d/.test(inner)) return true;
  return false;
}

export interface ContentSegment {
  type: "text" | "math";
  start: number;
  end: number;
}

/**
 * Parse text into content segments with char-position boundaries.
 * Used by progressive reveal to treat math as instant pop-in vs plain text char-by-char.
 */
export function parseContentSegments(text: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  let i = 0;

  while (i < text.length) {
    if (text[i] === "$" && text[i + 1] === "$") {
      const closeIdx = text.indexOf("$$", i + 2);
      if (closeIdx !== -1) {
        segments.push({ type: "math", start: i, end: closeIdx + 2 });
        i = closeIdx + 2;
        continue;
      } else {
        segments.push({ type: "text", start: i, end: text.length });
        break;
      }
    }

    if (text[i] === "$") {
      const closeIdx = text.indexOf("$", i + 1);
      if (closeIdx !== -1) {
        const inner = text.slice(i + 1, closeIdx);
        if (looksLikeMathContent(inner)) {
          segments.push({ type: "math", start: i, end: closeIdx + 1 });
          i = closeIdx + 1;
          continue;
        }
      }
    }

    const nextDollar = text.indexOf("$", i + (text[i] === "$" ? 1 : 0));
    if (nextDollar === -1 || (text[i] === "$" && nextDollar === i)) {
      segments.push({ type: "text", start: i, end: text.length });
      break;
    } else {
      segments.push({ type: "text", start: i, end: nextDollar });
      i = nextDollar;
    }
  }

  return segments;
}

/**
 * Compute target character index for LaTeX-aware progressive reveal.
 *
 * Text segments: reveal character-by-character at msPerChar speed.
 * Math segments: pop in instantly (index jumps to end of segment).
 *   - Text-only mode (isAudioSynced=false): 0ms duration for math.
 *   - Audio+text mode (isAudioSynced=true): charCount * msPerChar duration,
 *     equation is shown but cursor holds to keep audio in sync.
 */
export function computeLatexAwareTargetIndex(
  elapsed: number,
  msPerChar: number,
  segments: ContentSegment[],
  totalLength: number,
  isAudioSynced: boolean,
): number {
  let timeConsumed = 0;

  for (const seg of segments) {
    const charCount = seg.end - seg.start;

    if (seg.type === "text") {
      const segDuration = charCount * msPerChar;
      if (elapsed < timeConsumed + segDuration) {
        const timeIntoSeg = elapsed - timeConsumed;
        return seg.start + Math.floor(timeIntoSeg / msPerChar);
      }
      timeConsumed += segDuration;
    } else {
      const segDuration = isAudioSynced ? charCount * msPerChar : 0;
      if (elapsed < timeConsumed + segDuration) {
        return seg.end;
      }
      timeConsumed += segDuration;
    }
  }

  return totalLength;
}

/**
 * If reveal index lands inside a complete math block, snap forward to its end
 * so KaTeX never sees partial `$$...` delimiters.
 */
export function snapPastMath(text: string, index: number): number {
  const segments = parseContentSegments(text);
  for (const seg of segments) {
    if (seg.type === "math" && index > seg.start && index < seg.end) {
      return seg.end;
    }
  }
  return index;
}

import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentLoadingTask } from "pdfjs-dist";

// Configure PDF.js worker to use bundled version (CSP compliant - no external JS)
if (typeof chrome !== "undefined" && chrome?.runtime?.getURL) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    chrome.runtime.getURL("pdf.worker.min.mjs");
}

/** First chunk 64KB - initial fetch for doc structure */
const FIRST_CHUNK_SIZE = 64 * 1024;
/** Subsequent range requests 32KB */
const RANGE_CHUNK_SIZE = 32 * 1024;

/** Options for loading linearized PDFs (fast web view) - fallback when range transport fails */
export const getLinearizedPdfOptions = (url: string) => ({
  url,
  disableRange: false,
  disableStream: false,
  rangeChunkSize: RANGE_CHUNK_SIZE,
});

/** Options for non-linearized / legacy PDFs - single full fetch, no range requests */
export const getFallbackPdfOptions = (url: string) => ({
  url,
  disableRange: true,
  disableStream: false,
});

/**
 * Fetch PDF range. Sidepanel has host_permissions for static.pw.live, so direct fetch works.
 * (Background messaging loses ArrayBuffer in Chrome extension - would need base64 workaround.)
 */
async function fetchPdfRange(
  url: string,
  range?: string,
): Promise<{ status: number; data: ArrayBuffer; contentRange: string | null }> {
  const res = await fetch(url, {
    headers: range ? { Range: range } : undefined,
  });
  const data = await res.arrayBuffer();
  const contentRange = res.headers.get("Content-Range");
  return { status: res.status, data, contentRange };
}

export async function loadPdfWithRangeTransport(
  url: string,
): Promise<PDFDocumentLoadingTask> {
  try {
    // 1. Fetch first chunk directly (skip probe - saves 1 round trip)
    // Content-Range in 206 response gives total length
    const firstChunkEnd = FIRST_CHUNK_SIZE - 1;
    const firstRes = await fetchPdfRange(url, `bytes=0-${firstChunkEnd}`);

    // 2a. If 200 (server ignored Range), we typically got full file - use it directly.
    // If parsing fails (incomplete data), usePdfLoader will retry with URL fallback.
    if (firstRes.status === 200) {
      return pdfjsLib.getDocument({ data: firstRes.data });
    }

    if (firstRes.status !== 206) {
      throw new Error(`Range request failed: ${firstRes.status}`);
    }

    // 2b. Parse total length from Content-Range (e.g. "bytes 0-1048575/83861274")
    const totalMatch = firstRes.contentRange?.match(/bytes\s+\d+-\d+\/(\d+)/);
    const totalLength = totalMatch
      ? parseInt(totalMatch[1], 10)
      : firstRes.data.byteLength;
    if (totalLength <= 0) {
      throw new Error("Could not determine PDF length from Content-Range");
    }

    const firstChunk = new Uint8Array(firstRes.data);
    const firstChunkLen = firstChunk.length;

    // 3. Create transport with initialData - PDF.js parses immediately, doc promise resolves faster
    const transport = new pdfjsLib.PDFDataRangeTransport(
      totalLength,
      firstChunk,
      false,
    );
    transport.requestDataRange = (begin: number, end: number) => {
      // Serve from firstChunk if we already have this range (avoids redundant fetch)
      if (end <= firstChunkLen) {
        const slice = firstChunk.slice(begin, end);
        transport.onDataRange(begin, slice);
        return;
      }
      fetchPdfRange(url, `bytes=${begin}-${end - 1}`)
        .then((res) => {
          if (res.status >= 200 && res.status < 300) {
            transport.onDataRange(begin, new Uint8Array(res.data));
          } else {
            const err = new Error(
              `[PDF] Range fetch failed: status ${res.status} for bytes ${begin}-${end - 1}`,
            );
            console.error(err.message);
            transport.abort();
          }
        })
        .catch((err) => {
          const desc = err instanceof Error ? err.message : String(err);
          console.error("[PDF] Range fetch error:", desc);
          transport.abort();
        });
    };

    return pdfjsLib.getDocument({
      range: transport,
      rangeChunkSize: RANGE_CHUNK_SIZE,
      disableAutoFetch: true,
      disableStream: true, // No streaming prefetch; data fetched only when getPage() requests it
    });
  } catch (err) {
    console.warn("[PDF] Range transport failed, will fall back to URL:", err);
    throw err;
  }
}

export { pdfjsLib };

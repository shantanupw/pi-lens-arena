import { useState, useEffect, useCallback, useRef } from "react";
import type { MutableRefObject } from "react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from "pdfjs-dist";
import {
  pdfjsLib,
  getFallbackPdfOptions,
  loadPdfWithRangeTransport,
} from "../utils/pdfConfig";

type IsCancelledFn = () => boolean;

async function performPdfLoad(
  url: string,
  callbacks: {
    onPdfLoad?: (numPages: number) => void;
    onPdfError?: (error: Error) => void;
    setPdfDoc: (doc: PDFDocumentProxy | null) => void;
    setIsLoading: (v: boolean) => void;
    setLoadProgress: (v: number | null) => void;
    setError: (v: string | null) => void;
  },
  refs: {
    loadingTaskRef: MutableRefObject<PDFDocumentLoadingTask | null>;
  },
  isCancelled: IsCancelledFn,
): Promise<void> {
  if (isCancelled()) return;
  callbacks.setIsLoading(true);
  callbacks.setLoadProgress(0);
  callbacks.setError(null);
  callbacks.setPdfDoc(null);

  try {
    let loadingTask: PDFDocumentLoadingTask;
    let usedFallback = false;
    try {
      loadingTask = await loadPdfWithRangeTransport(url);
      console.log("[PDF] usePdfLoader: range transport succeeded");
    } catch (e) {
      console.log(
        "[PDF] usePdfLoader: range transport failed, using URL fallback",
        e,
      );
      usedFallback = true;
      loadingTask = pdfjsLib.getDocument(getFallbackPdfOptions(url));
    }
    refs.loadingTaskRef.current = loadingTask;
    if (isCancelled()) {
      loadingTask.destroy();
      refs.loadingTaskRef.current = null;
      return;
    }
    loadingTask.onProgress = (evt: { loaded: number; total: number }) => {
      const pct = evt.total ? Math.round((evt.loaded / evt.total) * 100) : 0;
      if (!isCancelled()) callbacks.setLoadProgress(pct);
    };
    let doc;
    try {
      doc = await loadingTask.promise;
    } catch (parseErr) {
      if (!usedFallback) {
        console.log(
          "[PDF] usePdfLoader: range parse failed, retrying with URL fallback",
          parseErr,
        );
        loadingTask.destroy();
        loadingTask = pdfjsLib.getDocument(getFallbackPdfOptions(url));
        refs.loadingTaskRef.current = loadingTask;
        doc = await loadingTask.promise;
      } else {
        throw parseErr;
      }
    }
    console.log("[PDF] doc loaded, numPages:", doc.numPages);

    if (!isCancelled()) {
      callbacks.setPdfDoc(doc);
      callbacks.setIsLoading(false);
      callbacks.setLoadProgress(100);
      callbacks.onPdfLoad?.(doc.numPages);
    }
  } catch (err) {
    console.error("PDF load error:", err);
    if (!isCancelled()) {
      const errorMessage = "Failed to load PDF";
      callbacks.setError(errorMessage);
      callbacks.setIsLoading(false);
      callbacks.onPdfError?.(
        err instanceof Error ? err : new Error(errorMessage),
      );
    }
  } finally {
    refs.loadingTaskRef.current = null;
  }
}

export const usePdfLoader = (
  pdfUrl: string | null | undefined,
  onPdfLoad?: (numPages: number) => void,
  onPdfError?: (error: Error) => void,
) => {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const isMountedRef = useRef(true);

  const callbacks = {
    onPdfLoad,
    onPdfError,
    setPdfDoc,
    setIsLoading,
    setLoadProgress,
    setError,
  };
  const refs = { loadingTaskRef };

  const loadPdf = useCallback(async () => {
    if (!pdfUrl) return;
    await performPdfLoad(pdfUrl, callbacks, refs, () => !isMountedRef.current);
  }, [pdfUrl, onPdfLoad, onPdfError]);

  useEffect(() => {
    let isCancelled = false;

    if (!pdfUrl) {
      setPdfDoc(null);
      return;
    }

    performPdfLoad(pdfUrl, callbacks, refs, () => isCancelled);

    return () => {
      isCancelled = true;
      const task = loadingTaskRef.current;
      if (task?.destroy) {
        task.destroy();
      }
      loadingTaskRef.current = null;
    };
  }, [pdfUrl, onPdfLoad, onPdfError]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const retry = useCallback(() => {
    loadPdf();
  }, [loadPdf]);

  return {
    pdfDoc,
    isLoading,
    loadProgress,
    error,
    retry,
  };
};

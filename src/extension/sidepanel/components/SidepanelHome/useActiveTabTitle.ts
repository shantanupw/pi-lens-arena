import { useEffect, useState } from "react";

/**
 * Active tab document title (Chrome extension API), or null if unavailable / empty.
 */
export function useActiveTabTitle() {
  const [tabTitle, setTabTitle] = useState<string | null>(null);

  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.tabs?.query) {
      return undefined;
    }

    const loadTitle = () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const t = tabs[0]?.title;
        setTabTitle(t && t.trim() ? t : null);
      });
    };

    loadTitle();

    const onActivated = () => loadTitle();
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.tabs.onUpdated.addListener(loadTitle);

    return () => {
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.tabs.onUpdated.removeListener(loadTitle);
    };
  }, []);

  return tabTitle;
}

import RouteList from "@/web/routes/RouteList";
import { useEffect, useRef } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { StorageKey } from "@/shared/lib/constants/sidepanelEnums";
import SidePanel from "./Sidepanel";

/**
 * Routes whose `location.state` should be serialised into chrome.storage
 * so we can restore them (with full data) on sidepanel re-open.
 * All values are plain JSON objects — no functions or circular refs.
 */
const RESTORABLE_STATE_ROUTES = new Set([
  "/pyqs/detail",
  "/pyqs/practice",
  "/quiz/practice",
]);

interface SavedRouteState {
  path: string;
  search: string;
  state: Record<string, unknown> | null;
}

/**
 * Persists the current hash path (+ query params + route state for
 * lightweight routes) to chrome.storage on every navigation, and
 * restores the saved deep path on initial mount so that closing and
 * reopening the sidepanel lands the user on the same screen.
 */
const RouteTracker = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const hasRestoredRef = useRef(false);

  // On initial mount, restore saved deep path.
  useEffect(() => {
    if (
      hasRestoredRef.current ||
      typeof chrome === "undefined" ||
      !chrome.storage?.local
    )
      return;
    hasRestoredRef.current = true;

    chrome.storage.local
      .get([StorageKey.SIDEPANEL_ACTIVE_HASH_PATH])
      .then((result) => {
        const saved = result[StorageKey.SIDEPANEL_ACTIVE_HASH_PATH] as
          | SavedRouteState
          | string // legacy compat: previous version stored just the path string
          | undefined;

        if (!saved) return;

        let targetPath: string;
        let targetSearch = "";
        let targetState: Record<string, unknown> | null = null;

        if (typeof saved === "string") {
          if (saved === "/") return;
          targetPath = saved;
        } else {
          if (saved.path === "/") return;
          targetPath = saved.path;
          targetSearch = saved.search || "";
          targetState = saved.state;
        }

        const fullPath = targetPath + targetSearch;
        if (fullPath !== location.pathname + location.search) {
          navigate(fullPath, {
            replace: true,
            state: targetState,
          });
        }
      })
      .catch(() => {});
  }, []);

  // Persist current path + search + lightweight state on every navigation.
  useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.storage?.local) return;

    const shouldPersistState = RESTORABLE_STATE_ROUTES.has(location.pathname);

    const payload: SavedRouteState = {
      path: location.pathname,
      search: location.search,
      state:
        shouldPersistState && location.state
          ? (location.state as Record<string, unknown>)
          : null,
    };

    chrome.storage.local
      .set({ [StorageKey.SIDEPANEL_ACTIVE_HASH_PATH]: payload })
      .catch(() => {});
  }, [location.pathname, location.search]);

  return null;
};

const SidepanelRoute = () => {
  return (
    <>
      <RouteTracker />
      <Routes>
        <Route path="/" element={<SidePanel />} />
        <Route path="/polls" element={<SidePanel />} />
        {RouteList}
      </Routes>
    </>
  );
};

export default SidepanelRoute;

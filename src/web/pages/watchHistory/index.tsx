import { useEffect, useMemo, useRef, useState } from "react";
import { Typography, useToast } from "@pw-tech/omni-ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import LogoutModal from "@/web/components/LogoutModal";
import FilterChips from "./components/FilterChips";
import WatchHistoryList from "./components/WatchHistoryList";
import { FilterChip } from "./types";
import { useWatchHistory } from "./hooks";
import { clearAuthData } from "@/shared/utils/storage.utils";
import { authService } from "@/shared/services/api.service";
import AppHeader from "@/web/components/AppHeader";
import VideoIcon from "@icons/Video_Icon.svg";
import { WATCH_HISTORY_FILTERS } from "@/shared/constants/constants";
import { deleteVideoActivity, bulkDeleteVideoActivity } from "./services";
import ConfirmationModal from "@/web/components/ConfirmationModal";
import {
  PI_LENS_WEB_TO_EXTENSION_TYPES,
  postWebToExtensionBridge,
} from "@/shared/messaging/web-extension-protocol";
import { useAuthStore } from "@/web/stores/authStore";

const initialFilterChips: FilterChip[] = [
  /*  {
    id: "all",
    label: "All",
    isActive: true,
  }, */
  {
    id: "pyq",
    label: "PYQ started",
    isActive: false,
    value: WATCH_HISTORY_FILTERS.isPyqInProgress,
  },
  {
    id: "quiz",
    label: "AI Quiz started",
    isActive: false,
    value: WATCH_HISTORY_FILTERS.isAiQuizInProgress,
  },
];

// Helper to get userId from window.localStorage ("user" key)
const getUserIdFromLocalStorage = (): string | null => {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }

  try {
    const storedUser = window.localStorage.getItem("user");

    if (!storedUser) {
      return null;
    }

    const parsed =
      typeof storedUser === "string" ? JSON.parse(storedUser) : storedUser;

    return parsed?.id || parsed?.userId || parsed?._id || null;
  } catch {
    return null;
  }
};

const WatchHistory = () => {
  const [filterChips, setFilterChips] =
    useState<FilterChip[]>(initialFilterChips);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const getWatchHistoryParams = () => {
    const activeChip = filterChips.find((chip) => chip.isActive);
    console.log("Active chip:", activeChip);

    if (activeChip?.value === WATCH_HISTORY_FILTERS.isPyqInProgress) {
      return { limit: 10, [WATCH_HISTORY_FILTERS.isPyqInProgress]: true };
    }
    if (activeChip?.value === WATCH_HISTORY_FILTERS.isAiQuizInProgress) {
      return { limit: 10, [WATCH_HISTORY_FILTERS.isAiQuizInProgress]: true };
    }
    return { limit: 10 };
  };

  const {
    data: watchHistoryGroups,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useWatchHistory(getWatchHistoryParams());

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (activityId: string) => {
      const userId = getUserIdFromLocalStorage();
      if (!userId) {
        throw new Error("User ID is required");
      }
      return deleteVideoActivity({ activityId, userId });
    },
    onSuccess: () => {
      // Show success toast and refetch watch history data
      toast({
        message: "Video removed from watch history",
        variant: "success",
        autoHideDuration: 3000,
      });
      queryClient.invalidateQueries({ queryKey: ["watchHistory"] });
    },
    onError: (error) => {
      console.error("Error deleting video activity:", error);
      toast({
        message: "Failed to remove video",
        variant: "error",
        autoHideDuration: 3000,
      });
    },
  });

  const handleDeleteClick = (activityId: string) => {
    // Directly delete without confirmation modal
    deleteMutation.mutate(activityId);
  };

  // Bulk delete mutation
  const bulkDeleteMutation = useMutation({
    mutationFn: async () => {
      const userId = getUserIdFromLocalStorage();
      if (!userId) {
        throw new Error("User ID is required");
      }
      return bulkDeleteVideoActivity({ userId });
    },
    onSuccess: () => {
      toast({
        message: "All videos removed from watch history",
        variant: "success",
        autoHideDuration: 3000,
      });
      queryClient.invalidateQueries({ queryKey: ["watchHistory"] });
      setIsClearAllModalOpen(false);
    },
    onError: (error) => {
      console.error("Error clearing watch history:", error);
      toast({
        message: "Failed to clear watch history",
        variant: "error",
        autoHideDuration: 3000,
      });
    },
  });

  const handleClearAllClick = () => {
    setIsClearAllModalOpen(true);
  };

  const handleClearAllConfirm = () => {
    bulkDeleteMutation.mutate();
  };

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasNextPage || !loadMoreRef.current) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];

        if (firstEntry.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      {
        root: null,
        rootMargin: "0px",
        threshold: 1.0,
      },
    );

    observer.observe(loadMoreRef.current);

    return () => {
      observer.disconnect();
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleChipClick = (chipId: string) => {
    setFilterChips((prev) =>
      prev.map((chip) => ({
        ...chip,
        // Single-select behaviour: only the clicked chip remains active
        isActive: chip.id === chipId,
      })),
    );
  };

  const handleChipRemove = (chipId: string) => {
    setFilterChips((prev) => {
      // Deactivate the requested chip
      const updated = prev.map((chip) =>
        chip.id === chipId ? { ...chip, isActive: false } : chip,
      );

      // Ensure at least one filter is active; default back to "all"
      const hasActive = updated.some((chip) => chip.isActive);
      if (!hasActive) {
        return updated.map((chip) => ({
          ...chip,
          isActive: chip.id === "all",
        }));
      }

      return updated;
    });
  };

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const handleLogoutConfirm = async () => {
    try {
      // Call logout API to clear server-side session
      await authService.logout();

      // Clear local authentication data
      await clearAuthData();
      useAuthStore.getState().clearSession();

      // Notify extension content script to clear chrome.storage via postMessage
      // (chrome.runtime.sendMessage is not available in webpage context)
      postWebToExtensionBridge(
        { type: PI_LENS_WEB_TO_EXTENSION_TYPES.LOGOUT_REQUEST },
        window.location.origin,
      );
      console.log("Sent logout request to extension");

      console.log("Logged out successfully");

      // Small delay to allow extension to clear storage before reload
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      console.error("Error during logout:", error);
      // Still clear local data even if API fails
      await clearAuthData();
      useAuthStore.getState().clearSession();
      postWebToExtensionBridge(
        { type: PI_LENS_WEB_TO_EXTENSION_TYPES.LOGOUT_REQUEST },
        window.location.origin,
      );
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } finally {
      window.location.href = "/";
    }
  };

  const activeFilters = filterChips
    .filter((chip) => chip.isActive)
    .map((chip) => chip.id);

  const filteredGroups = useMemo(() => {
    if (!watchHistoryGroups) return [];

    return watchHistoryGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const hasActiveFilters = activeFilters.length > 0;
          const allActive = activeFilters.includes("all");

          if (!hasActiveFilters || allActive) {
            // No specific filter or "All" selected → show everything
            return true;
          }

          const isPyqSelected = activeFilters.includes("pyq");
          const isQuizSelected = activeFilters.includes("quiz");

          if (
            isPyqSelected &&
            (item.isPyqInProgress || item.category === "pyq")
          ) {
            return true;
          }

          if (
            isQuizSelected &&
            (item.isAiQuizInProgress || item.category === "quiz")
          ) {
            return true;
          }

          return false;
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [watchHistoryGroups, activeFilters]);

  const emptyStateMessage = useMemo(() => {
    if (activeFilters.includes("pyq")) {
      return "Starting a PYQ on a video will show it here.";
    }
    if (activeFilters.includes("quiz")) {
      return "Starting a Quiz on a video will show it here.";
    }
    // Default message when no filter is active
    return "Starting a Quiz on a video will show it here.";
  }, [activeFilters]);

  return (
    <div className="min-h-screen bg-grey-6">
      <AppHeader />
      <div className="max-w-[1280px] px-4 sm:px-6 lg:px-20 py-12 mx-auto">
        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <Typography
                variant="heading3"
                weight="bold"
                style={{ color: "#D9D9DA" }}
              >
                Watch History
              </Typography>
              {filteredGroups.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllClick}
                  disabled={bulkDeleteMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-[#D9D9DA] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <img
                    src={require("@icons/trash.svg")}
                    alt="Clear all"
                    width={20}
                    height={20}
                  />
                  {bulkDeleteMutation.isPending
                    ? "Clearing..."
                    : "Clear all watch history"}
                </button>
              )}
            </div>

            <FilterChips
              chips={filterChips}
              onChipClick={handleChipClick}
              onChipRemove={handleChipRemove}
            />
          </div>

          {isLoading ? (
            <div className="bg-grey-10 rounded-xl p-6">
              <Typography
                variant="regular"
                weight="medium"
                style={{ color: "#BFBFBF" }}
              >
                Loading watch history...
              </Typography>
            </div>
          ) : (
            <>
              {filteredGroups.length > 0 ? (
                <WatchHistoryList
                  groups={filteredGroups}
                  onDelete={handleDeleteClick}
                />
              ) : (
                <div className="flex flex-col items-center justify-center w-full h-[calc(100vh-375px)]">
                  <div className="flex flex-col gap-3 items-center justify-center">
                    <div className="w-12 h-12 relative">
                      <img
                        src={VideoIcon}
                        alt="video-icon"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <Typography
                      variant="subHeading"
                      weight="bold"
                      style={{ color: "#D9D9DA" }}
                      className="text-center"
                    >
                      No Videos
                    </Typography>
                    <Typography
                      variant="regular"
                      style={{ color: "#BFBFBF" }}
                      className="text-center"
                    >
                      {emptyStateMessage}
                    </Typography>
                  </div>
                </div>
              )}

              <div ref={loadMoreRef} className="h-10 w-full">
                {isFetchingNextPage && (
                  <div className="bg-grey-10 rounded-xl p-4 mt-4">
                    <Typography
                      variant="small"
                      weight="medium"
                      style={{ color: "#BFBFBF" }}
                    >
                      Loading more...
                    </Typography>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />

      <ConfirmationModal
        isOpen={isClearAllModalOpen}
        onClose={() => setIsClearAllModalOpen(false)}
        onConfirm={handleClearAllConfirm}
        title="Clear Watch History"
        message="Are you sure you want to clear all your watch history? This action cannot be undone."
        confirmText={bulkDeleteMutation.isPending ? "Clearing..." : "Clear All"}
        cancelText="Cancel"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  );
};

export default WatchHistory;

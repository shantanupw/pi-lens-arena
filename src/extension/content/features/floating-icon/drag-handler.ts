/**
 * Drag and drop handler for floating icon
 */

import type { FloatingIconPosition } from "@/extension/content/lib/storage";
import { saveFloatingIconPosition } from "@/extension/content/lib/storage";

const ICON_SIZE = 48;
const MARGIN = 20;

// Track which edge the icon is currently snapped to
export type SnappedEdge = "top" | "bottom" | "left" | "right" | null;
let currentSnappedEdge: SnappedEdge = null;

/**
 * Get the current snapped edge
 */
export const getSnappedEdge = (): SnappedEdge => currentSnappedEdge;

/**
 * Set the current snapped edge (used when restoring position)
 */
export const setSnappedEdge = (edge: SnappedEdge): void => {
  currentSnappedEdge = edge;
};

export interface DragState {
  isDragging: boolean;
  dragStartX: number;
  dragStartY: number;
  initialX: number;
  initialY: number;
  currentX: number;
  currentY: number;
}

export const createDragState = (): DragState => ({
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  initialX: 0,
  initialY: 0,
  currentX: 0,
  currentY: 0,
});

export const snapToNearestEdge = (
  floatingIcon: HTMLElement,
  onPositionUpdate?: (forceUpdate?: boolean) => void,
  onSnapComplete?: () => void
): void => {
  const rect = floatingIcon.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  // Calculate distances to each edge
  const distToTop = centerY;
  const distToBottom = viewportHeight - centerY;
  const distToLeft = centerX;
  const distToRight = viewportWidth - centerX;

  console.log("snapToNearestEdge", {
    centerX,
    centerY,
    viewportWidth,
    viewportHeight,
    distToTop,
    distToBottom,
    distToLeft,
    distToRight,
  });

  // Find the single closest edge
  const minDist = Math.min(distToTop, distToBottom, distToLeft, distToRight);

  let edgeName: SnappedEdge = null;
  let targetPosition: FloatingIconPosition = {};

  if (minDist === distToTop) {
    // Snap to top edge
    edgeName = "top";
    targetPosition = {
      top: MARGIN,
      left: Math.max(
        MARGIN,
        Math.min(centerX - ICON_SIZE / 2, viewportWidth - ICON_SIZE - MARGIN)
      ),
    };
  } else if (minDist === distToBottom) {
    // Snap to bottom edge
    edgeName = "bottom";
    targetPosition = {
      bottom: MARGIN,
      left: Math.max(
        MARGIN,
        Math.min(centerX - ICON_SIZE / 2, viewportWidth - ICON_SIZE - MARGIN)
      ),
    };
  } else if (minDist === distToLeft) {
    // Snap to left edge
    edgeName = "left";
    targetPosition = {
      left: MARGIN,
      top: Math.max(
        MARGIN,
        Math.min(centerY - ICON_SIZE / 2, viewportHeight - ICON_SIZE - MARGIN)
      ),
    };
  } else {
    // Snap to right edge (minDist === distToRight)
    edgeName = "right";
    targetPosition = {
      right: MARGIN,
      top: Math.max(
        MARGIN,
        Math.min(centerY - ICON_SIZE / 2, viewportHeight - ICON_SIZE - MARGIN)
      ),
    };
  }

  // Store the snapped edge for dormant state functionality
  currentSnappedEdge = edgeName;

  console.log("Snapping to edge:", edgeName, targetPosition);

  // Add snapping class for additional animation effects
  floatingIcon.classList.add("snapping");

  // Apply smooth elastic transition for floating effect (back.out easing)
  floatingIcon.style.transition =
    "top 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55), left 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55), transform 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55), opacity 0.4s ease-out, filter 0.4s ease-out";

  // Convert right/bottom to left/top for smooth transition
  let animateToLeft: number;
  let animateToTop: number;

  if (targetPosition.left !== undefined) {
    animateToLeft = targetPosition.left;
  } else if (targetPosition.right !== undefined) {
    // Convert right to left
    animateToLeft = viewportWidth - targetPosition.right - ICON_SIZE;
  } else {
    animateToLeft = rect.left;
  }

  if (targetPosition.top !== undefined) {
    animateToTop = targetPosition.top;
  } else if (targetPosition.bottom !== undefined) {
    // Convert bottom to top
    animateToTop = viewportHeight - targetPosition.bottom - ICON_SIZE;
  } else {
    animateToTop = rect.top;
  }

  // Get wrapper and update its position instead of icon
  const wrapper = document.getElementById("pi-lens-wrapper");
  if (!wrapper) {
    return;
  }

  // Clear conflicting properties and use left/top for animation
  wrapper.style.removeProperty("right");
  wrapper.style.removeProperty("bottom");

  // Use double requestAnimationFrame to ensure smooth transition
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      // Animate wrapper using left/top
      wrapper.style.left = `${animateToLeft}px`;
      wrapper.style.top = `${animateToTop}px`;

      console.log("Animating to:", {
        left: animateToLeft,
        top: animateToTop,
      });

      // Update notification position continuously during snap animation
      // Use forceUpdate to bypass RAF throttling and ensure smooth following
      let snapStartTime: number | null = null;
      const snapDuration = 600; // Match CSS transition duration

      const updateNotificationDuringSnap = (currentTime: number) => {
        if (snapStartTime === null) {
          snapStartTime = currentTime;
        }

        const elapsed = currentTime - snapStartTime;
        const progress = Math.min(elapsed / snapDuration, 1);

        // Update notification position during animation with forceUpdate
        // This ensures it follows the icon smoothly without RAF delay
        if (onPositionUpdate) {
          // Pass true to forceUpdate for immediate synchronous updates during snap
          (onPositionUpdate as (forceUpdate?: boolean) => void)(true);
        }

        // Continue updating until animation completes
        if (progress < 1) {
          requestAnimationFrame(updateNotificationDuringSnap);
        } else {
          // Final update after animation completes
          if (onPositionUpdate) {
            (onPositionUpdate as (forceUpdate?: boolean) => void)(true);
          }
        }
      };

      // Start continuous notification updates immediately
      requestAnimationFrame(updateNotificationDuringSnap);

      // After animation completes, convert to final position format
      setTimeout(() => {
        floatingIcon.classList.remove("snapping");
        wrapper.style.transition = "";

        // Clear all positions
        wrapper.style.removeProperty("top");
        wrapper.style.removeProperty("right");
        wrapper.style.removeProperty("bottom");
        wrapper.style.removeProperty("left");

        // Apply final position in the correct format to wrapper
        if (targetPosition.top !== undefined) {
          wrapper.style.top = `${targetPosition.top}px`;
        }
        if (targetPosition.right !== undefined) {
          wrapper.style.right = `${targetPosition.right}px`;
        }
        if (targetPosition.bottom !== undefined) {
          wrapper.style.bottom = `${targetPosition.bottom}px`;
        }
        if (targetPosition.left !== undefined) {
          wrapper.style.left = `${targetPosition.left}px`;
        }

        console.log("Final position applied:", {
          top: floatingIcon.style.top,
          right: floatingIcon.style.right,
          bottom: floatingIcon.style.bottom,
          left: floatingIcon.style.left,
        });

        // Reset transition
        floatingIcon.style.transition = "";

        // Final notification position update after snap completes
        if (onPositionUpdate) {
          onPositionUpdate();
        }

        // Call onSnapComplete callback to restart dormant timer, etc.
        if (onSnapComplete) {
          onSnapComplete();
        }
      }, snapDuration);
    });
  });

  // Save position
  saveFloatingIconPosition(targetPosition);
};

export const constrainToViewport = (
  x: number,
  y: number,
  viewportWidth: number,
  viewportHeight: number
): { x: number; y: number } => {
  return {
    x: Math.max(MARGIN, Math.min(x, viewportWidth - ICON_SIZE - MARGIN)),
    y: Math.max(MARGIN, Math.min(y, viewportHeight - ICON_SIZE - MARGIN)),
  };
};

export const setupDragHandlers = (
  floatingIcon: HTMLElement,
  dragState: DragState,
  onDragEnd: (wasDragging: boolean) => void,
  onPositionUpdate?: (forceUpdate?: boolean) => void,
  onSnapComplete?: () => void
): void => {
  // Mouse down handler
  const handleMouseDown = (e: MouseEvent) => {
    // When dropdown is open, allow click to toggle it but don't start dragging
    if (floatingIcon.classList.contains("dropdown-open")) {
      dragState.isDragging = false;
      return;
    }

    dragState.isDragging = false;
    dragState.dragStartX = e.clientX;
    dragState.dragStartY = e.clientY;

    const rect = floatingIcon.getBoundingClientRect();
    dragState.initialX = rect.left;
    dragState.initialY = rect.top;

    floatingIcon.classList.add("dragging");
    floatingIcon.style.transition = "none";
  };

  // Mouse move handler
  const handleMouseMove = (e: MouseEvent) => {
    if (!floatingIcon.classList.contains("dragging")) return;

    // Check if we've moved enough to consider it dragging
    const deltaX = Math.abs(e.clientX - dragState.dragStartX);
    const deltaY = Math.abs(e.clientY - dragState.dragStartY);

    if (deltaX > 5 || deltaY > 5) {
      dragState.isDragging = true;
    }

    if (dragState.isDragging) {
      e.preventDefault();
      dragState.currentX =
        dragState.initialX + (e.clientX - dragState.dragStartX);
      dragState.currentY =
        dragState.initialY + (e.clientY - dragState.dragStartY);

      const constrained = constrainToViewport(
        dragState.currentX,
        dragState.currentY,
        window.innerWidth,
        window.innerHeight
      );

      // Update wrapper position (not icon directly)
      const wrapper = document.getElementById("pi-lens-wrapper");
      if (wrapper) {
        wrapper.style.removeProperty("right");
        wrapper.style.removeProperty("bottom");
        wrapper.style.left = `${constrained.x}px`;
        wrapper.style.top = `${constrained.y}px`;
      }

      // Update notification position if it's visible
      if (onPositionUpdate) {
        onPositionUpdate();
      }
    }
  };

  // Mouse up handler
  const handleMouseUp = (e: MouseEvent) => {
    // When dropdown is open, only treat as click (toggle) if the mouseup was on the icon.
    // Otherwise a click outside would close via this handler then the outside-click handler
    // could see a stale state, causing close-then-reopen flicker.
    if (floatingIcon.classList.contains("dropdown-open")) {
      const target = e.target as Node;
      if (floatingIcon === target || floatingIcon.contains(target)) {
        onDragEnd(false); // Trigger click handler (toggle)
      }
      return;
    }

    if (floatingIcon.classList.contains("dragging")) {
      floatingIcon.classList.remove("dragging");

      const wasDragging = dragState.isDragging;
      if (wasDragging) {
        // Snap to nearest edge
        snapToNearestEdge(floatingIcon, onPositionUpdate, onSnapComplete);
      }

      dragState.isDragging = false;
      onDragEnd(wasDragging);
    }
  };

  // Touch handlers for mobile support
  const handleTouchStart = (e: TouchEvent) => {
    // When dropdown is open, allow touch to toggle it but don't start dragging
    if (floatingIcon.classList.contains("dropdown-open")) {
      dragState.isDragging = false;
      return;
    }

    e.preventDefault();
    const touch = e.touches[0];
    dragState.dragStartX = touch.clientX;
    dragState.dragStartY = touch.clientY;

    const rect = floatingIcon.getBoundingClientRect();
    dragState.initialX = rect.left;
    dragState.initialY = rect.top;

    floatingIcon.classList.add("dragging");
    floatingIcon.style.transition = "none";
    dragState.isDragging = false;
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!floatingIcon.classList.contains("dragging")) return;
    e.preventDefault();

    const touch = e.touches[0];
    const deltaX = Math.abs(touch.clientX - dragState.dragStartX);
    const deltaY = Math.abs(touch.clientY - dragState.dragStartY);

    if (deltaX > 5 || deltaY > 5) {
      dragState.isDragging = true;
    }

    if (dragState.isDragging) {
      dragState.currentX =
        dragState.initialX + (touch.clientX - dragState.dragStartX);
      dragState.currentY =
        dragState.initialY + (touch.clientY - dragState.dragStartY);

      const constrained = constrainToViewport(
        dragState.currentX,
        dragState.currentY,
        window.innerWidth,
        window.innerHeight
      );

      // Update wrapper position (not icon directly)
      const wrapper = document.getElementById("pi-lens-wrapper");
      if (wrapper) {
        wrapper.style.removeProperty("right");
        wrapper.style.removeProperty("bottom");
        wrapper.style.left = `${constrained.x}px`;
        wrapper.style.top = `${constrained.y}px`;
      }

      // Update notification position if it's visible
      if (onPositionUpdate) {
        onPositionUpdate();
      }
    }
  };

  const handleTouchEnd = (e: TouchEvent) => {
    // When dropdown is open, only treat as tap (toggle) if the touchend was on the icon.
    const target = e.changedTouches?.[0]
      ? document.elementFromPoint(
          e.changedTouches[0].clientX,
          e.changedTouches[0].clientY
        )
      : null;
    if (floatingIcon.classList.contains("dropdown-open")) {
      if (
        target &&
        (floatingIcon === target || floatingIcon.contains(target))
      ) {
        onDragEnd(false); // Trigger click handler (toggle)
      }
      return;
    }

    if (floatingIcon.classList.contains("dragging")) {
      floatingIcon.classList.remove("dragging");

      const wasDragging = dragState.isDragging;
      if (wasDragging) {
        snapToNearestEdge(floatingIcon, onPositionUpdate, onSnapComplete);
      }

      dragState.isDragging = false;
      onDragEnd(wasDragging);
    }
  };

  // Add event listeners
  floatingIcon.addEventListener("mousedown", handleMouseDown);
  document.addEventListener("mousemove", handleMouseMove);
  document.addEventListener("mouseup", handleMouseUp);

  floatingIcon.addEventListener("touchstart", handleTouchStart, {
    passive: false,
  });
  document.addEventListener("touchmove", handleTouchMove, { passive: false });
  document.addEventListener("touchend", handleTouchEnd);
};

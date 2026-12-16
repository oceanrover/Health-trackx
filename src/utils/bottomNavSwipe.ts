export interface SwipeSnapInput {
  startIndex: number;
  currentFraction: number;
  velocityPxPerMs: number;
  totalDeltaX: number;
  itemCount: number;
}

/**
 * Maps a pointer X coordinate inside a segmented track to a clamped fractional tab index [0 .. itemCount - 1].
 */
export function computeDragFraction(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  itemCount: number
): number {
  if (!Number.isFinite(trackWidth) || trackWidth <= 0 || itemCount <= 1) {
    return 0;
  }
  const stepWidth = trackWidth / itemCount;
  const rawIndex = (clientX - trackLeft) / stepWidth - 0.5;
  return Math.max(0, Math.min(itemCount - 1, rawIndex));
}

/**
 * Resolves the final tab index when a bottom-bar swipe finishes:
 * - If the finger already crossed into another tab segment, lands directly on the nearest tab under the finger
 *   (no accidental floor/ceil overshoot onto an adjacent tab).
 * - If the user performed a quick short flick without crossing the midpoint from startIndex,
 *   advances cleanly by 1 step in the flick direction.
 */
export function resolveSwipeTargetIndex({
  startIndex,
  currentFraction,
  velocityPxPerMs,
  totalDeltaX,
  itemCount,
}: SwipeSnapInput): number {
  const maxIndex = Math.max(0, itemCount - 1);
  const clampedStart = Math.max(0, Math.min(maxIndex, Math.round(startIndex)));
  const clampedFraction = Math.max(0, Math.min(maxIndex, currentFraction));
  const nearest = Math.max(0, Math.min(maxIndex, Math.round(clampedFraction)));

  // User already dragged onto a different tab slot -> lock accurately to the slot under finger
  if (nearest !== clampedStart) {
    return nearest;
  }

  // Short fast flick that hasn't crossed the 0.5 midpoint yet -> advance cleanly by 1 tab
  const flickThreshold = 0.28; // ~280px/s
  if (Math.abs(velocityPxPerMs) >= flickThreshold && Math.abs(totalDeltaX) >= 14) {
    if (velocityPxPerMs > 0) {
      return Math.min(maxIndex, clampedStart + 1);
    }
    return Math.max(0, clampedStart - 1);
  }

  return nearest;
}

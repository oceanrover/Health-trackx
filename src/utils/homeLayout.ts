import type { HomeCardConfig, HomeCardId } from '../types/health';

export const LONG_PRESS_DELAY_MS = 400;
export const LONG_PRESS_MOVE_CANCEL_PX = 12;

export interface WidgetRect {
  id: HomeCardId;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Cancels a pending long-press hold when the user starts scrolling or panning.
 */
export function isLongPressCanceled(
  dx: number,
  dy: number,
  thresholdPx: number = LONG_PRESS_MOVE_CANCEL_PX
): boolean {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return true;
  return Math.hypot(dx, dy) > thresholdPx;
}

/**
 * Moves a home widget card to the slot currently occupied by targetId while
 * preserving hidden cards and returning a new array without mutation.
 */
export function reorderHomeCards(
  cards: HomeCardConfig[],
  fromId: HomeCardId,
  toId: HomeCardId
): HomeCardConfig[] {
  if (fromId === toId) return cards;
  const fromIdx = cards.findIndex((c) => c.id === fromId);
  const toIdx = cards.findIndex((c) => c.id === toId);
  if (fromIdx < 0 || toIdx < 0) return cards;

  const next = [...cards];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

/**
 * Finds the widget card whose bounding box contains the given viewport coordinate.
 */
export function findCardIdAtPoint(
  rects: WidgetRect[],
  x: number,
  y: number
): HomeCardId | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  for (const r of rects) {
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
      return r.id;
    }
  }
  return null;
}

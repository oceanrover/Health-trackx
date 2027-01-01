export interface BackHandlerEntry {
  id: number;
  priority: number;
  handler: () => boolean;
}

export const BACK_PRIORITY = {
  NON_HOME_TAB: 50,
  HOME_REARRANGE: 150,
  ACTIVITY_INLINE_FORM: 200,
  SETTINGS_SUBPAGE: 250,
  DETAIL_SHEET: 300,
  FIREBASE_SHEET: 350,
  UPDATE_SHEET: 400,
} as const;

export const EDGE_BACK_ZONE_PX = 36;
export const EDGE_BACK_COMMIT_PX = 72;
export const EDGE_BACK_COMMIT_VELOCITY = 0.45; // px/ms

/**
 * Determines whether a touch gesture begins inside the left-edge swipe-back bezel.
 */
export function shouldStartEdgeBackSwipe(
  startX: number,
  edgeZonePx: number = EDGE_BACK_ZONE_PX
): boolean {
  if (!Number.isFinite(startX) || !Number.isFinite(edgeZonePx)) return false;
  return startX >= 0 && startX <= edgeZonePx;
}

/**
 * Determines whether an in-progress horizontal edge drag qualifies as a committed back swipe.
 */
export function shouldCommitBackSwipe(
  deltaX: number,
  deltaY: number,
  velocityPxPerMs = 0,
  commitPx: number = EDGE_BACK_COMMIT_PX,
  commitVelocity: number = EDGE_BACK_COMMIT_VELOCITY
): boolean {
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return false;
  if (deltaX <= 0) return false;
  // Require predominantly horizontal motion so vertical scrolling never triggers back.
  if (Math.abs(deltaY) > deltaX * 0.75) return false;
  return deltaX >= commitPx || (deltaX >= 36 && velocityPxPerMs >= commitVelocity);
}

/**
 * Priority-ordered in-app back navigation stack.
 * Higher-priority overlays (sheets, subpages, forms, tabs) intercept back first.
 */
export function createBackStack() {
  let nextId = 1;
  const entries: BackHandlerEntry[] = [];

  return {
    register(priority: number, handler: () => boolean): () => void {
      const id = nextId++;
      entries.push({ id, priority, handler });
      return () => {
        const idx = entries.findIndex((item) => item.id === id);
        if (idx >= 0) entries.splice(idx, 1);
      };
    },
    dispatch(): boolean {
      const ordered = [...entries].sort((a, b) => b.priority - a.priority || b.id - a.id);
      for (const entry of ordered) {
        if (entry.handler()) {
          return true;
        }
      }
      return false;
    },
    size(): number {
      return entries.length;
    },
  };
}

export const appBackStack = createBackStack();

let ignoreNextPopState = false;

/**
 * Marks the next synthetic popstate event as internal so history sync
 * does not double-invoke the back stack.
 */
export function consumeIgnoreNextPopState(): boolean {
  if (ignoreNextPopState) {
    ignoreNextPopState = false;
    return true;
  }
  return false;
}

export function pushBackHistorySentinel(): void {
  if (typeof window === 'undefined' || !window.history) return;
  try {
    window.history.pushState({ aetherBackSentinel: true, ts: Date.now() }, '');
  } catch {
    // Ignore restricted history contexts
  }
}

export function popBackHistorySentinelSilently(): void {
  if (typeof window === 'undefined' || !window.history) return;
  try {
    if (window.history.state && window.history.state.aetherBackSentinel) {
      ignoreNextPopState = true;
      window.history.back();
    }
  } catch {
    ignoreNextPopState = false;
  }
}

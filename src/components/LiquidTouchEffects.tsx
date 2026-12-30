import { useEffect } from 'react';
import { shouldSuppressClickAfterDrag } from '../utils/uiCustomization';

interface LiquidTouchEffectsProps {
  enabled: boolean;
  stretchEnabled?: boolean;
}

const INTERACTIVE_SELECTOR = [
  'button:not(:disabled)',
  '[role="button"]',
  '[role="tab"]',
  'a[href]',
  '.ios-glass-interactive',
  '.oneui-card-interactive',
  '.pebble-spring',
].join(', ');

const GLASS_SURFACE_SELECTOR = [
  '.ios-glass-card',
  '.oneui-card',
  '.ios-glass-interactive',
  '.oneui-card-interactive',
].join(', ');

const SKIP_SELECTOR = [
  'nav[aria-label="Primary navigation"]',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[data-no-liquid-stretch="true"]',
  '[data-widget-dragging="true"]',
].join(', ');

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function updateSpotlight(el: HTMLElement, clientX: number, clientY: number, rect?: DOMRect) {
  const r = rect ?? el.getBoundingClientRect();
  const x = clamp(clientX - r.left, 0, Math.max(1, r.width));
  const y = clamp(clientY - r.top, 0, Math.max(1, r.height));
  el.style.setProperty('--touch-x', `${Math.round(x)}px`);
  el.style.setProperty('--touch-y', `${Math.round(y)}px`);
  el.setAttribute('data-liquid-glow', 'true');
}

function clearSpotlight(el: HTMLElement | null) {
  if (!el) return;
  el.removeAttribute('data-liquid-glow');
}

/**
 * Zero-re-render compositor-only interaction engine for Liquid Glass mode:
 * - Tracks pointer spotlight glow (--touch-x / --touch-y) on glass cards
 * - Adds elastic squash-and-stretch + damped directional drag pull on press
 * - Suppresses synthetic clicks after genuine stretch-drags so modals don't open accidentally
 * - Preserves native vertical scrolling and isolates the bottom nav swipe engine
 */
export function LiquidTouchEffects({ enabled, stretchEnabled = true }: LiquidTouchEffectsProps) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    const supportsFineHover =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let activeEl: HTMLElement | null = null;
    let activeCard: HTMLElement | null = null;
    let hoverCard: HTMLElement | null = null;
    let hoverCardRect: DOMRect | null = null;
    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let dragMovedMax = 0;
    let activeRect: DOMRect | null = null;
    let cardRect: DOMRect | null = null;
    let isLargeEl = false;
    let rafId: number | null = null;
    let hoverRafId: number | null = null;
    let clickSuppressTimer: number | null = null;
    let clickSuppressHandler: ((e: MouseEvent) => void) | null = null;
    let pendingMove: { x: number; y: number } | null = null;
    let pendingHover: { x: number; y: number; card: HTMLElement | null } | null = null;
    const clearTimers = new WeakMap<HTMLElement, number>();

    const clearClickSuppressor = () => {
      if (clickSuppressTimer !== null) {
        window.clearTimeout(clickSuppressTimer);
        clickSuppressTimer = null;
      }
      if (clickSuppressHandler) {
        document.removeEventListener('click', clickSuppressHandler, { capture: true });
        clickSuppressHandler = null;
      }
    };

    const armClickSuppressor = () => {
      clearClickSuppressor();
      const handler = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        clearClickSuppressor();
      };
      clickSuppressHandler = handler;
      document.addEventListener('click', handler, { capture: true, once: true });
      clickSuppressTimer = window.setTimeout(() => {
        clearClickSuppressor();
      }, 180);
    };

    const cancelPendingGlowClear = (el: HTMLElement) => {
      const existing = clearTimers.get(el);
      if (existing !== undefined) {
        window.clearTimeout(existing);
        clearTimers.delete(el);
      }
    };

    const scheduleGlowClear = (el: HTMLElement | null, delayMs = 240) => {
      if (!el) return;
      if (supportsFineHover && el === hoverCard) return;
      cancelPendingGlowClear(el);
      const timer = window.setTimeout(() => {
        if (el !== activeCard && el !== activeEl && el !== hoverCard) {
          clearSpotlight(el);
        }
        clearTimers.delete(el);
      }, delayMs);
      clearTimers.set(el, timer);
    };

    const releaseActive = (suppressIfDragged = false) => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (pendingMove && activePointerId !== null) {
        const dist = Math.hypot(pendingMove.x - startX, pendingMove.y - startY);
        if (dist > dragMovedMax) dragMovedMax = dist;
      }
      pendingMove = null;

      if (suppressIfDragged && shouldSuppressClickAfterDrag(dragMovedMax)) {
        armClickSuppressor();
      }

      if (activeEl) {
        activeEl.removeAttribute('data-liquid-dragging');
        activeEl.removeAttribute('data-liquid-pressed');
        activeEl.style.transform = '';
      }
      if (activeCard && activeCard !== activeEl) {
        activeCard.removeAttribute('data-liquid-pressed');
      }

      const prevEl = activeEl;
      const prevCard = activeCard;
      activeEl = null;
      activeCard = null;
      activePointerId = null;
      activeRect = null;
      cardRect = null;
      dragMovedMax = 0;

      scheduleGlowClear(prevEl, 180);
      if (prevCard && prevCard !== prevEl) {
        scheduleGlowClear(prevCard, 220);
      }
    };

    const flushHover = () => {
      hoverRafId = null;
      const item = pendingHover;
      if (!item) return;
      pendingHover = null;

      if (hoverCard && hoverCard !== item.card) {
        clearSpotlight(hoverCard);
        hoverCardRect = null;
      }

      if (!item.card) {
        hoverCard = null;
        hoverCardRect = null;
        return;
      }

      if (hoverCard !== item.card || !hoverCardRect) {
        hoverCard = item.card;
        hoverCardRect = hoverCard.getBoundingClientRect();
      }
      cancelPendingGlowClear(hoverCard);
      updateSpotlight(hoverCard, item.x, item.y, hoverCardRect);
    };

    const flushMove = () => {
      rafId = null;
      const point = pendingMove;
      if (!point) return;
      pendingMove = null;

      const dx = point.x - startX;
      const dy = point.y - startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const dist = Math.hypot(dx, dy);
      if (dist > dragMovedMax) {
        dragMovedMax = dist;
      }

      if (activeCard && cardRect) {
        updateSpotlight(activeCard, point.x, point.y, cardRect);
      }
      if (activeEl && activeRect && activeEl !== activeCard && activeEl.matches(GLASS_SURFACE_SELECTOR)) {
        updateSpotlight(activeEl, point.x, point.y, activeRect);
      }

      if (activeEl && stretchEnabled) {
        // Gently hand off to native vertical scroll if user drags vertically on large cards
        if (isLargeEl && absY > 26 && absY > absX * 1.4) {
          releaseActive(true);
          return;
        }

        const pullGain = isLargeEl ? 0.04 : 0.09;
        const maxPull = isLargeEl ? 6 : 9;
        const tx = clamp(dx * pullGain, -maxPull, maxPull);
        const ty = clamp(dy * pullGain, -maxPull, maxPull);

        const stretchFactor = clamp(dist / (isLargeEl ? 175 : 95), 0, 1);
        const horizontalBias = absX >= absY;
        const baseScaleX = isLargeEl ? 1.014 : 1.042;
        const baseScaleY = isLargeEl ? 0.982 : 0.942;

        const sx = horizontalBias
          ? clamp(baseScaleX + stretchFactor * (isLargeEl ? 0.014 : 0.036), 0.93, 1.08)
          : clamp(baseScaleX - stretchFactor * (isLargeEl ? 0.018 : 0.038), 0.93, 1.06);
        const sy = horizontalBias
          ? clamp(baseScaleY - stretchFactor * (isLargeEl ? 0.014 : 0.028), 0.9, 1.05)
          : clamp(baseScaleY + stretchFactor * (isLargeEl ? 0.022 : 0.056), 0.92, 1.07);

        activeEl.setAttribute('data-liquid-dragging', 'true');
        activeEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale3d(${sx.toFixed(3)}, ${sy.toFixed(3)}, 1)`;
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button > 0) return;
      const target = event.target as HTMLElement | null;
      if (!target || target.closest(SKIP_SELECTOR)) return;

      const interactive = target.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      const card = target.closest(GLASS_SURFACE_SELECTOR) as HTMLElement | null;

      if (!interactive && !card) return;

      releaseActive(false);

      activePointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      dragMovedMax = 0;
      activeEl = interactive || card;
      activeCard = card;

      if (activeEl) {
        cancelPendingGlowClear(activeEl);
        activeRect = activeEl.getBoundingClientRect();
        isLargeEl = activeRect.width >= 190 || activeRect.height >= 120;
        activeEl.setAttribute('data-liquid-pressed', 'true');

        if (activeEl.matches(GLASS_SURFACE_SELECTOR)) {
          updateSpotlight(activeEl, event.clientX, event.clientY, activeRect);
        }

        if (stretchEnabled) {
          const sx = isLargeEl ? 1.01 : 1.032;
          const sy = isLargeEl ? 0.986 : 0.952;
          activeEl.style.transform = `scale3d(${sx}, ${sy}, 1)`;
        }
      }

      if (activeCard) {
        cancelPendingGlowClear(activeCard);
        cardRect = activeCard === activeEl ? activeRect : activeCard.getBoundingClientRect();
        activeCard.setAttribute('data-liquid-pressed', 'true');
        updateSpotlight(activeCard, event.clientX, event.clientY, cardRect ?? undefined);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (activePointerId !== null && event.pointerId === activePointerId) {
        const dist = Math.hypot(event.clientX - startX, event.clientY - startY);
        if (dist > dragMovedMax) {
          dragMovedMax = dist;
        }
        pendingMove = { x: event.clientX, y: event.clientY };
        if (rafId === null) {
          rafId = window.requestAnimationFrame(flushMove);
        }
        return;
      }

      if (!supportsFineHover) return;
      const target = event.target as HTMLElement | null;
      const nextCard =
        target && !target.closest(SKIP_SELECTOR)
          ? (target.closest(GLASS_SURFACE_SELECTOR) as HTMLElement | null)
          : null;
      pendingHover = { x: event.clientX, y: event.clientY, card: nextCard };
      if (hoverRafId === null) {
        hoverRafId = window.requestAnimationFrame(flushHover);
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      const dist = Math.hypot(event.clientX - startX, event.clientY - startY);
      if (dist > dragMovedMax) dragMovedMax = dist;
      releaseActive(true);
    };

    const handlePointerCancel = (event: PointerEvent) => {
      if (activePointerId === null || event.pointerId !== activePointerId) return;
      releaseActive(false);
    };

    const handleScrollOrResize = () => {
      hoverCardRect = null;
    };

    const handlePointerLeaveWindow = () => {
      releaseActive(false);
      if (hoverRafId !== null) {
        window.cancelAnimationFrame(hoverRafId);
        hoverRafId = null;
      }
      pendingHover = null;
      if (hoverCard) {
        clearSpotlight(hoverCard);
        hoverCard = null;
        hoverCardRect = null;
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true, capture: true });
    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('pointercancel', handlePointerCancel, { passive: true });
    window.addEventListener('scroll', handleScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeaveWindow);
    window.addEventListener('blur', handlePointerLeaveWindow);

    return () => {
      clearClickSuppressor();
      releaseActive(false);
      if (hoverRafId !== null) {
        window.cancelAnimationFrame(hoverRafId);
        hoverRafId = null;
      }
      pendingHover = null;
      if (hoverCard) {
        clearSpotlight(hoverCard);
        hoverCard = null;
        hoverCardRect = null;
      }
      document.removeEventListener('pointerdown', handlePointerDown, { capture: true });
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('scroll', handleScrollOrResize, { capture: true });
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('pointerleave', handlePointerLeaveWindow);
      window.removeEventListener('blur', handlePointerLeaveWindow);
    };
  }, [enabled, stretchEnabled]);

  return null;
}

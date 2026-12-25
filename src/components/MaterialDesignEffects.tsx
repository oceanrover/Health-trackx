import React, { useEffect, useRef } from 'react';

interface MaterialDesignEffectsProps {
  enabled: boolean;
}

const INTERACTIVE_SELECTOR =
  'button:not(:disabled), [role="tab"], [role="button"], a[href], .ios-glass-interactive, .oneui-card-interactive';

export const MaterialDesignEffects: React.FC<MaterialDesignEffectsProps> = ({ enabled }) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const cleanupTimers = new Set<number>();

    const spawnRipple = (clientX: number, clientY: number, targetEl: HTMLElement) => {
      const container = overlayRef.current;
      if (!container) return;

      const rect = targetEl.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) return;

      const computed = window.getComputedStyle(targetEl);
      const radius = computed.borderRadius || '16px';

      const clip = document.createElement('div');
      clip.className = 'md-ripple-clip';
      clip.style.left = `${rect.left}px`;
      clip.style.top = `${rect.top}px`;
      clip.style.width = `${rect.width}px`;
      clip.style.height = `${rect.height}px`;
      clip.style.borderRadius = radius;

      const insideRect =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      const localX = insideRect ? clientX - rect.left : rect.width / 2;
      const localY = insideRect ? clientY - rect.top : rect.height / 2;

      const maxDx = Math.max(localX, rect.width - localX);
      const maxDy = Math.max(localY, rect.height - localY);
      const waveDiameter = Math.max(48, Math.ceil(Math.hypot(maxDx, maxDy) * 2.15));

      const wave = document.createElement('span');
      wave.className = 'md-ripple-wave';
      wave.style.left = `${localX}px`;
      wave.style.top = `${localY}px`;
      wave.style.width = `${waveDiameter}px`;
      wave.style.height = `${waveDiameter}px`;

      clip.appendChild(wave);
      container.appendChild(clip);

      let removed = false;
      let timerId = 0;
      const cleanup = () => {
        if (removed) return;
        removed = true;
        cleanupTimers.delete(timerId);
        window.clearTimeout(timerId);
        clip.remove();
      };

      wave.addEventListener('animationend', cleanup, { once: true });
      timerId = window.setTimeout(cleanup, 540);
      cleanupTimers.add(timerId);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button > 0) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest(INTERACTIVE_SELECTOR);
      if (interactive instanceof HTMLElement) {
        spawnRipple(e.clientX, e.clientY, interactive);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      cleanupTimers.forEach((id) => window.clearTimeout(id));
      cleanupTimers.clear();
      overlayRef.current?.replaceChildren();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={overlayRef}
      data-testid="material-ripple-layer"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    />
  );
};

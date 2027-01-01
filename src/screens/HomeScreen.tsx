import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BentoRingHero } from '../components/BentoRingHero';
import {
  AreaSparkline,
  DualSplitBar,
  HatchedProgressBar,
  PillBarHistory,
} from '../components/BentoSparkVisuals';
import { NewYear2027Banner } from '../components/NewYear2027Banner';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useHealth } from '../hooks/useHealth';
import {
  triggerBackHaptic,
  triggerLongPressHaptic,
  triggerReorderTickHaptic,
} from '../services/sensors/sensorBridge';
import type { HomeCardId } from '../types/health';
import { deriveCaloriesTarget } from '../utils/activityRings';
import { BACK_PRIORITY, appBackStack } from '../utils/backNavigation';
import {
  LONG_PRESS_DELAY_MS,
  findCardIdAtPoint,
  isLongPressCanceled,
} from '../utils/homeLayout';
import {
  computeHealthIntersections,
  formatDistance,
  formatSleepMinutes,
  formatWater,
} from '../utils/healthMath';
import {
  buildHealthConnectStatus,
  formatRelativeSyncTime,
} from '../utils/healthConnect';

function BentoTileHeader({
  icon,
  color,
  title,
  isLight,
}: {
  icon: string;
  color: string;
  title: string;
  isLight: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-2 w-full">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="material-symbols-rounded text-[19px] shrink-0"
          style={{
            color,
            fontVariationSettings: "'FILL' 0, 'wght' 450, 'GRAD' 0, 'opsz' 20",
          }}
          aria-hidden="true"
        >
          {icon}
        </span>
        <h2 className="text-[14.5px] font-semibold oneui-text-primary leading-[1.2] tracking-[-0.015em] line-clamp-2">
          {title}
        </h2>
      </div>
      <span
        className={`bento-chevron material-symbols-rounded text-[17px] shrink-0 mt-0.5 transition-opacity duration-150 ${
          isLight ? 'text-slate-400' : 'text-white/40'
        }`}
        aria-hidden="true"
      >
        chevron_right
      </span>
    </div>
  );
}

export const HomeScreen = React.memo(function HomeScreen() {
  const {
    currentDay,
    weekDays,
    monthDays,
    targets,
    settings,
    effectiveTheme,
    stepsDistanceKm,
    stepsCaloriesKcal,
    activeMinutesToday,
    sensorStatus,
    motionMoving,
    liveWorkout,
    streakDays,
    permissionMatrix,
    sensorCapabilities,
    healthConnectSnapshot,
    enableMotionSensors,
    connectHealthConnect,
    syncHealthConnect,
    logWater,
    setActiveTab,
    setActiveSheet,
    selectDate,
    reorderHomeCardsTo,
    resetHomeLayout,
  } = useHealth();

  const [hcStatusMsg, setHcStatusMsg] = useState<string | null>(null);
  const [newYearDismissed, setNewYearDismissed] = useState(false);
  const [isRearranging, setIsRearranging] = useState(false);
  const [draggingCardId, setDraggingCardId] = useState<HomeCardId | null>(null);

  useEffect(() => {
    if (!settings.newYear2027Effects) {
      setNewYearDismissed(false);
    }
  }, [settings.newYear2027Effects]);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const clickSuppressTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const isRearrangingRef = useRef(false);
  const dragSessionRef = useRef<{
    active: boolean;
    pointerId: number | null;
    cardId: HomeCardId | null;
    startX: number;
    startY: number;
    pointerX: number;
    pointerY: number;
    grabOffsetX: number;
    grabOffsetY: number;
    lastSwapAt: number;
  }>({
    active: false,
    pointerId: null,
    cardId: null,
    startX: 0,
    startY: 0,
    pointerX: 0,
    pointerY: 0,
    grabOffsetX: 0,
    grabOffsetY: 0,
    lastSwapAt: 0,
  });

  useEffect(() => {
    isRearrangingRef.current = isRearranging;
  }, [isRearranging]);

  useEffect(() => {
    if (!isRearranging) return undefined;
    return appBackStack.register(BACK_PRIORITY.HOME_REARRANGE, () => {
      void triggerBackHaptic();
      setIsRearranging(false);
      setDraggingCardId(null);
      return true;
    });
  }, [isRearranging]);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const applyDraggedCardTransform = useCallback((cardId: HomeCardId, pointerX: number, pointerY: number) => {
    const grid = gridRef.current;
    const session = dragSessionRef.current;
    if (!grid || !session.active || session.cardId !== cardId) return;
    const el = grid.querySelector(`[data-widget-id="${cardId}"]`) as HTMLElement | null;
    if (!el) return;
    const gridRect = grid.getBoundingClientRect();
    const baseLeft = gridRect.left + el.offsetLeft;
    const baseTop = gridRect.top + el.offsetTop;
    const tx = pointerX - session.grabOffsetX - baseLeft;
    const ty = pointerY - session.grabOffsetY - baseTop;
    el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(1.04)`;
  }, []);

  const resetDraggedTransforms = useCallback(() => {
    const grid = gridRef.current;
    if (!grid) return;
    grid.querySelectorAll('[data-widget-id]').forEach((node) => {
      (node as HTMLElement).style.transform = '';
    });
  }, []);

  useEffect(() => {
    return () => {
      clearHoldTimer();
      if (clickSuppressTimerRef.current !== null) {
        window.clearTimeout(clickSuppressTimerRef.current);
      }
    };
  }, [clearHoldTimer]);

  const armClickSuppression = useCallback(() => {
    suppressClickRef.current = true;
    if (clickSuppressTimerRef.current !== null) {
      window.clearTimeout(clickSuppressTimerRef.current);
    }
    clickSuppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      clickSuppressTimerRef.current = null;
    }, 320);
  }, []);

  const handleWidgetPointerDown = useCallback(
    (cardId: HomeCardId, e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button > 0) return;
      clearHoldTimer();
      const targetRect = e.currentTarget.getBoundingClientRect();
      const grabOffsetX = e.clientX - targetRect.left;
      const grabOffsetY = e.clientY - targetRect.top;
      const startX = e.clientX;
      const startY = e.clientY;
      const pointerId = e.pointerId;

      dragSessionRef.current = {
        active: false,
        pointerId,
        cardId,
        startX,
        startY,
        pointerX: startX,
        pointerY: startY,
        grabOffsetX,
        grabOffsetY,
        lastSwapAt: 0,
      };

      const startDrag = () => {
        const s = dragSessionRef.current;
        if (s.pointerId !== pointerId || s.cardId !== cardId) return;
        s.active = true;
        setIsRearranging(true);
        setDraggingCardId(cardId);
        void triggerLongPressHaptic();
        applyDraggedCardTransform(cardId, s.pointerX, s.pointerY);
      };

      const delayMs = isRearrangingRef.current ? 120 : LONG_PRESS_DELAY_MS;
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        startDrag();
      }, delayMs);

      const onWindowPointerMove = (moveEvt: PointerEvent) => {
        if (moveEvt.pointerId !== pointerId) return;
        const s = dragSessionRef.current;
        s.pointerX = moveEvt.clientX;
        s.pointerY = moveEvt.clientY;

        if (!s.active) {
          if (isLongPressCanceled(moveEvt.clientX - startX, moveEvt.clientY - startY)) {
            clearHoldTimer();
            cleanup();
          }
          return;
        }

        applyDraggedCardTransform(cardId, moveEvt.clientX, moveEvt.clientY);

        const now = Date.now();
        if (now - s.lastSwapAt < 110) return;
        const grid = gridRef.current;
        if (!grid) return;

        const rects = Array.from(grid.querySelectorAll<HTMLElement>('[data-widget-id]'))
          .map((el) => {
            const id = el.dataset.widgetId as HomeCardId | undefined;
            if (!id || id === cardId) return null;
            const r = el.getBoundingClientRect();
            return { id, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        const overId = findCardIdAtPoint(rects, moveEvt.clientX, moveEvt.clientY);
        if (overId && overId !== cardId) {
          s.lastSwapAt = now;
          reorderHomeCardsTo(cardId, overId);
          void triggerReorderTickHaptic();
          window.requestAnimationFrame(() => {
            applyDraggedCardTransform(cardId, s.pointerX, s.pointerY);
          });
        }
      };

      const onWindowTouchMove = (touchEvt: TouchEvent) => {
        if (dragSessionRef.current.active) {
          touchEvt.preventDefault();
        }
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onWindowPointerMove);
        window.removeEventListener('pointerup', onWindowPointerUp);
        window.removeEventListener('pointercancel', onWindowPointerUp);
        window.removeEventListener('touchmove', onWindowTouchMove);
      };

      const onWindowPointerUp = (upEvt: PointerEvent) => {
        if (upEvt.pointerId !== pointerId) return;
        clearHoldTimer();
        cleanup();
        const wasActive = dragSessionRef.current.active;
        dragSessionRef.current = {
          active: false,
          pointerId: null,
          cardId: null,
          startX: 0,
          startY: 0,
          pointerX: 0,
          pointerY: 0,
          grabOffsetX: 0,
          grabOffsetY: 0,
          lastSwapAt: 0,
        };
        if (wasActive) {
          armClickSuppression();
          resetDraggedTransforms();
          setDraggingCardId(null);
        }
      };

      window.addEventListener('pointermove', onWindowPointerMove);
      window.addEventListener('pointerup', onWindowPointerUp);
      window.addEventListener('pointercancel', onWindowPointerUp);
      window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    },
    [
      applyDraggedCardTransform,
      armClickSuppression,
      clearHoldTimer,
      reorderHomeCardsTo,
      resetDraggedTransforms,
    ]
  );

  const handleGridClickCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (suppressClickRef.current || isRearranging) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [isRearranging]
  );

  const isLight = effectiveTheme === 'light';

  const caloriesTarget = deriveCaloriesTarget(targets.steps);
  const activeTarget = 45;

  const stepsRatio = Math.min(1, currentDay.stepsCount / Math.max(1, targets.steps));
  const stepsPct = Math.round(stepsRatio * 100);
  const stepsStatus =
    stepsPct >= 100
      ? 'Excellent'
      : stepsPct >= 65
      ? 'Good'
      : stepsPct >= 25
      ? 'Active'
      : 'Ready';

  const waterProgress = Math.min(1, currentDay.waterMl / Math.max(1, targets.waterMl));
  const waterPct = Math.round(waterProgress * 100);

  const sleepTargetMins = Math.max(60, Math.round(targets.sleepHrs * 60));
  const sleepRatio = Math.min(1, currentDay.sleepMins / sleepTargetMins);

  const calGoal = Math.max(500, targets.calories || 2200);
  const calRatio = Math.min(1, currentDay.calories / calGoal);

  const orderedWeekDays = useMemo(() => {
    return [...weekDays].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [weekDays]);

  const weeklyStepSeries = useMemo(
    () => orderedWeekDays.map((d) => d.stepsCount),
    [orderedWeekDays]
  );

  const weeklyWorkoutSeries = useMemo(
    () =>
      orderedWeekDays.map((d) =>
        d.workouts.reduce((sum, w) => sum + w.durationMin, 0)
      ),
    [orderedWeekDays]
  );

  const weeklyHrSeries = useMemo(
    () => orderedWeekDays.map((d) => d.heartRateBpm ?? 0),
    [orderedWeekDays]
  );

  const validHrValues = useMemo(
    () => weeklyHrSeries.filter((v) => v > 0),
    [weeklyHrSeries]
  );
  const hrLow = validHrValues.length > 0 ? Math.min(...validHrValues) : null;
  const hrPeak = validHrValues.length > 0 ? Math.max(...validHrValues) : null;

  const activeDaysCount = useMemo(
    () => orderedWeekDays.filter((d) => d.stepsCount > 0 || d.workouts.length > 0).length,
    [orderedWeekDays]
  );

  const selectedDayIndex = useMemo(
    () => orderedWeekDays.findIndex((d) => d.dateKey === currentDay.dateKey),
    [orderedWeekDays, currentDay.dateKey]
  );

  const intersections = useMemo(
    () => computeHealthIntersections(monthDays, targets),
    [monthDays, targets]
  );

  const habitScore = useMemo(() => {
    if (intersections.sampleDays === 0) return null;
    const raw =
      (intersections.allThreeGoalsDays * 1 +
        Math.max(0, intersections.sleepAndStepsGoodDays - intersections.allThreeGoalsDays) * 0.65 +
        Math.max(0, intersections.hydrationAndActivityDays - intersections.allThreeGoalsDays) * 0.5) /
      Math.max(1, intersections.sampleDays);
    return Math.min(100, Math.round(raw * 100));
  }, [intersections]);

  const handleConnectHr = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await connectHealthConnect();
    if (!res.opened && res.error) {
      setHcStatusMsg(res.error);
      const syncRes = await syncHealthConnect();
      if (!syncRes.connected && syncRes.message) {
        setHcStatusMsg(syncRes.message);
      }
    } else {
      setHcStatusMsg('Checking Health Connect...');
    }
  };

  // Calm pastel-on-obsidian palette matching the reference screenshot
  const mintColor = isLight ? '#059669' : '#66DA8E';
  const skyColor = isLight ? '#0284C7' : '#70C2FF';
  const amberColor = isLight ? '#D97706' : '#ECC164';
  const lavenderColor = isLight ? '#6D28D9' : '#A7B4F8';
  const peachColor = isLight ? '#C2410C' : '#EC9A6A';

  const cardSurfaceWash = (color: string) =>
    isLight
      ? undefined
      : `linear-gradient(180deg, rgba(255,255,255,0.015) 0%, transparent 56%, color-mix(in srgb, ${color} 6%, transparent) 100%)`;

  const visibleCards = settings.homeCards.filter((c) => c.visible);

  const getGridSpanClass = (id: HomeCardId) => {
    if (id === 'steps_hero') return 'col-span-2 lg:col-span-2';
    if (id === 'weekly_chart') return 'col-span-2 lg:col-span-4';
    return 'col-span-1 lg:col-span-1';
  };

  const tileBaseClass =
    'ios-glass-card ios-glass-interactive w-full h-full min-h-[172px] flex flex-col justify-between text-left overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]';

  const renderCard = (id: HomeCardId) => {
    switch (id) {
      case 'steps_hero':
        return (
          <div className="grid grid-cols-2 h-full" style={{ gap: 'var(--bento-gap)' }}>
            <button
              type="button"
              onClick={() => setActiveSheet('steps')}
              aria-label="Open daily steps details"
              className={tileBaseClass}
              style={{
                padding: 'var(--card-padding)',
                backgroundImage: cardSurfaceWash(mintColor),
              }}
            >
              <BentoTileHeader
                icon="footprint"
                color={mintColor}
                title="Daily steps"
                isLight={isLight}
              />

              <div className="my-2.5">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-[31px] sm:text-[34px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                    {stepsPct}
                    <span className="text-[16px] font-semibold oneui-text-secondary ml-0.5">
                      %
                    </span>
                  </span>
                  <span
                    className="text-[12.5px] font-semibold leading-none"
                    style={{ color: mintColor }}
                  >
                    {stepsStatus}
                  </span>
                </div>
                <p className="text-[12px] oneui-text-secondary mt-2 tabular-nums truncate">
                  {currentDay.stepsCount.toLocaleString()} / {targets.steps.toLocaleString()}
                </p>
              </div>

              <HatchedProgressBar
                ratio={stepsRatio}
                color={mintColor}
                trackColor={isLight ? 'rgba(5, 150, 105, 0.2)' : 'rgba(102, 218, 142, 0.25)'}
                height={8}
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveSheet('steps')}
              aria-label="Open today's burn and active balance"
              className={tileBaseClass}
              style={{
                padding: 'var(--card-padding)',
                backgroundImage: cardSurfaceWash(skyColor),
              }}
            >
              <BentoTileHeader
                icon="local_fire_department"
                color={skyColor}
                title="Current session"
                isLight={isLight}
              />

              <div className="my-2.5">
                <div className="flex items-baseline gap-1">
                  <span className="text-[31px] sm:text-[34px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                    {stepsCaloriesKcal.toLocaleString()}
                  </span>
                  <span className="text-[13px] font-semibold oneui-text-secondary">
                    kcal
                  </span>
                </div>
                <p className="text-[12px] oneui-text-secondary mt-2 tabular-nums truncate">
                  {activeMinutesToday}m active · {formatDistance(stepsDistanceKm, settings.units.distance)}
                </p>
              </div>

              <DualSplitBar
                leftRatio={stepsCaloriesKcal / Math.max(1, caloriesTarget)}
                rightRatio={activeMinutesToday / Math.max(1, activeTarget)}
                leftColor={amberColor}
                rightColor={lavenderColor}
                height={8}
              />
            </button>
          </div>
        );

      case 'activity': {
        const totalMins = currentDay.workouts.reduce((s, w) => s + w.durationMin, 0);
        return (
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            aria-label="Open activity workouts"
            className={`${tileBaseClass} pb-0`}
            style={{
              backgroundImage: cardSurfaceWash(mintColor),
            }}
          >
            <div className="flex flex-col gap-2" style={{ padding: 'var(--card-padding)', paddingBottom: 6 }}>
              <BentoTileHeader
                icon="directions_run"
                color={mintColor}
                title="Activity"
                isLight={isLight}
              />

              <div className="mt-1">
                {liveWorkout?.active ? (
                  <>
                    <div className="flex items-baseline gap-1">
                      <span
                        className="text-[29px] sm:text-[32px] font-bold tabular-nums leading-none tracking-[-0.03em]"
                        style={{ color: mintColor }}
                      >
                        {Math.floor(liveWorkout.elapsedSeconds / 60)}:
                        {String(liveWorkout.elapsedSeconds % 60).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="text-[12px] oneui-text-secondary mt-2 truncate tabular-nums">
                      Live {liveWorkout.activityType} · {formatDistance(liveWorkout.distanceKm, settings.units.distance)}
                    </p>
                  </>
                ) : totalMins > 0 ? (
                  <>
                    <div className="flex items-baseline gap-1">
                      <span className="text-[31px] sm:text-[34px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                        {totalMins}
                      </span>
                      <span className="text-[13px] font-semibold oneui-text-secondary">
                        min
                      </span>
                    </div>
                    <p className="text-[12px] oneui-text-secondary mt-2 truncate tabular-nums">
                      {currentDay.workouts.length} session{currentDay.workouts.length > 1 ? 's' : ''} today
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[28px] sm:text-[30px] font-bold oneui-text-primary leading-none tracking-[-0.03em]">
                      Ready
                    </p>
                    <p className="text-[12px] oneui-text-secondary mt-2 truncate">
                      GPS walk, run, cycle
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="mt-auto w-full pt-1">
              <AreaSparkline values={weeklyWorkoutSeries} color={mintColor} height={38} />
            </div>
          </button>
        );
      }

      case 'heart_rate':
        return (
          <button
            type="button"
            onClick={() => (currentDay.heartRateBpm !== null ? setActiveSheet('heart_body') : void handleConnectHr({ stopPropagation: () => {} } as React.MouseEvent))}
            aria-label="Open heart rate and wearable details"
            className={`${tileBaseClass} pb-0`}
            style={{
              backgroundImage: cardSurfaceWash(peachColor),
            }}
          >
            <div className="flex flex-col gap-2" style={{ padding: 'var(--card-padding)', paddingBottom: 6 }}>
              <BentoTileHeader
                icon="favorite"
                color={peachColor}
                title="Heart rate"
                isLight={isLight}
              />

              <div className="mt-1">
                {currentDay.heartRateBpm !== null ? (
                  <>
                    <div className="flex items-baseline gap-1">
                      <span className="text-[31px] sm:text-[34px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                        {currentDay.heartRateBpm}
                      </span>
                      <span className="text-[13px] font-semibold oneui-text-secondary">
                        bpm
                      </span>
                    </div>
                    <p className="text-[12px] oneui-text-secondary mt-2 truncate tabular-nums">
                      {hrLow !== null && hrPeak !== null
                        ? `Low ${hrLow}, peak ${hrPeak}`
                        : currentDay.wearableDeviceName || 'Health Connect'}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline gap-1">
                      <span className="text-[28px] sm:text-[30px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                        --
                      </span>
                      <span className="text-[13px] font-semibold oneui-text-secondary">
                        bpm
                      </span>
                    </div>
                    <p className="text-[12px] oneui-text-secondary mt-2 truncate">
                      {hcStatusMsg || 'Tap to connect watch'}
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="mt-auto w-full pt-1">
              <AreaSparkline values={weeklyHrSeries} color={peachColor} height={38} idleCurve />
            </div>
          </button>
        );

      case 'water':
        return (
          <section
            className="ios-glass-card ios-glass-interactive w-full h-full min-h-[172px] flex flex-col justify-between overflow-hidden"
            style={{
              padding: 'var(--card-padding)',
              backgroundImage: cardSurfaceWash(skyColor),
            }}
          >
            <button
              type="button"
              onClick={() => setActiveSheet('water')}
              className="text-left flex flex-col gap-2 w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] rounded-[12px]"
            >
              <BentoTileHeader
                icon="water_drop"
                color={skyColor}
                title="Hydration"
                isLight={isLight}
              />

              <div className="mt-1">
                <div className="flex items-baseline gap-1 flex-wrap">
                  <span className="text-[28px] sm:text-[31px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                    {currentDay.waterMl.toLocaleString()}
                  </span>
                  <span className="text-[13px] font-semibold oneui-text-secondary">
                    {settings.units.water === 'oz' ? 'oz' : 'ml'}
                  </span>
                </div>
                <p className="text-[12px] oneui-text-secondary mt-2 tabular-nums truncate">
                  {waterPct}% · Goal {formatWater(targets.waterMl, settings.units.water)}
                </p>
              </div>
            </button>

            {/* Circular quick-add pills echoing App usage row in reference */}
            <div className="flex items-center gap-2 pt-3">
              <button
                type="button"
                onClick={() => logWater(250)}
                className="pebble-spring h-[38px] px-3 rounded-full text-[11.5px] font-semibold tabular-nums whitespace-nowrap flex items-center justify-center border"
                style={{
                  backgroundColor: isLight
                    ? 'rgba(2, 132, 199, 0.1)'
                    : 'rgba(112, 194, 255, 0.12)',
                  borderColor: isLight
                    ? 'rgba(2, 132, 199, 0.2)'
                    : 'rgba(112, 194, 255, 0.22)',
                  color: skyColor,
                }}
              >
                +250
              </button>
              <button
                type="button"
                onClick={() => logWater(500)}
                className="pebble-spring h-[38px] px-3 rounded-full text-[11.5px] font-semibold tabular-nums whitespace-nowrap flex items-center justify-center border"
                style={{
                  backgroundColor: isLight
                    ? 'rgba(2, 132, 199, 0.16)'
                    : 'rgba(112, 194, 255, 0.2)',
                  borderColor: isLight
                    ? 'rgba(2, 132, 199, 0.28)'
                    : 'rgba(112, 194, 255, 0.3)',
                  color: skyColor,
                }}
              >
                +500
              </button>
            </div>
          </section>
        );

      case 'weekly_chart':
        return (
          <section
            onClick={() => setActiveSheet('steps')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveSheet('steps');
              }
            }}
            aria-label="Open weekly step history"
            className={tileBaseClass}
            style={{
              padding: 'var(--card-padding)',
              backgroundImage: cardSurfaceWash(skyColor),
            }}
          >
            <BentoTileHeader
              icon="history"
              color={skyColor}
              title="History"
              isLight={isLight}
            />

            <div className="my-2">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[31px] sm:text-[34px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                  {activeDaysCount}
                </span>
                <span
                  className="text-[13px] font-semibold leading-none"
                  style={{ color: skyColor }}
                >
                  Days
                </span>
              </div>
              <p className="text-[12px] oneui-text-secondary mt-2 truncate tabular-nums">
                {streakDays > 0 ? `${streakDays}d streak · ` : ''}Last 7 days
              </p>
            </div>

            <div className="mt-auto pt-1">
              <PillBarHistory
                values={weeklyStepSeries}
                primaryColor={mintColor}
                secondaryColor={skyColor}
                height={34}
                selectedIndex={selectedDayIndex >= 0 ? selectedDayIndex : undefined}
                labels={orderedWeekDays.map((d) => `${d.dayShort}: ${d.stepsCount} steps`)}
                onSelectIndex={(idx) => {
                  const target = orderedWeekDays[idx];
                  if (target) selectDate(target.dateKey);
                }}
              />
            </div>
          </section>
        );

      case 'sleep':
        return (
          <button
            type="button"
            onClick={() => setActiveSheet('sleep')}
            aria-label="Open sleep log and details"
            className={tileBaseClass}
            style={{
              padding: 'var(--card-padding)',
              backgroundImage: cardSurfaceWash(lavenderColor),
            }}
          >
            <BentoTileHeader
              icon="bedtime"
              color={lavenderColor}
              title="Sleep"
              isLight={isLight}
            />

            <div className="my-2.5">
              {currentDay.sleepMins > 0 ? (
                <>
                  <p className="text-[28px] sm:text-[31px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                    {formatSleepMinutes(currentDay.sleepMins)}
                  </p>
                  <p className="text-[12px] oneui-text-secondary mt-2 truncate">
                    {currentDay.sleepSource === 'health_connect'
                      ? 'Health Connect sync'
                      : currentDay.sleepSource === 'screen_usage'
                      ? 'Screen-off estimate'
                      : `Goal ${targets.sleepHrs.toFixed(1)}h`}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[26px] sm:text-[28px] font-bold oneui-text-primary leading-none tracking-[-0.03em]">
                    No data
                  </p>
                  <p className="text-[12px] oneui-text-secondary mt-2 truncate">
                    Tap to log rest
                  </p>
                </>
              )}
            </div>

            <HatchedProgressBar
              ratio={sleepRatio}
              color={lavenderColor}
              trackColor={isLight ? 'rgba(109, 40, 217, 0.18)' : 'rgba(167, 180, 248, 0.24)'}
              height={8}
            />
          </button>
        );

      case 'nutrition':
        return (
          <button
            type="button"
            onClick={() => setActiveSheet('nutrition')}
            aria-label="Open nutrition and meal logger"
            className={tileBaseClass}
            style={{
              padding: 'var(--card-padding)',
              backgroundImage: cardSurfaceWash(amberColor),
            }}
          >
            <BentoTileHeader
              icon="restaurant"
              color={amberColor}
              title="Nutrition"
              isLight={isLight}
            />

            <div className="my-2.5">
              <div className="flex items-baseline gap-1">
                <span className="text-[28px] sm:text-[31px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                  {currentDay.calories.toLocaleString()}
                </span>
                <span className="text-[13px] font-semibold oneui-text-secondary">
                  kcal
                </span>
              </div>
              <p className="text-[12px] oneui-text-secondary mt-2 tabular-nums truncate">
                {currentDay.proteinG}g / {targets.proteinG}g protein
              </p>
            </div>

            <HatchedProgressBar
              ratio={calRatio}
              color={amberColor}
              trackColor={isLight ? 'rgba(217, 119, 6, 0.18)' : 'rgba(236, 193, 100, 0.24)'}
              height={8}
            />
          </button>
        );

      case 'intersection':
        return (
          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            aria-label="Open habit summary and insights"
            className={tileBaseClass}
            style={{
              padding: 'var(--card-padding)',
              backgroundImage: cardSurfaceWash(mintColor),
            }}
          >
            <BentoTileHeader
              icon="calendar_today"
              color={mintColor}
              title="Summary"
              isLight={isLight}
            />

            <div className="my-2">
              {habitScore !== null ? (
                <>
                  <p className="text-[29px] sm:text-[32px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                    {habitScore}
                    <span className="text-[17px] font-semibold oneui-text-secondary">
                      /100
                    </span>
                  </p>
                  <p
                    className="text-[12.5px] font-semibold mt-2 leading-none"
                    style={{ color: habitScore >= 70 ? mintColor : amberColor }}
                  >
                    {habitScore >= 80 ? 'Excellent' : habitScore >= 55 ? 'Good' : 'Building'}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[28px] sm:text-[30px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                    0<span className="text-[17px] font-semibold oneui-text-secondary">/100</span>
                  </p>
                  <p className="text-[12px] font-medium oneui-text-secondary mt-2 leading-none">
                    Starting out
                  </p>
                </>
              )}
            </div>

            <p className="text-[12px] oneui-text-secondary leading-snug tabular-nums truncate">
              {intersections.sampleDays > 0
                ? `${intersections.allThreeGoalsDays}d all 3 goals (${intersections.sampleDays}d)`
                : 'Log daily habits to score'}
            </p>
          </button>
        );

      case 'google_health': {
        const hcStatus = buildHealthConnectStatus({
          isNative: sensorCapabilities.isNative,
          permissionState: permissionMatrix.healthConnect,
          syncing: healthConnectSnapshot.syncing,
          lastError: healthConnectSnapshot.lastError,
          lastSyncAt:
            healthConnectSnapshot.lastSuccessfulSyncAt || currentDay.lastWearableSyncAt,
          wearableDeviceName:
            healthConnectSnapshot.lastSourceName || currentDay.wearableDeviceName,
        });
        const hcTileAccent =
          hcStatus.tone === 'mint'
            ? mintColor
            : hcStatus.tone === 'sky'
            ? skyColor
            : hcStatus.tone === 'amber'
            ? amberColor
            : hcStatus.tone === 'peach'
            ? peachColor
            : isLight
            ? '#64748B'
            : '#94A3B8';

        return (
          <button
            type="button"
            onClick={() => setActiveSheet('google_health')}
            aria-label="Open Google Health Connect settings"
            className={tileBaseClass}
            style={{
              padding: 'var(--card-padding)',
              backgroundImage: cardSurfaceWash(peachColor),
            }}
          >
            <BentoTileHeader
              icon="health_and_safety"
              color={peachColor}
              title="Health Connect"
              isLight={isLight}
            />

            <div className="my-2">
              <p className="text-[25px] sm:text-[28px] font-bold oneui-text-primary leading-none tracking-[-0.03em] truncate">
                {healthConnectSnapshot.syncing
                  ? 'Syncing'
                  : hcStatus.kind === 'unavailable_web'
                  ? 'Web'
                  : hcStatus.kind === 'unavailable_device'
                  ? 'Off'
                  : hcStatus.badgeLabel}
              </p>
              <p
                className="text-[12px] font-semibold mt-2 leading-none truncate"
                style={{ color: hcTileAccent }}
              >
                {hcStatus.kind === 'synced'
                  ? currentDay.wearableDeviceName || 'Connected'
                  : hcStatus.kind === 'unavailable_web'
                  ? 'Android APK only'
                  : hcStatus.kind === 'needs_permission'
                  ? 'Grant permissions'
                  : hcStatus.kind === 'error'
                  ? 'Tap to retry'
                  : 'Ready to sync'}
              </p>
            </div>

            <p className="text-[12px] oneui-text-secondary leading-snug truncate">
              {healthConnectSnapshot.lastSuccessfulSyncAt || currentDay.lastWearableSyncAt
                ? `Synced ${formatRelativeSyncTime(
                    healthConnectSnapshot.lastSuccessfulSyncAt ||
                      currentDay.lastWearableSyncAt
                  )}`
                : 'Steps, sleep, heart rate'}
            </p>
          </button>
        );
      }
    }
  };

  return (
    <div className="flex flex-col" style={{ gap: 'var(--bento-gap)' }}>
      {/* Seasonal New Year 2027 Celebration Banner */}
      <AnimatePresence>
        {settings.newYear2027Effects && !newYearDismissed && (
          <NewYear2027Banner
            key="new-year-2027-banner"
            isLight={isLight}
            reduceMotion={settings.reduceMotion}
            onDismiss={() => setNewYearDismissed(true)}
          />
        )}
      </AnimatePresence>

      {/* Animated Concentric Ring Stats Hero */}
      <BentoRingHero
        stepsCount={currentDay.stepsCount}
        stepsTarget={targets.steps}
        caloriesKcal={stepsCaloriesKcal}
        caloriesTarget={caloriesTarget}
        activeMinutes={activeMinutesToday}
        activeTarget={activeTarget}
        streakDays={streakDays}
        motionMoving={motionMoving}
        reduceMotion={settings.reduceMotion}
        isLight={isLight}
        onOpenDetails={() => setActiveSheet('steps')}
      />

      {(sensorStatus === 'needs_permission' || sensorStatus === 'denied') && (
        <div
          className="ios-glass-card flex items-center justify-between gap-3 px-4 py-2.5"
          style={{ borderRadius: '20px' }}
        >
          <p className="text-[12px] oneui-text-secondary leading-snug">
            {sensorStatus === 'denied'
              ? 'Activity permission denied.'
              : 'Allow motion access to count steps automatically.'}
          </p>
          <button
            type="button"
            onClick={() => void enableMotionSensors()}
            className="pebble-spring min-h-[36px] px-4 rounded-full text-[12px] font-semibold shrink-0 whitespace-nowrap border"
            style={{
              backgroundColor: isLight
                ? 'rgba(5, 150, 105, 0.12)'
                : 'rgba(102, 218, 142, 0.14)',
              borderColor: isLight
                ? 'rgba(5, 150, 105, 0.25)'
                : 'rgba(102, 218, 142, 0.28)',
              color: mintColor,
            }}
          >
            Allow
          </button>
        </div>
      )}

      {/* Floating Rearrange Toolbar (appears only after tap-and-hold on a widget) */}
      <AnimatePresence>
        {isRearranging && (
          <motion.div
            initial={settings.reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={settings.reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: settings.reduceMotion ? 0.01 : 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="ios-glass-card rounded-[20px] px-3.5 py-2 flex items-center justify-between gap-2 border"
            style={{
              borderColor: 'color-mix(in srgb, var(--accent-primary) 42%, transparent)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="material-symbols-rounded text-[18px] shrink-0"
                style={{ color: 'var(--accent-primary)' }}
                aria-hidden="true"
              >
                drag_indicator
              </span>
              <span className="text-[12.5px] font-semibold oneui-text-primary truncate">
                Drag widgets to reorder
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetHomeLayout();
                  void triggerReorderTickHaptic();
                }}
                className="m3e-stadium-btn min-h-[32px] px-3 text-[12px] oneui-text-secondary hover:oneui-text-primary cursor-pointer"
                style={{ backgroundColor: 'var(--m3e-chip-bg)' }}
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  void triggerBackHaptic();
                  setIsRearranging(false);
                  setDraggingCardId(null);
                }}
                className="m3e-stadium-btn liquid-cta min-h-[32px] px-3.5 text-[12px] font-semibold text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean 2x2 Bento Tile Grid on Mobile, Balanced 4-Column Grid on Desktop */}
      <div
        ref={gridRef}
        onClickCapture={handleGridClickCapture}
        data-rearranging={isRearranging ? 'true' : undefined}
        className={`relative grid grid-cols-2 lg:grid-cols-4 items-stretch ${
          isRearranging ? '[&_.bento-chevron]:opacity-0' : ''
        }`}
        style={{ gap: 'var(--bento-gap)' }}
      >
        {visibleCards.map((card, idx) => {
          const isDragging = draggingCardId === card.id;
          return (
            <motion.div
              key={card.id}
              layout={!settings.reduceMotion && !isDragging}
              transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.72 }}
              data-widget-id={card.id}
              data-widget-dragging={isDragging ? 'true' : undefined}
              data-no-liquid-stretch={isRearranging ? 'true' : undefined}
              onPointerDown={(e) => handleWidgetPointerDown(card.id, e)}
              onContextMenu={(e) => {
                if (isRearranging || draggingCardId !== null) {
                  e.preventDefault();
                }
              }}
              className={`${getGridSpanClass(card.id)} h-full relative select-none ${
                isDragging ? 'z-40' : 'z-0'
              }`}
              style={{
                touchAction: isDragging ? 'none' : 'pan-y',
                cursor: isDragging ? 'grabbing' : isRearranging ? 'grab' : undefined,
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none',
              }}
            >
              <RevealOnScroll
                delayMs={settings.reduceMotion ? 0 : Math.min(idx * 16, 64)}
                className={`h-full transition-[box-shadow,border-radius,opacity] duration-150 ${
                  isDragging
                    ? 'rounded-[26px] ring-2 ring-[var(--accent-primary)] shadow-[0_22px_48px_-14px_rgba(0,0,0,0.62)]'
                    : isRearranging
                    ? 'rounded-[26px] ring-1 ring-white/20 opacity-95'
                    : ''
                }`}
              >
                {renderCard(card.id)}
              </RevealOnScroll>
              {isRearranging && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3.5 right-3.5 z-20 w-6 h-6 rounded-full flex items-center justify-center shadow-sm"
                  style={{
                    backgroundColor: isDragging
                      ? 'var(--accent-primary)'
                      : isLight
                      ? 'rgba(15, 23, 42, 0.72)'
                      : 'rgba(255, 255, 255, 0.16)',
                    color: '#FFFFFF',
                  }}
                >
                  <span className="material-symbols-rounded text-[14px]">drag_indicator</span>
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Quiet Customize Footer Action */}
      <RevealOnScroll delayMs={settings.reduceMotion ? 0 : 80}>
        <button
          type="button"
          onClick={() => setActiveSheet('customize_home')}
          className="pebble-spring w-full min-h-[46px] ios-glass-card ios-glass-interactive flex items-center justify-center gap-2 text-[13px] font-medium oneui-text-secondary hover:oneui-text-primary"
        >
          <span className="material-symbols-rounded text-[18px]">tune</span>
          <span>Customize Home Widgets &amp; Theme</span>
        </button>
      </RevealOnScroll>
    </div>
  );
});

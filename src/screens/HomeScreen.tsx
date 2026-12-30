import React, { useMemo, useState } from 'react';
import { BentoRingHero } from '../components/BentoRingHero';
import {
  AreaSparkline,
  DualSplitBar,
  HatchedProgressBar,
  PillBarHistory,
} from '../components/BentoSparkVisuals';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { useHealth } from '../hooks/useHealth';
import type { HomeCardId } from '../types/health';
import { deriveCaloriesTarget } from '../utils/activityRings';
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
        className={`material-symbols-rounded text-[17px] shrink-0 mt-0.5 ${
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
  } = useHealth();

  const [hcStatusMsg, setHcStatusMsg] = useState<string | null>(null);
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

      {/* Clean 2x2 Bento Tile Grid on Mobile, Balanced 4-Column Grid on Desktop */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 items-stretch"
        style={{ gap: 'var(--bento-gap)' }}
      >
        {visibleCards.map((card, idx) => (
          <RevealOnScroll
            key={card.id}
            delayMs={settings.reduceMotion ? 0 : Math.min(idx * 16, 64)}
            className={`${getGridSpanClass(card.id)} h-full`}
          >
            {renderCard(card.id)}
          </RevealOnScroll>
        ))}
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

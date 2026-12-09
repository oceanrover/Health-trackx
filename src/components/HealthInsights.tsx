import React from 'react';
import { formatSleepMinutes, useHealth } from '../context/HealthContext';

interface HealthInsightsProps {
  onOpenFuelModal: () => void;
}

export function HealthInsights({ onOpenFuelModal }: HealthInsightsProps) {
  const {
    currentDay,
    targets,
    hydrationPct,
    sleepConsistencyPct,
    caloriesPct,
    proteinPct,
    hydrationStreakDays,
    logWater,
  } = useHealth();

  const remainingWaterMl = Math.max(0, targets.waterMl - currentDay.waterMl);

  return (
    <div className="flex flex-col gap-3.5 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-5 md:items-stretch">
      {/* Hydration Progress Card */}
      <section aria-label="Hydration insights" className="flex">
        <article className="w-full rounded-[26px] oneui-card p-5 md:p-6 flex flex-col justify-between">
          <div>
            <header className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#32B5F9]/15 flex items-center justify-center text-[#32B5F9] shrink-0">
                  <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                    water_drop
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-[17px] leading-[22px] font-semibold text-[#FAFAFC]">
                    Hydration
                  </h2>
                  <p className="font-body text-[12px] leading-[16px] text-[#9898A2] tabular-nums">
                    {currentDay.waterMl.toLocaleString()} / {targets.waterMl.toLocaleString()} ml
                  </p>
                </div>
              </div>
              <span className="font-mono text-[14px] leading-[20px] font-semibold text-[#32B5F9] tabular-nums">
                {hydrationPct}%
              </span>
            </header>

            <div
              className="w-full h-2.5 rounded-full bg-[#242429] overflow-hidden mb-3.5"
              role="progressbar"
              aria-valuenow={hydrationPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Hydration progress"
            >
              <div
                style={{ width: `${hydrationPct}%` }}
                className="h-full rounded-full bg-[#32B5F9] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="font-body text-[12px] leading-[16px] text-[#9898A2]">
              {remainingWaterMl > 0
                ? `${remainingWaterMl.toLocaleString()} ml left for your ${hydrationStreakDays}-day streak.`
                : `Goal met — ${hydrationStreakDays}-day streak extended!`}
            </p>
            <button
              type="button"
              onClick={() => logWater(250)}
              className="pebble-spring shrink-0 rounded-full bg-[#242429] hover:bg-[#2E2E35] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#32B5F9] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#32B5F9]"
            >
              +250 ml
            </button>
          </div>
        </article>
      </section>

      {/* Sleep Consistency Progress Card */}
      <section aria-label="Sleep consistency insights" className="flex">
        <article className="w-full rounded-[26px] oneui-card p-5 md:p-6 flex flex-col justify-between">
          <div>
            <header className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#8B7CFF]/15 flex items-center justify-center text-[#8B7CFF] shrink-0">
                  <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                    bedtime
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-[17px] leading-[22px] font-semibold text-[#FAFAFC]">
                    Sleep consistency
                  </h2>
                  <p className="font-body text-[12px] leading-[16px] text-[#9898A2] tabular-nums">
                    {formatSleepMinutes(currentDay.sleepMins)} avg · 11:05 PM bedtime
                  </p>
                </div>
              </div>
              <span className="font-mono text-[14px] leading-[20px] font-semibold text-[#8B7CFF] tabular-nums">
                {sleepConsistencyPct}%
              </span>
            </header>

            <div
              className="w-full h-2.5 rounded-full bg-[#242429] overflow-hidden mb-3.5"
              role="progressbar"
              aria-valuenow={sleepConsistencyPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Sleep consistency"
            >
              <div
                style={{ width: `${sleepConsistencyPct}%` }}
                className="h-full rounded-full bg-[#8B7CFF] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            </div>
          </div>

          <p className="font-body text-[12px] leading-[16px] text-[#9898A2]">
            Bedtime stayed within a 22-minute window across the last 6 nights.
          </p>
        </article>
      </section>

      {/* Calorie & Protein Targets Card */}
      <section aria-label="Calorie and protein targets" className="flex md:col-span-2 lg:col-span-1">
        <article className="w-full rounded-[26px] oneui-card p-5 md:p-6 flex flex-col justify-between">
          <div>
            <header className="flex items-center justify-between mb-4 gap-2">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#FF7A45]/15 flex items-center justify-center text-[#FF7A45] shrink-0">
                  <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                    restaurant
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-[17px] leading-[22px] font-semibold text-[#FAFAFC]">
                    Nutrition targets
                  </h2>
                  <p className="font-body text-[12px] leading-[16px] text-[#9898A2]">
                    Daily energy &amp; recovery fuel
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenFuelModal}
                className="pebble-spring rounded-full bg-[#242429] hover:bg-[#2E2E35] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#FF7A45] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF7A45]"
              >
                + Log fuel
              </button>
            </header>

            <div className="flex flex-col gap-3.5">
              {/* Calories Bar */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-label text-[12px] leading-[16px] text-[#FAFAFC]">
                    Calories
                  </span>
                  <span className="font-mono text-[12px] leading-[16px] font-semibold text-[#FF7A45] tabular-nums">
                    {currentDay.calories.toLocaleString()} / {targets.calories.toLocaleString()} kcal
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full bg-[#242429] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={caloriesPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Calorie target"
                >
                  <div
                    style={{ width: `${caloriesPct}%` }}
                    className="h-full rounded-full bg-[#FF7A45] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </div>
              </div>

              {/* Protein Bar */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-label text-[12px] leading-[16px] text-[#FAFAFC]">
                    Protein
                  </span>
                  <span className="font-mono text-[12px] leading-[16px] font-semibold text-[#25C77A] tabular-nums">
                    {currentDay.proteinG} / {targets.proteinG} g
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full bg-[#242429] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={proteinPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Protein target"
                >
                  <div
                    style={{ width: `${proteinPct}%` }}
                    className="h-full rounded-full bg-[#25C77A] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

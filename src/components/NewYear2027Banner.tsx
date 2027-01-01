import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { triggerLongPressHaptic } from '../services/sensors/sensorBridge';
import {
  dispatchNewYearBurst,
  formatCountdownUnit,
  getNewYear2027Countdown,
} from '../utils/newYear2027';

interface NewYear2027BannerProps {
  isLight: boolean;
  reduceMotion: boolean;
  onDismiss: () => void;
}

export const NewYear2027Banner: React.FC<NewYear2027BannerProps> = ({
  isLight,
  reduceMotion,
  onDismiss,
}) => {
  const [countdown, setCountdown] = useState(() => getNewYear2027Countdown());
  const wasNewYearRef = useRef(countdown.isNewYear);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = getNewYear2027Countdown();
      setCountdown(next);
      // Automatically celebrate right when the clock crosses into 2027
      if (!wasNewYearRef.current && next.isNewYear) {
        wasNewYearRef.current = true;
        void triggerLongPressHaptic();
        if (!reduceMotion) {
          dispatchNewYearBurst({ salvoCount: 5 });
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const handleCelebrate = () => {
    void triggerLongPressHaptic();
    if (!reduceMotion) {
      dispatchNewYearBurst({ salvoCount: 4 });
    }
  };

  const goldPrimary = isLight ? '#B45309' : '#F5D08A';
  const goldSoft = isLight ? 'rgba(217, 119, 6, 0.14)' : 'rgba(245, 208, 138, 0.13)';
  const goldBorder = isLight ? 'rgba(217, 119, 6, 0.28)' : 'rgba(245, 208, 138, 0.24)';
  const bgWash = isLight
    ? 'radial-gradient(circle at 12% 18%, rgba(251, 191, 36, 0.16), transparent 52%), radial-gradient(circle at 92% 85%, rgba(56, 189, 248, 0.1), transparent 48%)'
    : 'radial-gradient(circle at 12% 18%, rgba(245, 208, 138, 0.14), transparent 56%), radial-gradient(circle at 92% 85%, rgba(112, 194, 255, 0.08), transparent 48%)';

  const countdownText =
    countdown.days > 0
      ? `${countdown.days}d ${formatCountdownUnit(countdown.hours)}:${formatCountdownUnit(
          countdown.minutes
        )}:${formatCountdownUnit(countdown.seconds)}`
      : `${formatCountdownUnit(countdown.hours)}:${formatCountdownUnit(
          countdown.minutes
        )}:${formatCountdownUnit(countdown.seconds)}`;

  return (
    <motion.section
      data-testid="new-year-2027-banner"
      aria-label="New Year 2027 celebration"
      initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: reduceMotion ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="ios-glass-card relative overflow-hidden px-4 py-3.5 flex flex-col gap-3 border"
      style={{
        borderRadius: 'var(--card-radius)',
        backgroundImage: bgWash,
        borderColor: goldBorder,
      }}
    >
      {/* Top Row: emblem, full title/subtitle, dismiss button */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <motion.div
            animate={
              reduceMotion
                ? undefined
                : {
                    scale: [1, 1.045, 1],
                  }
            }
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="w-11 h-11 rounded-[15px] shrink-0 flex flex-col items-center justify-center border"
            style={{
              backgroundColor: goldSoft,
              borderColor: goldBorder,
              color: goldPrimary,
            }}
            aria-hidden="true"
          >
            <span className="text-[12px] font-bold leading-none tracking-[-0.02em] tabular-nums">
              2027
            </span>
            <span
              className="material-symbols-rounded text-[13px] leading-none mt-0.5"
              style={{ fontVariationSettings: "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20" }}
            >
              auto_awesome
            </span>
          </motion.div>

          <div className="min-w-0">
            <h2 className="text-[15.5px] font-semibold oneui-text-primary leading-tight tracking-[-0.015em]">
              {countdown.title}
            </h2>
            <p className="text-[12.5px] oneui-text-secondary leading-snug mt-0.5">
              {countdown.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss New Year 2027 banner"
          className={`w-8 h-8 -mr-1 -mt-0.5 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            isLight
              ? 'text-slate-500 hover:bg-slate-900/5'
              : 'text-white/50 hover:bg-white/10'
          }`}
        >
          <span className="material-symbols-rounded text-[17px]">close</span>
        </button>
      </div>

      {/* Bottom Row: countdown or wish tag + Celebrate fireworks button */}
      <div className="flex items-center justify-between gap-2.5">
        {!countdown.isNewYear ? (
          <span
            className="text-[12px] font-semibold tabular-nums leading-none px-2.5 py-1.5 rounded-full border"
            style={{
              color: goldPrimary,
              backgroundColor: goldSoft,
              borderColor: goldBorder,
            }}
          >
            {countdownText} left
          </span>
        ) : (
          <span
            className="text-[12px] font-medium leading-none px-2.5 py-1.5 rounded-full border"
            style={{
              color: goldPrimary,
              backgroundColor: goldSoft,
              borderColor: goldBorder,
            }}
          >
            Here&apos;s to a healthy year
          </span>
        )}

        <button
          type="button"
          onClick={handleCelebrate}
          data-testid="new-year-celebrate-btn"
          aria-label="Launch New Year 2027 fireworks"
          className="pebble-spring min-h-[34px] px-3.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 border cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: isLight ? '#D97706' : 'rgba(245, 208, 138, 0.18)',
            borderColor: isLight ? '#B45309' : 'rgba(245, 208, 138, 0.36)',
            color: isLight ? '#FFFFFF' : '#FFF7E6',
          }}
        >
          <span
            className="material-symbols-rounded text-[15px]"
            style={{ color: isLight ? '#FFFFFF' : '#F5D08A' }}
            aria-hidden="true"
          >
            celebration
          </span>
          <span>Celebrate</span>
        </button>
      </div>
    </motion.section>
  );
};

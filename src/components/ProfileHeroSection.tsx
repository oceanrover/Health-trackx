import React from 'react';
import { motion } from 'motion/react';
import type { DailyLog, UserProfile } from '../types/health';
import { calculateBmi, formatWeight } from '../utils/healthMath';
import { sanitizeImageSrc } from '../utils/inputSecurity';
import {
  BADGE_CATALOG,
  type ProfileScoreSummary,
} from '../utils/profileScore';
import { BrandIcon } from './BrandIcon';
import { M3ExpressiveBadge, M3WavyProgress } from './M3Expressive';

export type ProfileSubPage =
  | 'settings_hub'
  | 'profile_settings'
  | 'customization'
  | 'preferences'
  | 'updates';

export interface ProfileHeroSectionProps {
  profile: UserProfile;
  unlockedBadges: string[];
  streakDays: number;
  bestStepsDay: DailyLog | null;
  scoreSummary: ProfileScoreSummary;
  authConnected: boolean;
  cloudSyncing: boolean;
  designThemeLabel: string;
  accentColor: string;
  weightUnit: 'kg' | 'lb';
  currentVersion: string;
  currentBuild: string | number;
  checkingUpdate: boolean;
  updateCooldownActive: boolean;
  availableUpdateTag: string | null;
  lastCheckedLabel: string;
  isLight: boolean;
  reduceMotion: boolean;
  onOpenPage: (page: ProfileSubPage) => void;
  onOpenAchievements: () => void;
  onTriggerPhotoUpload: () => void;
  onCheckUpdate: () => void;
  onOpenAvailableUpdate: () => void;
}

export const ProfileHeroSection = React.memo(function ProfileHeroSection({
  profile,
  unlockedBadges,
  streakDays,
  bestStepsDay,
  scoreSummary,
  authConnected,
  cloudSyncing,
  designThemeLabel,
  accentColor,
  weightUnit,
  currentVersion,
  currentBuild,
  checkingUpdate,
  updateCooldownActive,
  availableUpdateTag,
  lastCheckedLabel,
  isLight,
  reduceMotion,
  onOpenPage,
  onOpenAchievements,
  onTriggerPhotoUpload,
  onCheckUpdate,
  onOpenAvailableUpdate,
}: ProfileHeroSectionProps) {
  const avatarSrc = sanitizeImageSrc(profile.photoDataUrl);
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);

  const mint = isLight ? '#059669' : '#66DA8E';
  const sky = isLight ? '#0284C7' : '#70C2FF';
  const amber = isLight ? '#B45309' : '#F5C451';
  const violet = isLight ? '#6D28D9' : '#A78BFA';

  // Avatar level ring geometry
  const avatarRingRadius = 56;
  const avatarRingCirc = 2 * Math.PI * avatarRingRadius;
  const avatarLevelFill = Math.max(0.08, scoreSummary.levelProgress);

  // Score ring geometry
  const scoreRingRadius = 35;
  const scoreRingCirc = 2 * Math.PI * scoreRingRadius;
  const scoreRingFill = Math.max(0.06, scoreSummary.levelProgress);

  const updateBadgeColor = availableUpdateTag ? sky : mint;
  const updateBadgeIcon = checkingUpdate
    ? 'sync'
    : availableUpdateTag
    ? 'system_update'
    : 'verified';

  return (
    <div className="flex flex-col gap-4">
      {/* Clean Barless Top Row: ONLY ONE Settings icon button (no duplicate!) */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2 min-w-0 md:invisible">
          <BrandIcon size={28} rounded="squircle" className="shrink-0" />
          <span className="text-[13px] font-semibold oneui-text-secondary tracking-[-0.01em] whitespace-nowrap">
            Aether Health
          </span>
        </div>

        <motion.button
          type="button"
          onClick={() => onOpenPage('settings_hub')}
          aria-label="Open Settings"
          whileTap={reduceMotion ? undefined : { scale: 0.88 }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          style={{
            backgroundColor: 'var(--m3e-surface)',
            border: '1px solid var(--m3e-border)',
          }}
        >
          <span
            className="material-symbols-rounded text-[21px] oneui-text-primary leading-none"
            style={{ fontVariationSettings: "'FILL' 0, 'wght' 450, 'GRAD' 0, 'opsz' 20" }}
            aria-hidden="true"
          >
            settings
          </span>
        </motion.button>
      </div>

      {/* Centered Clean Profile Photo + Logo Emblem Hero (no duplicate quick-action icon row) */}
      <motion.section
        aria-label="Profile overview"
        initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 320, damping: 28, mass: 0.8 }
        }
        className="flex flex-col items-center text-center pt-1 pb-2 gap-3"
      >
        <div className="relative w-[124px] h-[124px] flex items-center justify-center">
          <svg
            viewBox="0 0 124 124"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="62"
              cy="62"
              r={avatarRingRadius}
              fill="none"
              stroke={isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255, 255, 255, 0.1)'}
              strokeWidth="2.5"
            />
            <motion.circle
              cx="62"
              cy="62"
              r={avatarRingRadius}
              fill="none"
              stroke={mint}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={avatarRingCirc}
              transform="rotate(-90 62 62)"
              initial={reduceMotion ? false : { strokeDashoffset: avatarRingCirc }}
              animate={{ strokeDashoffset: avatarRingCirc * (1 - avatarLevelFill) }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 170, damping: 24 }
              }
            />
          </svg>

          <motion.button
            type="button"
            onClick={onTriggerPhotoUpload}
            aria-label="Change profile photo"
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="relative w-[98px] h-[98px] rounded-full overflow-hidden flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              backgroundColor: isLight ? 'rgba(15, 23, 42, 0.07)' : 'rgba(22, 27, 27, 0.95)',
              border: isLight
                ? '1.5px solid rgba(15, 23, 42, 0.08)'
                : '1.5px solid rgba(255, 255, 255, 0.1)',
            }}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span
                className="text-[32px] font-bold tracking-[-0.03em] leading-none"
                style={{ color: isLight ? '#0F172A' : '#F1F5F3' }}
              >
                {profile.initials}
              </span>
            )}
          </motion.button>

          {/* Bottom-left Aether Health Logo Badge */}
          <span
            aria-hidden="true"
            className="absolute bottom-[6px] left-[6px] w-[30px] h-[30px] rounded-full overflow-hidden flex items-center justify-center shadow-sm"
            style={{
              border: `2.5px solid ${isLight ? '#EFF2F7' : '#000000'}`,
            }}
          >
            <BrandIcon size={26} rounded="circle" />
          </span>

          {/* Bottom-right Photo Edit Badge */}
          <motion.button
            type="button"
            onClick={onTriggerPhotoUpload}
            aria-label="Edit profile photo"
            whileTap={reduceMotion ? undefined : { scale: 0.88 }}
            transition={{ type: 'spring', stiffness: 460, damping: 24 }}
            className="absolute bottom-[6px] right-[6px] w-[30px] h-[30px] rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              backgroundColor: isLight ? '#FFFFFF' : '#1B2221',
              border: `2.5px solid ${isLight ? '#EFF2F7' : '#000000'}`,
            }}
          >
            <span
              className="material-symbols-rounded text-[15px] oneui-text-primary leading-none"
              style={{ fontVariationSettings: "'FILL' 0, 'wght' 500" }}
              aria-hidden="true"
            >
              photo_camera
            </span>
          </motion.button>
        </div>

        <div className="flex flex-col items-center gap-1 min-w-0 max-w-full px-2">
          <h1 className="ios-display-title text-[25px] sm:text-[27px] font-bold oneui-text-primary leading-tight tracking-[-0.028em] truncate max-w-full">
            {profile.name}
          </h1>
          <div className="flex items-center justify-center gap-3 text-[12px] font-medium oneui-text-secondary">
            <span style={{ color: mint }} className="font-semibold tabular-nums whitespace-nowrap">
              Lv. {scoreSummary.level} · {scoreSummary.tier}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: authConnected ? mint : isLight ? '#94A3B8' : '#64748B',
                }}
              />
              {authConnected ? (cloudSyncing ? 'Syncing' : 'Cloud synced') : 'Local profile'}
            </span>
          </div>
        </div>
      </motion.section>

      {/* Top Integrated Medals & Score Section (opens separate Achievements page) */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 280, damping: 26, mass: 0.85 }
        }
        aria-label="Medals and wellness score"
        className="ios-glass-card rounded-[28px] w-full overflow-hidden"
        style={{ padding: '18px' }}
      >
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="material-symbols-rounded text-[19px] shrink-0"
              style={{ color: amber, fontVariationSettings: "'FILL' 0, 'wght' 450" }}
              aria-hidden="true"
            >
              workspace_premium
            </span>
            <h2 className="text-[14.5px] font-semibold oneui-text-primary leading-none tracking-[-0.015em] whitespace-nowrap">
              Medals &amp; score
            </h2>
            <span
              className="text-[11.5px] font-semibold px-2 py-0.5 rounded-full leading-none whitespace-nowrap"
              style={{
                backgroundColor: `color-mix(in srgb, ${amber} 13%, transparent)`,
                color: amber,
              }}
            >
              {scoreSummary.tier}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="pebble-spring inline-flex items-center gap-0.5 text-[12px] font-medium oneui-text-secondary hover:oneui-text-primary whitespace-nowrap shrink-0 cursor-pointer min-h-[28px] px-1 rounded-lg"
          >
            <span>View all</span>
            <span
              className={`material-symbols-rounded text-[16px] ${
                isLight ? 'text-slate-400' : 'text-white/45'
              }`}
              aria-hidden="true"
            >
              chevron_right
            </span>
          </button>
        </div>

        <div className="flex items-center gap-4 sm:gap-6 pb-4 border-b oneui-divider">
          <div className="relative w-[88px] h-[88px] shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 88 88" className="w-full h-full" aria-hidden="true">
              <motion.circle
                cx="44"
                cy="44"
                r="41"
                fill="none"
                stroke={isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)'}
                strokeWidth="1.2"
                strokeDasharray="2 6"
                strokeLinecap="round"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                animate={reduceMotion ? undefined : { rotate: 360 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 42, ease: 'linear', repeat: Infinity }
                }
              />
              <circle
                cx="44"
                cy="44"
                r={scoreRingRadius}
                fill="none"
                stroke={amber}
                strokeOpacity={0.14}
                strokeWidth="6.5"
              />
              <motion.circle
                cx="44"
                cy="44"
                r={scoreRingRadius}
                fill="none"
                stroke={amber}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={scoreRingCirc}
                transform="rotate(-90 44 44)"
                initial={reduceMotion ? false : { strokeDashoffset: scoreRingCirc }}
                animate={{ strokeDashoffset: scoreRingCirc * (1 - scoreRingFill) }}
                transition={
                  reduceMotion
                    ? { duration: 0.01 }
                    : { type: 'spring', stiffness: 180, damping: 22 }
                }
              />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[19px] font-bold oneui-text-primary tabular-nums leading-none tracking-[-0.03em]">
                {scoreSummary.score.toLocaleString()}
              </span>
              <span className="text-[9.5px] font-semibold mt-0.5 leading-none" style={{ color: amber }}>
                score
              </span>
            </div>
          </div>

          <div className="flex-1 min-w-0 grid grid-cols-3 gap-2">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[11px] font-medium oneui-text-secondary truncate">Level</span>
              <span className="text-[18px] sm:text-[21px] font-bold oneui-text-primary tabular-nums leading-tight">
                {scoreSummary.level}
              </span>
              <span className="text-[10.5px] oneui-text-secondary tabular-nums truncate">
                {scoreSummary.pointsToNextLevel} to next
              </span>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[11px] font-medium oneui-text-secondary truncate">Streak</span>
              <span className="text-[18px] sm:text-[21px] font-bold oneui-text-primary tabular-nums leading-tight">
                {streakDays}d
              </span>
              <span className="text-[10.5px] oneui-text-secondary truncate">
                {bestStepsDay ? `${bestStepsDay.stepsCount.toLocaleString()} best` : 'active'}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[11px] font-medium oneui-text-secondary truncate">Medals</span>
              <span className="text-[18px] sm:text-[21px] font-bold oneui-text-primary tabular-nums leading-tight">
                {scoreSummary.unlockedCount}/{scoreSummary.totalBadges}
              </span>
              <span className="text-[10.5px] oneui-text-secondary truncate">
                {scoreSummary.unlockedCount === scoreSummary.totalBadges ? 'All earned' : 'unlocked'}
              </span>
            </div>
          </div>
        </div>

        {/* 6-Medal Showcase Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-3.5">
          {BADGE_CATALOG.map((badge) => {
            const earned = unlockedBadges.includes(badge.id);
            return (
              <motion.button
                key={badge.id}
                type="button"
                onClick={onOpenAchievements}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="flex flex-col items-center gap-1.5 rounded-[18px] px-1.5 py-2.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor: earned
                    ? `color-mix(in srgb, ${badge.color} ${isLight ? '10%' : '11%'}, transparent)`
                    : isLight
                    ? 'rgba(15, 23, 42, 0.03)'
                    : 'rgba(255, 255, 255, 0.028)',
                  border: earned
                    ? `1px solid color-mix(in srgb, ${badge.color} 28%, transparent)`
                    : isLight
                    ? '1px solid rgba(15, 23, 42, 0.05)'
                    : '1px solid rgba(255, 255, 255, 0.045)',
                }}
              >
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: earned
                      ? `color-mix(in srgb, ${badge.color} 20%, transparent)`
                      : isLight
                      ? 'rgba(15, 23, 42, 0.06)'
                      : 'rgba(255, 255, 255, 0.055)',
                  }}
                >
                  <span
                    className="material-symbols-rounded text-[17px] leading-none"
                    style={{
                      color: earned ? badge.color : isLight ? '#94A3B8' : 'rgba(255,255,255,0.32)',
                      fontVariationSettings: earned ? "'FILL' 1, 'wght' 500" : "'FILL' 0, 'wght' 400",
                    }}
                    aria-hidden="true"
                  >
                    {badge.icon}
                  </span>
                </span>
                <span
                  className={`text-[10.5px] font-semibold leading-tight text-center truncate max-w-full ${
                    earned ? 'oneui-text-primary' : 'oneui-text-secondary opacity-70'
                  }`}
                >
                  {badge.shortTitle}
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      {/* Compact Body Summary Card (no Activity 2x2 section in Profile) */}
      <motion.section
        aria-label="Body summary"
        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 'some' }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 320, damping: 30, mass: 0.76, delay: 0.06 }
        }
        className="m3e-item m3e-item-only p-4 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="material-symbols-rounded text-[18px] shrink-0"
              style={{ color: mint, fontVariationSettings: "'FILL' 0, 'wght' 450" }}
              aria-hidden="true"
            >
              monitor_weight
            </span>
            <span className="text-[13.5px] font-semibold oneui-text-primary">
              Body profile
            </span>
            <span className="text-[11.5px] font-medium" style={{ color: mint }}>
              {bmi.category}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenPage('profile_settings')}
            className="text-[12px] font-medium oneui-text-secondary hover:oneui-text-primary inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>Edit</span>
            <span className="material-symbols-rounded text-[15px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>

        <div className="grid grid-cols-3 divide-x oneui-divider">
          <div className="pr-3">
            <span className="text-[10.5px] oneui-text-secondary block">Weight</span>
            <span className="text-[16px] font-bold oneui-text-primary tabular-nums">
              {formatWeight(profile.weightKg, weightUnit)}
            </span>
          </div>
          <div className="px-3">
            <span className="text-[10.5px] oneui-text-secondary block">Height</span>
            <span className="text-[16px] font-bold oneui-text-primary tabular-nums">
              {profile.heightCm} cm
            </span>
          </div>
          <div className="pl-3">
            <span className="text-[10.5px] oneui-text-secondary block">BMI</span>
            <span className="text-[16px] font-bold tabular-nums" style={{ color: mint }}>
              {bmi.value}
            </span>
          </div>
        </div>
      </motion.section>

      {/* Segmented Profile Navigation List (each taps into a separate full-screen page) */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 'some' }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 320, damping: 30, mass: 0.76, delay: 0.1 }
        }
        className="flex flex-col gap-1.5"
      >
        <span className="ios-micro-label oneui-text-secondary px-1.5">Account &amp; app</span>
        <nav aria-label="Profile sections" className="m3e-group">
          <button
            type="button"
            onClick={() => onOpenPage('profile_settings')}
            className="m3e-item m3e-auto-item w-full px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-[38px] h-[38px] rounded-[13px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isLight
                    ? 'rgba(2, 132, 199, 0.12)'
                    : 'rgba(112, 194, 255, 0.15)',
                }}
              >
                <span className="material-symbols-rounded text-[20px]" style={{ color: sky }}>
                  person
                </span>
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-semibold oneui-text-primary leading-tight">
                  Profile Settings
                </p>
                <p className="text-[12px] oneui-text-secondary truncate mt-0.5">
                  Personal details, Google account &amp; goals
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[11.5px] font-medium oneui-text-secondary whitespace-nowrap">
                {authConnected ? 'Synced' : 'Local'}
              </span>
              <span
                className={`material-symbols-rounded text-[19px] ${
                  isLight ? 'text-slate-400' : 'text-white/35'
                }`}
                aria-hidden="true"
              >
                chevron_right
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenPage('customization')}
            className="m3e-item m3e-auto-item w-full px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-[38px] h-[38px] rounded-[13px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isLight
                    ? 'rgba(109, 40, 217, 0.12)'
                    : 'rgba(167, 139, 250, 0.15)',
                }}
              >
                <span className="material-symbols-rounded text-[20px]" style={{ color: violet }}>
                  palette
                </span>
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-semibold oneui-text-primary leading-tight">
                  Customization
                </p>
                <p className="text-[12px] oneui-text-secondary truncate mt-0.5">
                  Theme, colors, text size &amp; haptics
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="text-[11.5px] font-medium oneui-text-secondary whitespace-nowrap">
                  {designThemeLabel}
                </span>
              </span>
              <span
                className={`material-symbols-rounded text-[19px] ${
                  isLight ? 'text-slate-400' : 'text-white/35'
                }`}
                aria-hidden="true"
              >
                chevron_right
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenPage('preferences')}
            className="m3e-item m3e-auto-item w-full px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-[38px] h-[38px] rounded-[13px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isLight
                    ? 'rgba(15, 23, 42, 0.07)'
                    : 'rgba(255, 255, 255, 0.08)',
                }}
              >
                <span className="material-symbols-rounded text-[20px] oneui-text-primary">
                  tune
                </span>
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-semibold oneui-text-primary leading-tight">
                  Preferences &amp; System
                </p>
                <p className="text-[12px] oneui-text-secondary truncate mt-0.5">
                  Units, reminders, sensors &amp; backup
                </p>
              </div>
            </div>
            <span
              className={`material-symbols-rounded text-[19px] shrink-0 ${
                isLight ? 'text-slate-400' : 'text-white/35'
              }`}
              aria-hidden="true"
            >
              chevron_right
            </span>
          </button>
        </nav>
      </motion.div>

      {/* LAST SECTION: Software Update */}
      <motion.section
        aria-label="Software update"
        initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 'some' }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', stiffness: 310, damping: 30, mass: 0.78, delay: 0.14 }
        }
        className="flex flex-col gap-1.5 pt-1"
      >
        <span className="ios-micro-label oneui-text-secondary px-1.5">Software update</span>
        <div
          className="rounded-[28px] p-5 flex flex-col gap-4 border"
          style={{
            backgroundColor: isLight ? '#FFFFFF' : 'rgba(18, 24, 23, 0.96)',
            borderColor: availableUpdateTag
              ? `color-mix(in srgb, ${sky} 34%, transparent)`
              : 'var(--m3e-border)',
            backgroundImage: isLight
              ? undefined
              : `linear-gradient(150deg, color-mix(in srgb, ${updateBadgeColor} 6%, transparent) 0%, transparent 60%)`,
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <M3ExpressiveBadge
                icon={updateBadgeIcon}
                color={updateBadgeColor}
                size={54}
                filled={!checkingUpdate}
                spin={checkingUpdate}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[16px] font-bold oneui-text-primary leading-tight">
                    Aether Health
                  </span>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold leading-none whitespace-nowrap"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${updateBadgeColor} 15%, transparent)`,
                      color: updateBadgeColor,
                    }}
                  >
                    {checkingUpdate
                      ? 'Checking'
                      : availableUpdateTag
                      ? `Update ${availableUpdateTag}`
                      : 'Up to date'}
                  </span>
                </div>
                <p className="text-[12px] oneui-text-secondary font-mono tabular-nums mt-1 truncate">
                  v{currentVersion} ({currentBuild}) · {lastCheckedLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenPage('updates')}
              aria-label="Open Software Update page"
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              style={{ backgroundColor: 'var(--m3e-chip-bg)' }}
            >
              <span
                className="material-symbols-rounded text-[19px] oneui-text-primary"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </button>
          </div>

          {checkingUpdate && (
            <M3WavyProgress indeterminate color={updateBadgeColor} height={14} />
          )}

          <div className="flex items-center gap-2.5">
            {availableUpdateTag ? (
              <button
                type="button"
                onClick={onOpenAvailableUpdate}
                className="m3e-stadium-btn flex-1 px-4 text-[13.5px] flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: sky,
                  color: isLight ? '#FFFFFF' : '#051524',
                }}
              >
                <span className="material-symbols-rounded text-[18px]">download</span>
                <span>Install {availableUpdateTag}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={checkingUpdate || updateCooldownActive}
                onClick={onCheckUpdate}
                className="m3e-stadium-btn flex-1 px-4 text-[13.5px] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                style={{
                  backgroundColor: mint,
                  color: isLight ? '#FFFFFF' : '#06150E',
                }}
              >
                <span
                  className={`material-symbols-rounded text-[18px] ${
                    checkingUpdate ? 'animate-spin' : ''
                  }`}
                >
                  refresh
                </span>
                <span>
                  {checkingUpdate
                    ? 'Checking...'
                    : updateCooldownActive
                    ? 'Checked'
                    : 'Check for updates'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenPage('updates')}
              className="m3e-stadium-btn px-4 text-[13px] oneui-text-primary whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--m3e-chip-bg)',
                border: '1px solid var(--m3e-border)',
              }}
            >
              What&apos;s new
            </button>
          </div>
        </div>
      </motion.section>
    </div>
  );
});

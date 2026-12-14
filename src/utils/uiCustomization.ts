import type {
  AccentTheme,
  CardStyleMode,
  ColorPlateId,
  FontScaleMode,
  MotionEffectsConfig,
  MotionPresetMode,
  SurfaceEffectMode,
} from '../types/health';

export interface ColorCombinationPlate {
  id: ColorPlateId;
  name: string;
  subtitle: string;
  primary: string;
  secondary: string;
  softDark: string;
  softLight: string;
  accentAlias: AccentTheme;
}

export const COLOR_COMBINATION_PLATES: ColorCombinationPlate[] = [
  {
    id: 'ocean_sky',
    name: 'Ocean Sky',
    subtitle: 'Blue + Cyan',
    primary: '#0A84FF',
    secondary: '#32D7EE',
    softDark: '#70D7FF',
    softLight: '#0066CC',
    accentAlias: 'blue',
  },
  {
    id: 'emerald_mint',
    name: 'Emerald Mint',
    subtitle: 'Emerald + Mint',
    primary: '#10B981',
    secondary: '#34D399',
    softDark: '#6EE7B7',
    softLight: '#047857',
    accentAlias: 'green',
  },
  {
    id: 'violet_rose',
    name: 'Violet Rose',
    subtitle: 'Violet + Rose',
    primary: '#7C5CFF',
    secondary: '#EC4899',
    softDark: '#D8B4FE',
    softLight: '#6D28D9',
    accentAlias: 'purple',
  },
  {
    id: 'sunset_coral',
    name: 'Sunset Coral',
    subtitle: 'Coral + Amber',
    primary: '#F56630',
    secondary: '#FBBF24',
    softDark: '#FDBA74',
    softLight: '#C2410C',
    accentAlias: 'coral',
  },
  {
    id: 'lagoon_teal',
    name: 'Lagoon Teal',
    subtitle: 'Teal + Aqua',
    primary: '#0D9488',
    secondary: '#2DD4BF',
    softDark: '#5EEAD4',
    softLight: '#0F766E',
    accentAlias: 'teal',
  },
  {
    id: 'cobalt_gold',
    name: 'Cobalt Gold',
    subtitle: 'Cobalt + Gold',
    primary: '#2563EB',
    secondary: '#F59E0B',
    softDark: '#93C5FD',
    softLight: '#1D4ED8',
    accentAlias: 'amber',
  },
  {
    id: 'berry_plum',
    name: 'Berry Plum',
    subtitle: 'Berry + Orchid',
    primary: '#E11D48',
    secondary: '#A855F7',
    softDark: '#F9A8D4',
    softLight: '#BE123C',
    accentAlias: 'purple',
  },
  {
    id: 'crimson_ember',
    name: 'Crimson Ember',
    subtitle: 'Crimson + Copper',
    primary: '#EF4444',
    secondary: '#F97316',
    softDark: '#FCA5A5',
    softLight: '#B91C1C',
    accentAlias: 'coral',
  },
];

export interface SurfaceEffectOption {
  id: SurfaceEffectMode;
  label: string;
  description: string;
}

export const SURFACE_EFFECT_OPTIONS: SurfaceEffectOption[] = [
  {
    id: 'liquid_glass',
    label: 'Liquid Glass',
    description: 'Specular rim catchlights with balanced iOS refraction',
  },
  {
    id: 'pure_water',
    label: 'Pure Water Liquid',
    description: 'Fluid meniscus dome sheen, aquatic tint & droplet ripples',
  },
  {
    id: 'heavy_frost',
    label: 'Heavy Frost',
    description: 'Deep satin blur with rich frosted contrast',
  },
  {
    id: 'crystal_clear',
    label: 'Crystal Clear',
    description: 'High-transparency prism glass with sharp edges',
  },
  {
    id: 'aqua_mirror',
    label: 'Aqua Mirror',
    description: 'High-gloss dual specular reflection & mirror finish',
  },
  {
    id: 'satin_matte',
    label: 'Satin Matte',
    description: 'Smooth plate-tinted matte panels with calm borders',
  },
];

export interface MotionPresetOption {
  id: MotionPresetMode;
  label: string;
  effects: MotionEffectsConfig;
}

export const MOTION_PRESET_OPTIONS: MotionPresetOption[] = [
  {
    id: 'playful',
    label: 'All On',
    effects: { bounce: true, stretch: true, jiggle: true, ripple: true },
  },
  {
    id: 'bouncy',
    label: 'Bouncy',
    effects: { bounce: true, stretch: false, jiggle: false, ripple: true },
  },
  {
    id: 'stretch',
    label: 'Stretch',
    effects: { bounce: false, stretch: true, jiggle: false, ripple: true },
  },
  {
    id: 'jiggle',
    label: 'Jiggle',
    effects: { bounce: false, stretch: false, jiggle: true, ripple: false },
  },
  {
    id: 'crisp',
    label: 'Crisp',
    effects: { bounce: false, stretch: false, jiggle: false, ripple: false },
  },
];

export const DEFAULT_COLOR_PLATE: ColorPlateId = 'ocean_sky';
export const DEFAULT_SURFACE_EFFECT: SurfaceEffectMode = 'liquid_glass';
export const DEFAULT_MOTION_EFFECTS: MotionEffectsConfig = {
  bounce: true,
  stretch: true,
  jiggle: true,
  ripple: true,
};

const ACCENT_TO_DEFAULT_PLATE: Record<AccentTheme, ColorPlateId> = {
  blue: 'ocean_sky',
  green: 'emerald_mint',
  purple: 'violet_rose',
  coral: 'sunset_coral',
  teal: 'lagoon_teal',
  amber: 'cobalt_gold',
};

export function resolveColorPlate(
  plateId?: unknown,
  fallbackAccent?: unknown
): ColorCombinationPlate {
  if (typeof plateId === 'string') {
    const found = COLOR_COMBINATION_PLATES.find((p) => p.id === plateId);
    if (found) return found;
  }
  if (typeof fallbackAccent === 'string' && fallbackAccent in ACCENT_TO_DEFAULT_PLATE) {
    const mappedId = ACCENT_TO_DEFAULT_PLATE[fallbackAccent as AccentTheme];
    const mapped = COLOR_COMBINATION_PLATES.find((p) => p.id === mappedId);
    if (mapped) return mapped;
  }
  return COLOR_COMBINATION_PLATES[0];
}

export function resolvePlateIdFromAccent(accent: AccentTheme): ColorPlateId {
  return ACCENT_TO_DEFAULT_PLATE[accent] ?? DEFAULT_COLOR_PLATE;
}

export function resolveSurfaceEffect(effect?: unknown): SurfaceEffectMode {
  if (
    effect === 'liquid_glass' ||
    effect === 'pure_water' ||
    effect === 'heavy_frost' ||
    effect === 'crystal_clear' ||
    effect === 'satin_matte' ||
    effect === 'aqua_mirror'
  ) {
    return effect;
  }
  return DEFAULT_SURFACE_EFFECT;
}

export function normalizeMotionEffects(
  raw?: Partial<MotionEffectsConfig> | null
): MotionEffectsConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_MOTION_EFFECTS };
  }
  return {
    bounce: typeof raw.bounce === 'boolean' ? raw.bounce : DEFAULT_MOTION_EFFECTS.bounce,
    stretch: typeof raw.stretch === 'boolean' ? raw.stretch : DEFAULT_MOTION_EFFECTS.stretch,
    jiggle: typeof raw.jiggle === 'boolean' ? raw.jiggle : DEFAULT_MOTION_EFFECTS.jiggle,
    ripple: typeof raw.ripple === 'boolean' ? raw.ripple : DEFAULT_MOTION_EFFECTS.ripple,
  };
}

export function detectMotionPreset(effects: MotionEffectsConfig): MotionPresetMode | 'custom' {
  for (const preset of MOTION_PRESET_OPTIONS) {
    if (
      preset.effects.bounce === effects.bounce &&
      preset.effects.stretch === effects.stretch &&
      preset.effects.jiggle === effects.jiggle &&
      preset.effects.ripple === effects.ripple
    ) {
      return preset.id;
    }
  }
  return 'custom';
}

export function getPresetEffects(preset: MotionPresetMode): MotionEffectsConfig {
  const found = MOTION_PRESET_OPTIONS.find((p) => p.id === preset);
  return found ? { ...found.effects } : { ...DEFAULT_MOTION_EFFECTS };
}

export function normalizeCardStyle(raw?: unknown): CardStyleMode {
  if (raw === 'pillowy' || raw === 'balanced' || raw === 'compact') return raw;
  return 'pillowy';
}

export function normalizeFontScale(raw?: unknown): FontScaleMode {
  if (raw === 'compact' || raw === 'standard' || raw === 'large') return raw;
  return 'standard';
}

export function getMotionSpring(
  effects: MotionEffectsConfig,
  variant: 'default' | 'lens' | 'sheet' = 'default'
) {
  if (!effects.bounce && !effects.stretch && !effects.jiggle) {
    return { duration: 0.16, ease: [0.2, 0.8, 0.2, 1] as const };
  }
  if (variant === 'lens') {
    return effects.bounce
      ? { type: 'spring' as const, stiffness: 490, damping: 20, mass: 0.72 }
      : { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.65 };
  }
  if (variant === 'sheet') {
    return effects.bounce
      ? { type: 'spring' as const, stiffness: 420, damping: 22, mass: 0.82 }
      : { type: 'spring' as const, stiffness: 390, damping: 34, mass: 0.78 };
  }
  return effects.bounce
    ? { type: 'spring' as const, stiffness: 470, damping: 18, mass: 0.74 }
    : { type: 'spring' as const, stiffness: 420, damping: 30, mass: 0.72 };
}

export function getBottomLensMotion(
  effects: MotionEffectsConfig,
  isDragging: boolean,
  isSwitching: boolean,
  travelSteps: number
) {
  const distanceBoost = Math.min(0.14, Math.max(0, travelSteps - 1) * 0.045);
  const stretchActive = effects.stretch && (isDragging || isSwitching);
  const scaleX = stretchActive
    ? 1.2 + distanceBoost
    : isDragging || isSwitching
    ? 1.09
    : 1;
  const scaleY = stretchActive
    ? Math.max(0.78, 0.86 - distanceBoost * 0.4)
    : isDragging || isSwitching
    ? 0.92
    : 1;

  return {
    scaleX,
    scaleY,
    transition: isDragging
      ? { type: 'spring' as const, stiffness: 680, damping: effects.bounce ? 26 : 36, mass: 0.45 }
      : getMotionSpring(effects, 'lens'),
  };
}

export function getInteractiveMotionProps(
  effects: MotionEffectsConfig,
  kind: 'button' | 'card' = 'button'
) {
  const tapScaleX = effects.stretch ? (kind === 'card' ? 1.022 : 1.06) : effects.bounce ? 0.96 : 0.98;
  const tapScaleY = effects.stretch ? (kind === 'card' ? 0.965 : 0.915) : effects.bounce ? 0.96 : 0.98;
  const tapRotate = effects.jiggle ? (kind === 'card' ? -0.9 : -2.1) : 0;

  const hoverScaleX = effects.stretch ? (kind === 'card' ? 1.012 : 1.03) : effects.bounce ? 1.025 : 1;
  const hoverScaleY = effects.stretch ? (kind === 'card' ? 0.988 : 0.975) : effects.bounce ? 1.025 : 1;
  const hoverRotate = effects.jiggle ? (kind === 'card' ? 0.75 : 1.8) : 0;

  return {
    whileHover: {
      scaleX: hoverScaleX,
      scaleY: hoverScaleY,
      rotate: hoverRotate,
    },
    whileTap: {
      scaleX: tapScaleX,
      scaleY: tapScaleY,
      rotate: tapRotate,
    },
    transition: getMotionSpring(effects, 'default'),
  };
}

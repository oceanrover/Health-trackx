import type {
  AccentTheme,
  CardDensityMode,
  CardStyleMode,
  ColorPlateId,
  FontScaleMode,
  MotionEffectsConfig,
  MotionPresetMode,
  ResolvedThemeMode,
  SpecularPreset,
  SurfaceEffectMode,
  ThemeMode,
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
    name: 'iOS Electric Blue',
    subtitle: 'Sapphire + Cyan',
    primary: '#0A84FF',
    secondary: '#38BDF8',
    softDark: '#7DD3FC',
    softLight: '#0066CC',
    accentAlias: 'blue',
  },
  {
    id: 'emerald_mint',
    name: 'Fitness Volt Green',
    subtitle: 'Volt + Emerald',
    primary: '#30D158',
    secondary: '#A3E635',
    softDark: '#86EFAC',
    softLight: '#15803D',
    accentAlias: 'green',
  },
  {
    id: 'sunset_coral',
    name: 'Coral Pulse',
    subtitle: 'Coral + Rose',
    primary: '#FF375F',
    secondary: '#FF7A59',
    softDark: '#FDA4AF',
    softLight: '#BE123C',
    accentAlias: 'coral',
  },
  {
    id: 'violet_rose',
    name: 'Ultraviolet',
    subtitle: 'Violet + Magenta',
    primary: '#8B5CF6',
    secondary: '#EC4899',
    softDark: '#DDD6FE',
    softLight: '#6D28D9',
    accentAlias: 'purple',
  },
  {
    id: 'cobalt_gold',
    name: 'Solar Amber',
    subtitle: 'Amber + Gold',
    primary: '#FF9F0A',
    secondary: '#FACC15',
    softDark: '#FDE047',
    softLight: '#B45309',
    accentAlias: 'amber',
  },
  {
    id: 'monochrome_titanium',
    name: 'Monochrome Titanium',
    subtitle: 'Silver + Slate',
    primary: '#94A3B8',
    secondary: '#E2E8F0',
    softDark: '#CBD5E1',
    softLight: '#334155',
    accentAlias: 'teal',
  },
  {
    id: 'lagoon_teal',
    name: 'Lagoon Teal',
    subtitle: 'Teal + Aqua',
    primary: '#14B8A6',
    secondary: '#2DD4BF',
    softDark: '#5EEAD4',
    softLight: '#0F766E',
    accentAlias: 'teal',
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

export const CURATED_ACCENT_PLATES: ColorCombinationPlate[] = COLOR_COMBINATION_PLATES.slice(0, 6);

export interface SurfaceEffectOption {
  id: SurfaceEffectMode;
  label: string;
  description: string;
}

export const SURFACE_EFFECT_OPTIONS: SurfaceEffectOption[] = [
  {
    id: 'liquid_glass',
    label: 'Liquid Glass',
    description: 'Specular iOS 26 multi-layer frost and edge refraction',
  },
  {
    id: 'pure_water',
    label: 'Pure Water Liquid',
    description: 'Clear aquatic translucency with subtle wave depth',
  },
  {
    id: 'heavy_frost',
    label: 'Heavy Frost',
    description: 'Dense satin frost for high legibility on textured mesh',
  },
  {
    id: 'crystal_clear',
    label: 'Crystal Clear',
    description: 'Ultra-thin luminous pane letting ambient mesh breathe',
  },
  {
    id: 'aqua_mirror',
    label: 'Aqua Mirror',
    description: 'Cool slate-tinted studio glass with crisp highlight edge',
  },
  {
    id: 'satin_matte',
    label: 'Satin Matte',
    description: 'Velvet-smooth architectural card surface without sheen',
  },
];

export interface SpecularPresetOption {
  id: SpecularPreset;
  label: string;
  description: string;
  defaultBlurPx: number;
  defaultOpacityPct: number;
  edgeTopLeftAlpha: number;
  edgeMidAlpha: number;
  edgeBottomRightAlpha: number;
  topRefractionAlpha: number;
}

export const SPECULAR_PRESET_OPTIONS: SpecularPresetOption[] = [
  {
    id: 'subtle',
    label: 'Subtle',
    description: 'Quiet hairline frame with soft edge reflection',
    defaultBlurPx: 22,
    defaultOpacityPct: 68,
    edgeTopLeftAlpha: 0.14,
    edgeMidAlpha: 0.06,
    edgeBottomRightAlpha: 0.03,
    topRefractionAlpha: 0.14,
  },
  {
    id: 'liquid_glass',
    label: 'Liquid Glass',
    description: 'Balanced iOS 26 diagonal specular rim and top glint',
    defaultBlurPx: 28,
    defaultOpacityPct: 56,
    edgeTopLeftAlpha: 0.24,
    edgeMidAlpha: 0.11,
    edgeBottomRightAlpha: 0.05,
    topRefractionAlpha: 0.28,
  },
  {
    id: 'crystal',
    label: 'Crystal',
    description: 'Luminous optical prism edge with brighter light refraction',
    defaultBlurPx: 34,
    defaultOpacityPct: 44,
    edgeTopLeftAlpha: 0.36,
    edgeMidAlpha: 0.17,
    edgeBottomRightAlpha: 0.08,
    topRefractionAlpha: 0.4,
  },
];

export interface MotionPresetOption {
  id: MotionPresetMode;
  label: string;
  effects: MotionEffectsConfig;
}

export const MOTION_PRESET_OPTIONS: MotionPresetOption[] = [
  {
    id: 'fluid',
    label: 'Smooth Glass',
    effects: { bounce: true, stretch: false, jiggle: false, ripple: false },
  },
  {
    id: 'bouncy',
    label: 'Spring Glide',
    effects: { bounce: true, stretch: true, jiggle: false, ripple: false },
  },
  {
    id: 'crisp',
    label: 'Crisp',
    effects: { bounce: false, stretch: false, jiggle: false, ripple: false },
  },
];

export const DEFAULT_THEME_MODE: ThemeMode = 'dark';
export const DEFAULT_COLOR_PLATE: ColorPlateId = 'ocean_sky';
export const DEFAULT_SURFACE_EFFECT: SurfaceEffectMode = 'liquid_glass';
export const DEFAULT_SPECULAR_PRESET: SpecularPreset = 'liquid_glass';
export const DEFAULT_GLASS_BLUR_PX = 28;
export const DEFAULT_GLASS_OPACITY = 56;
export const DEFAULT_CARD_STYLE: CardStyleMode = 'balanced';
export const DEFAULT_CARD_DENSITY: CardDensityMode = 'standard';
export const DEFAULT_FONT_SCALE: FontScaleMode = 'standard';
export const DEFAULT_MOTION_EFFECTS: MotionEffectsConfig = {
  bounce: true,
  stretch: false,
  jiggle: false,
  ripple: false,
};

export const SPLASH_DURATION_MS = 5000;
export const SPLASH_REDUCED_DURATION_MS = 320;

export function getSplashDurationMs(reduceMotion = false): number {
  return reduceMotion ? SPLASH_REDUCED_DURATION_MS : SPLASH_DURATION_MS;
}

export interface AppearancePreferencesSnapshot {
  theme: ThemeMode;
  colorPlate: ColorPlateId;
  customAccentHex: string | null;
  surfaceEffect: SurfaceEffectMode;
  glassBlurPx: number;
  glassOpacity: number;
  specularPreset: SpecularPreset;
  cardStyle: CardStyleMode;
  cardDensity: CardDensityMode;
  fontScale: FontScaleMode;
  ambientGlow: boolean;
  reduceMotion: boolean;
  highContrastBorders: boolean;
  motionEffects: MotionEffectsConfig;
}

export const DEFAULT_APPEARANCE_PREFERENCES: AppearancePreferencesSnapshot = {
  theme: DEFAULT_THEME_MODE,
  colorPlate: DEFAULT_COLOR_PLATE,
  customAccentHex: null,
  surfaceEffect: DEFAULT_SURFACE_EFFECT,
  glassBlurPx: DEFAULT_GLASS_BLUR_PX,
  glassOpacity: DEFAULT_GLASS_OPACITY,
  specularPreset: DEFAULT_SPECULAR_PRESET,
  cardStyle: DEFAULT_CARD_STYLE,
  cardDensity: DEFAULT_CARD_DENSITY,
  fontScale: DEFAULT_FONT_SCALE,
  ambientGlow: true,
  reduceMotion: false,
  highContrastBorders: false,
  motionEffects: { ...DEFAULT_MOTION_EFFECTS },
};

const APPEARANCE_STORAGE_KEY = 'aether_ui_appearance_v1';

const ACCENT_TO_DEFAULT_PLATE: Record<AccentTheme, ColorPlateId> = {
  blue: 'ocean_sky',
  green: 'emerald_mint',
  purple: 'violet_rose',
  coral: 'sunset_coral',
  teal: 'lagoon_teal',
  amber: 'cobalt_gold',
};

export function normalizeHexColor(raw?: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return `#${trimmed.toUpperCase()}`;
  }
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return { r, g, b };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number
): string {
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

export interface AccentTokens {
  primary: string;
  secondary: string;
  softDark: string;
  softLight: string;
  rgbTuple: string;
}

export function deriveCustomAccentTokens(hex: string): AccentTokens {
  const normalized = normalizeHexColor(hex) ?? '#0A84FF';
  const base = hexToRgb(normalized);
  // Shift secondary slightly brighter & cooler/warmer for clean two-tone ring gradient
  const secondary = rgbToHex(
    Math.min(255, base.r * 0.85 + 62),
    Math.min(255, base.g * 0.92 + 54),
    Math.min(255, base.b * 0.96 + 68)
  );
  const softDark = mixRgb(base, { r: 245, g: 248, b: 255 }, 0.42);
  const softLight = mixRgb(base, { r: 12, g: 18, b: 36 }, 0.22);
  return {
    primary: normalized,
    secondary,
    softDark,
    softLight,
    rgbTuple: `${base.r}, ${base.g}, ${base.b}`,
  };
}

export function resolveAccentTokens(
  plateId?: unknown,
  fallbackAccent?: unknown,
  customAccentHex?: unknown
): { plate: ColorCombinationPlate; tokens: AccentTokens; isCustom: boolean } {
  const plate = resolveColorPlate(plateId, fallbackAccent);
  const customHex = normalizeHexColor(customAccentHex);
  if (customHex) {
    return {
      plate,
      tokens: deriveCustomAccentTokens(customHex),
      isCustom: true,
    };
  }
  const rgb = hexToRgb(plate.primary);
  return {
    plate,
    tokens: {
      primary: plate.primary,
      secondary: plate.secondary,
      softDark: plate.softDark,
      softLight: plate.softLight,
      rgbTuple: `${rgb.r}, ${rgb.g}, ${rgb.b}`,
    },
    isCustom: false,
  };
}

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

export function resolveThemeMode(raw?: unknown): ThemeMode {
  if (raw === 'dark' || raw === 'amoled' || raw === 'light' || raw === 'auto') {
    return raw;
  }
  return DEFAULT_THEME_MODE;
}

export function resolveEffectiveTheme(
  theme: ThemeMode,
  prefersLightSystem: boolean
): ResolvedThemeMode {
  if (theme === 'auto') {
    return prefersLightSystem ? 'light' : 'dark';
  }
  return theme;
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

export function resolveSpecularPreset(raw?: unknown): SpecularPreset {
  if (raw === 'subtle' || raw === 'liquid_glass' || raw === 'crystal') {
    return raw;
  }
  return DEFAULT_SPECULAR_PRESET;
}

export function getSpecularPresetConfig(preset: SpecularPreset): SpecularPresetOption {
  return (
    SPECULAR_PRESET_OPTIONS.find((item) => item.id === preset) ??
    SPECULAR_PRESET_OPTIONS[1]
  );
}

export function clampGlassBlurPx(raw?: unknown): number {
  const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : DEFAULT_GLASS_BLUR_PX;
  return Math.max(0, Math.min(40, Math.round(num)));
}

export function clampGlassOpacity(raw?: unknown): number {
  const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : DEFAULT_GLASS_OPACITY;
  return Math.max(20, Math.min(95, Math.round(num)));
}

export interface ComputedGlassCssTokens {
  blurPx: number;
  surfaceAlpha: number;
  surfaceStrongAlpha: number;
  subsurfaceAlpha: number;
  edgeTopLeft: string;
  edgeMid: string;
  edgeBottomRight: string;
  topRefraction: string;
  ambientShadow: string;
  dockBg: string;
}

export function computeGlassCssTokens(input: {
  effectiveTheme: ResolvedThemeMode;
  glassBlurPx: number;
  glassOpacity: number;
  specularPreset: SpecularPreset;
  surfaceEffect: SurfaceEffectMode;
  highContrastBorders: boolean;
}): ComputedGlassCssTokens {
  const blur = clampGlassBlurPx(input.glassBlurPx);
  const opacityNorm = clampGlassOpacity(input.glassOpacity) / 100;
  const spec = getSpecularPresetConfig(input.specularPreset);

  // Subtle adjustments based on surface effect preset while honoring user sliders
  const blurBoost =
    input.surfaceEffect === 'heavy_frost'
      ? Math.min(44, blur + 6)
      : input.surfaceEffect === 'satin_matte'
      ? Math.max(8, Math.round(blur * 0.5))
      : blur;

  const isLight = input.effectiveTheme === 'light';
  const isOled = input.effectiveTheme === 'amoled';

  // Map 20%-95% user slider into visually authentic glass surface alpha
  const surfaceAlpha = isLight
    ? Number((0.36 + opacityNorm * 0.56).toFixed(3))
    : isOled
    ? Number((0.28 + opacityNorm * 0.6).toFixed(3))
    : Number((0.22 + opacityNorm * 0.62).toFixed(3));

  const surfaceStrongAlpha = Number(Math.min(0.96, surfaceAlpha + 0.16).toFixed(3));
  const subsurfaceAlpha = isLight
    ? Number(Math.max(0.28, surfaceAlpha - 0.14).toFixed(3))
    : Number(Math.max(0.18, surfaceAlpha - 0.12).toFixed(3));

  const contrastMult = input.highContrastBorders ? 1.75 : 1;
  const clampA = (a: number) => Number(Math.min(0.85, a * contrastMult).toFixed(3));

  if (isLight) {
    const tl = clampA(Math.max(0.45, spec.edgeTopLeftAlpha * 2.1));
    const mid = clampA(Math.max(0.18, spec.edgeMidAlpha * 2.2));
    const br = clampA(Math.max(0.14, spec.edgeBottomRightAlpha * 2.4));
    const topRef = clampA(Math.max(0.55, spec.topRefractionAlpha * 1.9));
    return {
      blurPx: blurBoost,
      surfaceAlpha,
      surfaceStrongAlpha,
      subsurfaceAlpha,
      edgeTopLeft: `rgba(255, 255, 255, ${tl})`,
      edgeMid: `rgba(15, 23, 42, ${Number((mid * 0.42).toFixed(3))})`,
      edgeBottomRight: `rgba(15, 23, 42, ${Number((br * 0.72).toFixed(3))})`,
      topRefraction: `rgba(255, 255, 255, ${topRef})`,
      ambientShadow:
        '0 18px 42px -18px rgba(15, 23, 42, 0.16), 0 4px 14px -4px rgba(15, 23, 42, 0.08)',
      dockBg: `rgba(255, 255, 255, ${Number(Math.min(0.95, Math.max(0.86, surfaceStrongAlpha + 0.08)).toFixed(3))})`,
    };
  }

  const tl = clampA(spec.edgeTopLeftAlpha);
  const mid = clampA(spec.edgeMidAlpha);
  const br = clampA(spec.edgeBottomRightAlpha);
  const topRef = clampA(spec.topRefractionAlpha);

  return {
    blurPx: blurBoost,
    surfaceAlpha,
    surfaceStrongAlpha,
    subsurfaceAlpha,
    edgeTopLeft: `rgba(255, 255, 255, ${tl})`,
    edgeMid: `rgba(255, 255, 255, ${mid})`,
    edgeBottomRight: `rgba(255, 255, 255, ${br})`,
    topRefraction: `rgba(255, 255, 255, ${topRef})`,
    ambientShadow: isOled
      ? '0 22px 46px -20px rgba(0, 0, 0, 0.92), 0 6px 18px -6px rgba(0, 0, 0, 0.65)'
      : '0 22px 48px -20px rgba(2, 6, 23, 0.72), 0 6px 18px -6px rgba(2, 6, 23, 0.42)',
    dockBg: isOled
      ? `rgba(12, 13, 18, ${Number(Math.min(0.94, Math.max(0.86, surfaceStrongAlpha + 0.12)).toFixed(3))})`
      : `rgba(15, 22, 38, ${Number(Math.min(0.92, Math.max(0.84, surfaceStrongAlpha + 0.12)).toFixed(3))})`,
  };
}

export function normalizeCardStyle(raw?: unknown): CardStyleMode {
  if (raw === 'pillowy' || raw === 'balanced' || raw === 'compact') return raw;
  return DEFAULT_CARD_STYLE;
}

export function getCardRadiusTokens(cardStyle: CardStyleMode): {
  cardRadiusPx: number;
  heroRadiusPx: number;
  innerRadiusPx: number;
} {
  if (cardStyle === 'compact') {
    return { cardRadiusPx: 16, heroRadiusPx: 20, innerRadiusPx: 12 };
  }
  if (cardStyle === 'pillowy') {
    return { cardRadiusPx: 32, heroRadiusPx: 36, innerRadiusPx: 20 };
  }
  return { cardRadiusPx: 24, heroRadiusPx: 28, innerRadiusPx: 16 };
}

export function normalizeCardDensity(raw?: unknown): CardDensityMode {
  if (raw === 'compact' || raw === 'standard' || raw === 'spacious') return raw;
  return DEFAULT_CARD_DENSITY;
}

export function getCardDensityTokens(density: CardDensityMode): {
  cardPadPx: number;
  gridGapPx: number;
} {
  if (density === 'compact') {
    return { cardPadPx: 14, gridGapPx: 10 };
  }
  if (density === 'spacious') {
    return { cardPadPx: 24, gridGapPx: 18 };
  }
  return { cardPadPx: 18, gridGapPx: 14 };
}

export function normalizeFontScale(raw?: unknown): FontScaleMode {
  if (raw === 'compact' || raw === 'standard' || raw === 'large') return raw;
  return DEFAULT_FONT_SCALE;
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
    jiggle: false,
    ripple: false,
  };
}

export function detectMotionPreset(effects: MotionEffectsConfig): MotionPresetMode | 'custom' {
  for (const preset of MOTION_PRESET_OPTIONS) {
    if (
      preset.effects.bounce === effects.bounce &&
      preset.effects.stretch === effects.stretch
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

export function getMotionSpring(
  effects: MotionEffectsConfig,
  variant: 'default' | 'lens' | 'sheet' = 'default',
  reduceMotion = false
) {
  if (reduceMotion) {
    return { duration: 0.01 };
  }
  if (!effects.bounce && !effects.stretch) {
    return { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  }
  if (variant === 'lens') {
    return effects.stretch
      ? { type: 'spring' as const, stiffness: 460, damping: 24, mass: 0.7 }
      : { type: 'spring' as const, stiffness: 480, damping: 32, mass: 0.68 };
  }
  if (variant === 'sheet') {
    return { type: 'spring' as const, stiffness: 400, damping: 32, mass: 0.78 };
  }
  return { type: 'spring' as const, stiffness: 440, damping: 30, mass: 0.72 };
}

export function getBottomLensMotion(
  effects: MotionEffectsConfig,
  isDragging: boolean,
  isSwitching: boolean,
  travelSteps: number,
  reduceMotion = false
) {
  if (reduceMotion) {
    return {
      scaleX: 1,
      scaleY: 1,
      transition: { duration: 0.01 },
    };
  }
  const distanceBoost = Math.min(0.08, Math.max(0, travelSteps - 1) * 0.03);
  const glideActive = (effects.bounce || effects.stretch) && (isDragging || isSwitching);
  const scaleX =
    effects.stretch && glideActive ? 1.12 + distanceBoost : glideActive ? 1.04 : 1;
  const scaleY = effects.stretch && glideActive ? 0.91 : glideActive ? 0.97 : 1;

  return {
    scaleX,
    scaleY,
    transition: isDragging
      ? { type: 'spring' as const, stiffness: 640, damping: 34, mass: 0.45 }
      : getMotionSpring(effects, 'lens', reduceMotion),
  };
}

export function saveAppearanceToLocalStorage(
  prefs: Partial<AppearancePreferencesSnapshot>
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadAppearanceFromLocalStorage(): Partial<AppearancePreferencesSnapshot> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

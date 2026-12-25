import type {
  AccentTheme,
  CardDensityMode,
  CardStyleMode,
  ColorPlateId,
  DesignThemeMode,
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
    edgeTopLeftAlpha: 0.08,
    edgeMidAlpha: 0.035,
    edgeBottomRightAlpha: 0.02,
    topRefractionAlpha: 0.07,
  },
  {
    id: 'liquid_glass',
    label: 'Liquid Glass',
    description: 'Balanced iOS 26 diagonal specular rim and top glint',
    defaultBlurPx: 28,
    defaultOpacityPct: 56,
    edgeTopLeftAlpha: 0.13,
    edgeMidAlpha: 0.06,
    edgeBottomRightAlpha: 0.03,
    topRefractionAlpha: 0.12,
  },
  {
    id: 'crystal',
    label: 'Crystal',
    description: 'Luminous optical prism edge with brighter light refraction',
    defaultBlurPx: 34,
    defaultOpacityPct: 44,
    edgeTopLeftAlpha: 0.2,
    edgeMidAlpha: 0.09,
    edgeBottomRightAlpha: 0.045,
    topRefractionAlpha: 0.19,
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

export interface DesignThemeOption {
  id: DesignThemeMode;
  label: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  icon: string;
}

export const DESIGN_THEME_OPTIONS: DesignThemeOption[] = [
  {
    id: 'liquid_glass',
    label: 'iOS Liquid Glass',
    shortLabel: 'Liquid Glass',
    subtitle: 'Specular Frost',
    description: 'Translucent multi-layer refraction with drifting ambient glow',
    icon: 'blur_on',
  },
  {
    id: 'material_design',
    label: 'Google Material Design',
    shortLabel: 'Material 3',
    subtitle: 'Material You Tonal',
    description: 'Crisp Material Design 3 tonal elevation, ink ripple waves, and emphasized motion',
    icon: 'layers',
  },
  {
    id: 'snow_animated',
    label: 'Snow Animated',
    shortLabel: 'Snow Animated',
    subtitle: 'Live Winter Drift',
    description: 'Glacial frost, live falling snow, and bottom bar drift you can shake to clear',
    icon: 'ac_unit',
  },
];

export const DEFAULT_THEME_MODE: ThemeMode = 'dark';
export const DEFAULT_DESIGN_THEME: DesignThemeMode = 'liquid_glass';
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
  stretch: true,
  jiggle: false,
  ripple: false,
};

export const SPLASH_DURATION_MS = 1250;
export const SPLASH_REDUCED_DURATION_MS = 220;

export function getSplashDurationMs(reduceMotion = false): number {
  return reduceMotion ? SPLASH_REDUCED_DURATION_MS : SPLASH_DURATION_MS;
}

export interface AppearancePreferencesSnapshot {
  theme: ThemeMode;
  designTheme: DesignThemeMode;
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
  designTheme: DEFAULT_DESIGN_THEME,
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

export function resolveDesignTheme(raw?: unknown): DesignThemeMode {
  if (raw === 'liquid_glass' || raw === 'material_design' || raw === 'snow_animated') {
    return raw;
  }
  return DEFAULT_DESIGN_THEME;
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
  designTheme?: DesignThemeMode;
  glassBlurPx: number;
  glassOpacity: number;
  specularPreset: SpecularPreset;
  surfaceEffect: SurfaceEffectMode;
  highContrastBorders: boolean;
}): ComputedGlassCssTokens {
  const designTheme = resolveDesignTheme(input.designTheme);
  const blur = clampGlassBlurPx(input.glassBlurPx);
  const opacityNorm = clampGlassOpacity(input.glassOpacity) / 100;
  const spec = getSpecularPresetConfig(input.specularPreset);

  const isLight = input.effectiveTheme === 'light';
  const isOled = input.effectiveTheme === 'amoled';
  const contrastMult = input.highContrastBorders ? 1.75 : 1;
  const clampA = (a: number) => Number(Math.min(0.85, a * contrastMult).toFixed(3));

  // Google Material Design 3: crisp solid/tonal elevation containers without glass blur
  if (designTheme === 'material_design') {
    const outlineAlpha = isLight
      ? clampA(0.14)
      : isOled
      ? clampA(0.16)
      : clampA(0.13);
    const outlineEdge = isLight
      ? `rgba(68, 71, 78, ${outlineAlpha})`
      : `rgba(142, 145, 153, ${outlineAlpha})`;
    return {
      blurPx: 0,
      surfaceAlpha: isLight ? 0.98 : isOled ? 0.96 : 0.95,
      surfaceStrongAlpha: 0.99,
      subsurfaceAlpha: isLight ? 0.92 : 0.9,
      edgeTopLeft: outlineEdge,
      edgeMid: outlineEdge,
      edgeBottomRight: outlineEdge,
      topRefraction: isLight ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.04)',
      ambientShadow: isLight
        ? '0 2px 8px -2px rgba(15, 23, 42, 0.08), 0 1px 3px 0 rgba(15, 23, 42, 0.05)'
        : '0 4px 12px -2px rgba(0, 0, 0, 0.45), 0 1px 4px 0 rgba(0, 0, 0, 0.28)',
      dockBg: isLight
        ? 'rgba(240, 244, 249, 0.98)'
        : isOled
        ? 'rgba(20, 22, 27, 0.98)'
        : 'rgba(30, 33, 40, 0.98)',
    };
  }

  // Subtle adjustments based on surface effect preset while honoring user sliders
  const blurBoost =
    input.surfaceEffect === 'heavy_frost'
      ? Math.min(44, blur + 6)
      : input.surfaceEffect === 'satin_matte'
      ? Math.max(8, Math.round(blur * 0.5))
      : blur;

  const isSnow = designTheme === 'snow_animated';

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

  if (isLight) {
    const tl = clampA(Math.max(0.28, spec.edgeTopLeftAlpha * 1.9));
    const mid = clampA(Math.max(0.12, spec.edgeMidAlpha * 2.0));
    const br = clampA(Math.max(0.1, spec.edgeBottomRightAlpha * 2.2));
    const topRef = clampA(Math.max(0.32, spec.topRefractionAlpha * 1.7));
    return {
      blurPx: isSnow ? Math.max(20, blurBoost) : blurBoost,
      surfaceAlpha: isSnow ? Number(Math.min(0.84, surfaceAlpha + 0.04).toFixed(3)) : surfaceAlpha,
      surfaceStrongAlpha,
      subsurfaceAlpha,
      edgeTopLeft: isSnow ? `rgba(255, 255, 255, ${tl})` : `rgba(255, 255, 255, ${tl})`,
      edgeMid: isSnow
        ? `rgba(100, 149, 214, ${Number((mid * 0.55).toFixed(3))})`
        : `rgba(15, 23, 42, ${Number((mid * 0.42).toFixed(3))})`,
      edgeBottomRight: isSnow
        ? `rgba(71, 118, 184, ${Number((br * 0.85).toFixed(3))})`
        : `rgba(15, 23, 42, ${Number((br * 0.72).toFixed(3))})`,
      topRefraction: `rgba(255, 255, 255, ${topRef})`,
      ambientShadow: isSnow
        ? '0 14px 34px -18px rgba(30, 64, 125, 0.14), 0 4px 12px -4px rgba(56, 130, 214, 0.06)'
        : '0 14px 34px -18px rgba(15, 23, 42, 0.12), 0 4px 12px -4px rgba(15, 23, 42, 0.06)',
      dockBg: `rgba(255, 255, 255, ${Number(Math.min(0.95, Math.max(0.86, surfaceStrongAlpha + 0.08)).toFixed(3))})`,
    };
  }

  const tl = clampA(isSnow ? Math.max(0.18, spec.edgeTopLeftAlpha + 0.04) : spec.edgeTopLeftAlpha);
  const mid = clampA(isSnow ? spec.edgeMidAlpha + 0.025 : spec.edgeMidAlpha);
  const br = clampA(spec.edgeBottomRightAlpha);
  const topRef = clampA(isSnow ? Math.max(0.18, spec.topRefractionAlpha + 0.04) : spec.topRefractionAlpha);

  return {
    blurPx: isSnow ? Math.max(20, blurBoost) : blurBoost,
    surfaceAlpha: isSnow ? Number(Math.max(0.34, surfaceAlpha - 0.04).toFixed(3)) : surfaceAlpha,
    surfaceStrongAlpha,
    subsurfaceAlpha,
    edgeTopLeft: isSnow ? `rgba(218, 240, 255, ${tl})` : `rgba(255, 255, 255, ${tl})`,
    edgeMid: isSnow ? `rgba(186, 230, 253, ${mid})` : `rgba(255, 255, 255, ${mid})`,
    edgeBottomRight: isSnow ? `rgba(147, 197, 253, ${br})` : `rgba(255, 255, 255, ${br})`,
    topRefraction: isSnow ? `rgba(224, 242, 254, ${topRef})` : `rgba(255, 255, 255, ${topRef})`,
    ambientShadow: isOled
      ? '0 22px 46px -20px rgba(0, 0, 0, 0.92), 0 6px 18px -6px rgba(0, 0, 0, 0.65)'
      : isSnow
      ? '0 22px 48px -20px rgba(4, 18, 38, 0.78), 0 6px 18px -6px rgba(14, 52, 92, 0.34)'
      : '0 22px 48px -20px rgba(2, 6, 23, 0.72), 0 6px 18px -6px rgba(2, 6, 23, 0.42)',
    dockBg: isOled
      ? `rgba(12, 13, 18, ${Number(Math.min(0.94, Math.max(0.86, surfaceStrongAlpha + 0.12)).toFixed(3))})`
      : isSnow
      ? `rgba(12, 26, 46, ${Number(Math.min(0.92, Math.max(0.82, surfaceStrongAlpha + 0.1)).toFixed(3))})`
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

export const MATERIAL_EMPHASIZED_EASE = [0.2, 0, 0, 1] as const;
export const MATERIAL_DECELERATE_EASE = [0.05, 0.7, 0.1, 1] as const;

export function getMotionSpring(
  effects: MotionEffectsConfig,
  variant: 'default' | 'lens' | 'sheet' = 'default',
  reduceMotion = false,
  designTheme: DesignThemeMode = DEFAULT_DESIGN_THEME
) {
  if (reduceMotion) {
    return { duration: 0.01 };
  }
  if (designTheme === 'material_design') {
    if (variant === 'lens') {
      return { duration: 0.2, ease: MATERIAL_EMPHASIZED_EASE };
    }
    if (variant === 'sheet') {
      return { duration: 0.24, ease: MATERIAL_DECELERATE_EASE };
    }
    return { duration: 0.18, ease: MATERIAL_DECELERATE_EASE };
  }
  if (!effects.bounce && !effects.stretch) {
    return { duration: 0.14, ease: [0.22, 1, 0.36, 1] as const };
  }
  if (variant === 'lens') {
    return effects.stretch
      ? { type: 'spring' as const, stiffness: 540, damping: 28, mass: 0.56 }
      : { type: 'spring' as const, stiffness: 580, damping: 36, mass: 0.52 };
  }
  if (variant === 'sheet') {
    return { type: 'spring' as const, stiffness: 440, damping: 34, mass: 0.7 };
  }
  return { type: 'spring' as const, stiffness: 520, damping: 34, mass: 0.62 };
}

export function getTabSwitchTransition(
  effects: MotionEffectsConfig,
  reduceMotion = false,
  designTheme: DesignThemeMode = DEFAULT_DESIGN_THEME
) {
  if (reduceMotion) {
    return { duration: 0.01 };
  }
  if (designTheme === 'material_design') {
    return { duration: 0.14, ease: MATERIAL_DECELERATE_EASE };
  }
  return effects.bounce
    ? { duration: 0.13, ease: [0.22, 1, 0.36, 1] as const }
    : { duration: 0.1, ease: [0.22, 1, 0.36, 1] as const };
}

export function getBottomLensMotion(
  effects: MotionEffectsConfig,
  isDragging: boolean,
  isSwitching: boolean,
  travelSteps: number,
  reduceMotion = false,
  designTheme: DesignThemeMode = DEFAULT_DESIGN_THEME
) {
  if (reduceMotion) {
    return {
      scaleX: 1,
      scaleY: 1,
      transition: { duration: 0.01 },
    };
  }
  if (designTheme === 'material_design') {
    return {
      scaleX: 1,
      scaleY: 1,
      transition: isDragging
        ? { duration: 0.08, ease: MATERIAL_EMPHASIZED_EASE }
        : { duration: 0.2, ease: MATERIAL_EMPHASIZED_EASE },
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
      ? { type: 'spring' as const, stiffness: 680, damping: 36, mass: 0.42 }
      : getMotionSpring(effects, 'lens', reduceMotion, designTheme),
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

export const LIQUID_DRAG_CLICK_SUPPRESS_PX = 14;

/**
 * Returns true when a pointer interaction dragged far enough to count as a
 * stretch-drag gesture rather than a tap, preventing accidental modal opens.
 */
export function shouldSuppressClickAfterDrag(
  maxDragDistancePx: number,
  thresholdPx: number = LIQUID_DRAG_CLICK_SUPPRESS_PX
): boolean {
  if (!Number.isFinite(maxDragDistancePx) || maxDragDistancePx < 0) return false;
  return maxDragDistancePx > thresholdPx;
}

/**
 * Scales snowfall particle density gracefully across mobile and desktop viewports.
 */
export function computeSnowflakeCount(width: number, height: number): number {
  const safeW = Number.isFinite(width) && width > 0 ? width : 390;
  const safeH = Number.isFinite(height) && height > 0 ? height : 844;
  return Math.max(76, Math.min(148, Math.round((safeW * safeH) / 8600)));
}


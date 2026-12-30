import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLOR_COMBINATION_PLATES,
  CURATED_ACCENT_PLATES,
  DEFAULT_APPEARANCE_PREFERENCES,
  DEFAULT_COLOR_PLATE,
  DEFAULT_DESIGN_THEME,
  DEFAULT_MOTION_EFFECTS,
  DEFAULT_SURFACE_EFFECT,
  DESIGN_THEME_OPTIONS,
  LIQUID_DRAG_CLICK_SUPPRESS_PX,
  MATERIAL_EMPHASIZED_EASE,
  SPLASH_DURATION_MS,
  SPLASH_REDUCED_DURATION_MS,
  clampGlassBlurPx,
  clampGlassOpacity,
  computeGlassCssTokens,
  computeSnowflakeCount,
  deriveCustomAccentTokens,
  detectMotionPreset,
  getBottomLensMotion,
  getCardDensityTokens,
  getCardRadiusTokens,
  getMotionSpring,
  getPresetEffects,
  getSplashDurationMs,
  getTabSwitchTransition,
  normalizeHexColor,
  normalizeMotionEffects,
  resolveAccentTokens,
  resolveColorPlate,
  resolveDesignTheme,
  resolveEffectiveTheme,
  resolvePlateIdFromAccent,
  resolveSpecularPreset,
  resolveSurfaceEffect,
  shouldSuppressClickAfterDrag,
} from './uiCustomization.ts';

test('resolveColorPlate returns curated iOS presets and falls back cleanly', () => {
  const explicit = resolveColorPlate('violet_rose', 'blue');
  assert.equal(explicit.id, 'violet_rose');
  assert.equal(explicit.primary, '#8B5CF6');
  assert.equal(explicit.secondary, '#EC4899');

  const mono = resolveColorPlate('monochrome_titanium');
  assert.equal(mono.name, 'Monochrome Titanium');

  const fromLegacyAccent = resolveColorPlate(undefined, 'coral');
  assert.equal(fromLegacyAccent.id, 'sunset_coral');
  assert.equal(fromLegacyAccent.accentAlias, 'coral');

  const fallback = resolveColorPlate('unknown_plate', 'unknown_accent');
  assert.equal(fallback.id, DEFAULT_COLOR_PLATE);
});

test('every curated & full colour plate has distinct primary/secondary hex tokens', () => {
  assert.equal(CURATED_ACCENT_PLATES.length, 6);
  for (const plate of COLOR_COMBINATION_PLATES) {
    assert.match(plate.primary, /^#[0-9A-Fa-f]{6}$/);
    assert.match(plate.secondary, /^#[0-9A-Fa-f]{6}$/);
    assert.notEqual(plate.primary.toLowerCase(), plate.secondary.toLowerCase());
  }
  assert.equal(resolvePlateIdFromAccent('green'), 'emerald_mint');
});

test('custom hex normalization & dynamic accent token derivation work accurately', () => {
  assert.equal(normalizeHexColor('ff375f'), '#FF375F');
  assert.equal(normalizeHexColor('#0af'), '#00AAFF');
  assert.equal(normalizeHexColor('invalid'), null);

  const tokens = deriveCustomAccentTokens('#FF375F');
  assert.equal(tokens.primary, '#FF375F');
  assert.match(tokens.secondary, /^#[0-9A-F]{6}$/);
  assert.equal(tokens.rgbTuple, '255, 55, 95');

  const resolvedCustom = resolveAccentTokens('ocean_sky', 'blue', '#14B8A6');
  assert.equal(resolvedCustom.isCustom, true);
  assert.equal(resolvedCustom.tokens.primary, '#14B8A6');
});

test('resolveEffectiveTheme handles Dark Obsidian, OLED, Light, and Auto modes', () => {
  assert.equal(resolveEffectiveTheme('auto', true), 'light');
  assert.equal(resolveEffectiveTheme('auto', false), 'dark');
  assert.equal(resolveEffectiveTheme('amoled', true), 'amoled');
  assert.equal(resolveEffectiveTheme('light', false), 'light');
});

test('computeGlassCssTokens honors blur slider, opacity slider, specular presets, and high contrast', () => {
  assert.equal(clampGlassBlurPx(-12), 0);
  assert.equal(clampGlassBlurPx(88), 40);
  assert.equal(clampGlassOpacity(5), 20);
  assert.equal(clampGlassOpacity(120), 95);

  const subtle = computeGlassCssTokens({
    effectiveTheme: 'dark',
    glassBlurPx: 20,
    glassOpacity: 60,
    specularPreset: resolveSpecularPreset('subtle'),
    surfaceEffect: 'liquid_glass',
    highContrastBorders: false,
  });
  const crystalHighContrast = computeGlassCssTokens({
    effectiveTheme: 'dark',
    glassBlurPx: 34,
    glassOpacity: 40,
    specularPreset: resolveSpecularPreset('crystal'),
    surfaceEffect: 'heavy_frost',
    highContrastBorders: true,
  });

  assert.equal(subtle.blurPx, 20);
  assert.equal(crystalHighContrast.blurPx, 40);
  assert.ok(crystalHighContrast.surfaceAlpha < subtle.surfaceAlpha);
  assert.match(crystalHighContrast.edgeTopLeft, /rgba\(255, 255, 255, 0\.\d+\)/);

  const lightTokens = computeGlassCssTokens({
    effectiveTheme: 'light',
    glassBlurPx: 28,
    glassOpacity: 56,
    specularPreset: 'liquid_glass',
    surfaceEffect: 'liquid_glass',
    highContrastBorders: false,
  });
  assert.match(lightTokens.dockBg, /^rgba\(255, 255, 255,/);
});

test('card radius, density, and surface effect resolvers validate all presets', () => {
  assert.deepEqual(getCardRadiusTokens('compact'), {
    cardRadiusPx: 16,
    heroRadiusPx: 20,
    innerRadiusPx: 12,
  });
  assert.deepEqual(getCardRadiusTokens('balanced'), {
    cardRadiusPx: 24,
    heroRadiusPx: 28,
    innerRadiusPx: 16,
  });
  assert.deepEqual(getCardRadiusTokens('pillowy'), {
    cardRadiusPx: 32,
    heroRadiusPx: 36,
    innerRadiusPx: 20,
  });

  assert.deepEqual(getCardDensityTokens('spacious'), {
    cardPadPx: 24,
    gridGapPx: 18,
  });

  assert.equal(resolveSurfaceEffect('pure_water'), 'pure_water');
  assert.equal(resolveSurfaceEffect('glow_neon'), DEFAULT_SURFACE_EFFECT);
  assert.equal(DEFAULT_APPEARANCE_PREFERENCES.glassBlurPx, 28);
});

test('normalizeMotionEffects & reduceMotion control spring physics cleanly', () => {
  assert.deepEqual(normalizeMotionEffects(undefined), DEFAULT_MOTION_EFFECTS);
  assert.deepEqual(
    normalizeMotionEffects({ bounce: true, stretch: true, jiggle: true, ripple: true }),
    { bounce: true, stretch: true, jiggle: false, ripple: false }
  );

  assert.equal(
    detectMotionPreset({ bounce: true, stretch: false, jiggle: false, ripple: false }),
    'fluid'
  );
  assert.deepEqual(getPresetEffects('bouncy'), {
    bounce: true,
    stretch: true,
    jiggle: false,
    ripple: false,
  });

  const fluidSpring = getMotionSpring(
    { bounce: true, stretch: false, jiggle: false, ripple: false },
    'default',
    false
  );
  assert.equal('type' in fluidSpring && fluidSpring.type, 'spring');

  const reduced = getMotionSpring(
    { bounce: true, stretch: true, jiggle: false, ripple: false },
    'lens',
    true
  );
  assert.deepEqual(reduced, { duration: 0.01 });

  const lensSwitch = getBottomLensMotion(
    { bounce: true, stretch: true, jiggle: false, ripple: false },
    false,
    true,
    3,
    false
  );
  assert.ok(lensSwitch.scaleX > 1.12);
  assert.ok(lensSwitch.scaleY < 1);
});

test('getSplashDurationMs returns 1250ms for crisp launch and shortened timing for reduceMotion', () => {
  assert.equal(SPLASH_DURATION_MS, 1250);
  assert.equal(SPLASH_REDUCED_DURATION_MS, 220);
  assert.equal(getSplashDurationMs(false), 1250);
  assert.equal(getSplashDurationMs(true), 220);
});

test('resolveDesignTheme and computeGlassCssTokens handle Liquid Glass and limited-time winter Snow Animated', () => {
  assert.equal(DEFAULT_DESIGN_THEME, 'liquid_glass');
  assert.equal(DESIGN_THEME_OPTIONS.length, 2);
  assert.deepEqual(
    DESIGN_THEME_OPTIONS.map((t) => t.id),
    ['liquid_glass', 'snow_animated']
  );

  // Removed ME/material_design theme gracefully falls back to liquid_glass
  assert.equal(resolveDesignTheme('material_design'), 'liquid_glass');
  assert.equal(resolveDesignTheme('snow_animated'), 'snow_animated');
  assert.equal(resolveDesignTheme('unknown'), 'liquid_glass');

  const snowOpt = DESIGN_THEME_OPTIONS.find((t) => t.id === 'snow_animated');
  assert.ok(snowOpt?.badge && /winter/i.test(snowOpt.badge) && /limited/i.test(snowOpt.badge));

  const snowDark = computeGlassCssTokens({
    effectiveTheme: 'dark',
    designTheme: 'snow_animated',
    glassBlurPx: 14,
    glassOpacity: 56,
    specularPreset: 'liquid_glass',
    surfaceEffect: 'liquid_glass',
    highContrastBorders: false,
  });
  assert.ok(snowDark.blurPx >= 20);
  assert.match(snowDark.edgeTopLeft, /^rgba\(218, 240, 255,/);
});

test('iOS spring motion curves and reduced-motion safeguards behave cleanly', () => {
  const sheetSpring = getMotionSpring(DEFAULT_MOTION_EFFECTS, 'sheet', false, 'liquid_glass');
  assert.equal('type' in sheetSpring && sheetSpring.type, 'spring');

  const activeBottom = getBottomLensMotion(
    { bounce: true, stretch: true, jiggle: false, ripple: false },
    false,
    true,
    2,
    false,
    'liquid_glass'
  );
  assert.ok(activeBottom.scaleX > 1);
  assert.ok(activeBottom.scaleY < 1);

  const springTab = getTabSwitchTransition(DEFAULT_MOTION_EFFECTS, false, 'liquid_glass');
  assert.equal('type' in springTab && springTab.type, 'spring');
  const reducedTab = getTabSwitchTransition(DEFAULT_MOTION_EFFECTS, true, 'liquid_glass');
  assert.equal(reducedTab.duration, 0.01);
});

test('shouldSuppressClickAfterDrag guards genuine stretch-drags without blocking taps', () => {
  assert.equal(LIQUID_DRAG_CLICK_SUPPRESS_PX, 14);
  assert.equal(shouldSuppressClickAfterDrag(0), false);
  assert.equal(shouldSuppressClickAfterDrag(8), false);
  assert.equal(shouldSuppressClickAfterDrag(14), false);
  assert.equal(shouldSuppressClickAfterDrag(14.5), true);
  assert.equal(shouldSuppressClickAfterDrag(48), true);
  assert.equal(shouldSuppressClickAfterDrag(Number.NaN), false);
  assert.equal(shouldSuppressClickAfterDrag(-20), false);
  assert.equal(shouldSuppressClickAfterDrag(10, 8), true);
});

test('computeSnowflakeCount scales gracefully and clamps across mobile and desktop viewports', () => {
  assert.equal(computeSnowflakeCount(320, 568), 76);
  assert.equal(computeSnowflakeCount(390, 844), 76);
  assert.equal(computeSnowflakeCount(1280, 800), 119);
  assert.equal(computeSnowflakeCount(2560, 1440), 148);
  assert.equal(computeSnowflakeCount(0, -100), 76);
});


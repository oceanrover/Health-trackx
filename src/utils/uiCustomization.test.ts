import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLOR_COMBINATION_PLATES,
  DEFAULT_COLOR_PLATE,
  DEFAULT_MOTION_EFFECTS,
  DEFAULT_SURFACE_EFFECT,
  detectMotionPreset,
  getBottomLensMotion,
  getInteractiveMotionProps,
  getMotionSpring,
  getPresetEffects,
  normalizeMotionEffects,
  resolveColorPlate,
  resolvePlateIdFromAccent,
  resolveSurfaceEffect,
} from './uiCustomization.ts';

test('resolveColorPlate returns requested plate or falls back to accent alias', () => {
  const explicit = resolveColorPlate('violet_rose', 'blue');
  assert.equal(explicit.id, 'violet_rose');
  assert.equal(explicit.primary, '#7C5CFF');
  assert.equal(explicit.secondary, '#EC4899');

  const fromLegacyAccent = resolveColorPlate(undefined, 'coral');
  assert.equal(fromLegacyAccent.id, 'sunset_coral');
  assert.equal(fromLegacyAccent.accentAlias, 'coral');

  const fallback = resolveColorPlate('unknown_plate', 'unknown_accent');
  assert.equal(fallback.id, DEFAULT_COLOR_PLATE);
});

test('every colour plate has distinct primary and secondary tones and valid hex colors', () => {
  for (const plate of COLOR_COMBINATION_PLATES) {
    assert.match(plate.primary, /^#[0-9A-Fa-f]{6}$/);
    assert.match(plate.secondary, /^#[0-9A-Fa-f]{6}$/);
    assert.notEqual(plate.primary.toLowerCase(), plate.secondary.toLowerCase());
  }
  assert.equal(resolvePlateIdFromAccent('green'), 'emerald_mint');
});

test('resolveSurfaceEffect validates pure_water, aqua_mirror, and falls back safely', () => {
  assert.equal(resolveSurfaceEffect('pure_water'), 'pure_water');
  assert.equal(resolveSurfaceEffect('aqua_mirror'), 'aqua_mirror');
  assert.equal(resolveSurfaceEffect('heavy_frost'), 'heavy_frost');
  assert.equal(resolveSurfaceEffect('crystal_clear'), 'crystal_clear');
  assert.equal(resolveSurfaceEffect('satin_matte'), 'satin_matte');
  assert.equal(resolveSurfaceEffect('glow_neon'), DEFAULT_SURFACE_EFFECT);
});

test('normalizeMotionEffects and detectMotionPreset handle ripple and custom flags', () => {
  assert.deepEqual(normalizeMotionEffects(undefined), DEFAULT_MOTION_EFFECTS);
  assert.deepEqual(normalizeMotionEffects({ bounce: false }), {
    bounce: false,
    stretch: true,
    jiggle: true,
    ripple: true,
  });

  assert.equal(detectMotionPreset({ bounce: true, stretch: true, jiggle: true, ripple: true }), 'playful');
  assert.equal(detectMotionPreset({ bounce: true, stretch: false, jiggle: false, ripple: true }), 'bouncy');
  assert.equal(detectMotionPreset({ bounce: false, stretch: true, jiggle: false, ripple: true }), 'stretch');
  assert.equal(detectMotionPreset({ bounce: false, stretch: false, jiggle: true, ripple: false }), 'jiggle');
  assert.equal(detectMotionPreset({ bounce: false, stretch: false, jiggle: false, ripple: false }), 'crisp');
  assert.equal(detectMotionPreset({ bounce: true, stretch: true, jiggle: false, ripple: false }), 'custom');

  assert.deepEqual(getPresetEffects('stretch'), {
    bounce: false,
    stretch: true,
    jiggle: false,
    ripple: true,
  });
});

test('getMotionSpring, getBottomLensMotion, and getInteractiveMotionProps compute fluid stretch physics', () => {
  const bouncySpring = getMotionSpring({ bounce: true, stretch: false, jiggle: false, ripple: false });
  assert.equal(bouncySpring.type, 'spring');
  assert.ok((bouncySpring.damping ?? 99) < 22);

  const crispSpring = getMotionSpring({ bounce: false, stretch: false, jiggle: false, ripple: false });
  assert.equal('duration' in crispSpring, true);

  const lensSwitch = getBottomLensMotion(DEFAULT_MOTION_EFFECTS, false, true, 3);
  assert.ok(lensSwitch.scaleX > 1.2);
  assert.ok(lensSwitch.scaleY < 0.86);

  const fullProps = getInteractiveMotionProps(DEFAULT_MOTION_EFFECTS, 'button');
  assert.ok(fullProps.whileTap.scaleX > 1);
  assert.ok(fullProps.whileTap.scaleY < 1);
  assert.notEqual(fullProps.whileTap.rotate, 0);
});

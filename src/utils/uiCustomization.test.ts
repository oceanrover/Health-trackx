import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLOR_COMBINATION_PLATES,
  DEFAULT_COLOR_PLATE,
  DEFAULT_MOTION_EFFECTS,
  DEFAULT_SURFACE_EFFECT,
  detectMotionPreset,
  getBottomLensMotion,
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

test('normalizeMotionEffects disables touch jiggle/ripple and preserves smooth presets', () => {
  assert.deepEqual(normalizeMotionEffects(undefined), DEFAULT_MOTION_EFFECTS);
  assert.deepEqual(
    normalizeMotionEffects({ bounce: true, stretch: true, jiggle: true, ripple: true }),
    {
      bounce: true,
      stretch: true,
      jiggle: false,
      ripple: false,
    }
  );

  assert.equal(
    detectMotionPreset({ bounce: true, stretch: false, jiggle: false, ripple: false }),
    'fluid'
  );
  assert.equal(
    detectMotionPreset({ bounce: true, stretch: true, jiggle: false, ripple: false }),
    'bouncy'
  );
  assert.equal(
    detectMotionPreset({ bounce: false, stretch: false, jiggle: false, ripple: false }),
    'crisp'
  );

  assert.deepEqual(getPresetEffects('bouncy'), {
    bounce: true,
    stretch: true,
    jiggle: false,
    ripple: false,
  });
});

test('getMotionSpring and getBottomLensMotion compute smooth dock glide physics', () => {
  const fluidSpring = getMotionSpring({ bounce: true, stretch: false, jiggle: false, ripple: false });
  assert.equal(fluidSpring.type, 'spring');

  const crispSpring = getMotionSpring({ bounce: false, stretch: false, jiggle: false, ripple: false });
  assert.equal('duration' in crispSpring, true);

  const lensSwitch = getBottomLensMotion(
    { bounce: true, stretch: true, jiggle: false, ripple: false },
    false,
    true,
    3
  );
  assert.ok(lensSwitch.scaleX > 1.12);
  assert.ok(lensSwitch.scaleY < 1);
});

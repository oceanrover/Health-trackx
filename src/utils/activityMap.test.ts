import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendRoutePoint,
  classifyMapsConsoleError,
  computeRouteBounds,
  formatCoordinateReadout,
  getMapColorScheme,
  getWorkoutAccentHex,
  isConfiguredMapsApiKey,
  isLiveMapGpsWorkout,
  isValidCoordinate,
  shouldShowActivityRouteMap,
} from './activityMap';

test('isValidCoordinate rejects out-of-range and non-finite coordinates', () => {
  assert.equal(isValidCoordinate({ lat: 37.42, lng: -122.08 }), true);
  assert.equal(isValidCoordinate({ lat: 91, lng: 0 }), false);
  assert.equal(isValidCoordinate({ lat: 0, lng: -181 }), false);
  assert.equal(isValidCoordinate({ lat: Number.NaN, lng: 0 }), false);
  assert.equal(isValidCoordinate(null), false);
});

test('appendRoutePoint records initial point, filters micro-jitter, and appends real movement', () => {
  const first = appendRoutePoint(undefined, { lat: 37.422, lng: -122.084, timestampMs: 1 });
  assert.equal(first.length, 1);

  // Jitter ~1m away should be filtered out
  const jitter = appendRoutePoint(first, { lat: 37.422005, lng: -122.084005, timestampMs: 2 });
  assert.equal(jitter.length, 1);

  // Real step ~50m north should be appended
  const moved = appendRoutePoint(jitter, { lat: 37.4225, lng: -122.084, timestampMs: 3 });
  assert.equal(moved.length, 2);
});

test('computeRouteBounds returns accurate bounding box and center', () => {
  assert.equal(computeRouteBounds([]), null);
  const bounds = computeRouteBounds([
    { lat: 37.40, lng: -122.10 },
    { lat: 37.44, lng: -122.06 },
  ]);
  assert.ok(bounds);
  assert.equal(bounds.north, 37.44);
  assert.equal(bounds.south, 37.40);
  assert.equal(bounds.east, -122.06);
  assert.equal(bounds.west, -122.10);
  assert.ok(Math.abs(bounds.center.lat - 37.42) < 1e-6);
  assert.ok(Math.abs(bounds.center.lng - -122.08) < 1e-6);
});

test('formatCoordinateReadout formats hemispheres cleanly', () => {
  assert.equal(formatCoordinateReadout(null), '-- · --');
  assert.equal(
    formatCoordinateReadout({ lat: 37.4221, lng: -122.0841 }),
    '37.4221° N, 122.0841° W'
  );
  assert.equal(
    formatCoordinateReadout({ lat: -33.8688, lng: 151.2093 }),
    '33.8688° S, 151.2093° E'
  );
});

test('getWorkoutAccentHex and getMapColorScheme map workout types and themes accurately', () => {
  assert.equal(getWorkoutAccentHex('walk'), '#30D158');
  assert.equal(getWorkoutAccentHex('run'), '#FF375F');
  assert.equal(getWorkoutAccentHex('cycle'), '#0A84FF');
  assert.equal(getMapColorScheme('light'), 'LIGHT');
  assert.equal(getMapColorScheme('dark'), 'DARK');
  assert.equal(getMapColorScheme('amoled'), 'DARK');
});

test('isLiveMapGpsWorkout and shouldShowActivityRouteMap restrict live map GPS tracking to walk and run', () => {
  assert.equal(isLiveMapGpsWorkout('walk'), true);
  assert.equal(isLiveMapGpsWorkout('run'), true);
  assert.equal(isLiveMapGpsWorkout('cycle'), false);
  assert.equal(isLiveMapGpsWorkout('gym'), false);
  assert.equal(isLiveMapGpsWorkout('yoga'), false);

  assert.equal(shouldShowActivityRouteMap({ active: true, activityType: 'walk' }, null), true);
  assert.equal(shouldShowActivityRouteMap({ active: true, activityType: 'run' }, null), true);
  assert.equal(shouldShowActivityRouteMap({ active: true, activityType: 'cycle' }, null), false);
  assert.equal(shouldShowActivityRouteMap({ active: true, activityType: 'gym' }, null), false);
  assert.equal(shouldShowActivityRouteMap({ active: true, activityType: 'yoga' }, null), false);

  assert.equal(shouldShowActivityRouteMap(null, null), false);
  assert.equal(
    shouldShowActivityRouteMap(null, { type: 'walk', routePoints: [{ lat: 37.42, lng: -122.08 }] }),
    true
  );
  assert.equal(
    shouldShowActivityRouteMap(null, { type: 'cycle', routePoints: [{ lat: 37.42, lng: -122.08 }] }),
    false
  );
  assert.equal(
    shouldShowActivityRouteMap(null, { type: 'run', routePoints: [] }),
    false
  );
});

test('isConfiguredMapsApiKey rejects empty and placeholder keys while accepting real key shapes', () => {
  assert.equal(isConfiguredMapsApiKey(''), false);
  assert.equal(isConfiguredMapsApiKey('   '), false);
  assert.equal(isConfiguredMapsApiKey('MY_GOOGLE_MAPS_API_KEY'), false);
  assert.equal(isConfiguredMapsApiKey('YOUR_API_KEY'), false);
  assert.equal(isConfiguredMapsApiKey('AIzaSyTestExampleKey1234567890'), true);
});

test('classifyMapsConsoleError categorizes Google Maps JavaScript API errors cleanly', () => {
  assert.equal(classifyMapsConsoleError('Google Maps JavaScript API error: OverQuotaMapError'), 'quota');
  assert.equal(classifyMapsConsoleError('Google Maps JavaScript API error: RefererNotAllowedMapError'), 'referer');
  assert.equal(classifyMapsConsoleError('Google Maps JavaScript API error: ApiNotActivatedMapError'), 'api_disabled');
  assert.equal(classifyMapsConsoleError('Google Maps JavaScript API error: InvalidKeyMapError'), 'invalid_key');
  assert.equal(classifyMapsConsoleError('Google Maps JavaScript API error: BillingNotEnabledMapError'), 'billing');
  assert.equal(classifyMapsConsoleError('Unrelated console message'), null);
});


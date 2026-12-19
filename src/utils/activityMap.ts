import type { ResolvedThemeMode, RouteCoordinate, WorkoutType } from '../types/health';

export const DEFAULT_MAP_CENTER: RouteCoordinate = {
  lat: 37.4220656,
  lng: -122.0840897,
};

export const MAX_ROUTE_POINTS = 1500;
export const MIN_ROUTE_STEP_KM = 0.004; // 4 meters

function computeHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isValidCoordinate(coord: RouteCoordinate | null | undefined): coord is RouteCoordinate {
  if (!coord) return false;
  return (
    Number.isFinite(coord.lat) &&
    Number.isFinite(coord.lng) &&
    coord.lat >= -90 &&
    coord.lat <= 90 &&
    coord.lng >= -180 &&
    coord.lng <= 180
  );
}

export function appendRoutePoint(
  existing: RouteCoordinate[] | undefined,
  nextPoint: RouteCoordinate,
  minStepKm: number = MIN_ROUTE_STEP_KM
): RouteCoordinate[] {
  const list = Array.isArray(existing) ? existing : [];
  if (!isValidCoordinate(nextPoint)) return list;

  if (list.length === 0) {
    return [{ lat: nextPoint.lat, lng: nextPoint.lng, timestampMs: nextPoint.timestampMs }];
  }

  const last = list[list.length - 1];
  const distKm = computeHaversineKm(last.lat, last.lng, nextPoint.lat, nextPoint.lng);
  if (distKm < minStepKm) {
    return list;
  }

  const updated = [
    ...list,
    { lat: nextPoint.lat, lng: nextPoint.lng, timestampMs: nextPoint.timestampMs },
  ];
  if (updated.length > MAX_ROUTE_POINTS) {
    return updated.slice(updated.length - MAX_ROUTE_POINTS);
  }
  return updated;
}

export interface RouteBoundsResult {
  north: number;
  south: number;
  east: number;
  west: number;
  center: RouteCoordinate;
}

export function computeRouteBounds(points: RouteCoordinate[]): RouteBoundsResult | null {
  const valid = points.filter(isValidCoordinate);
  if (valid.length === 0) return null;

  let north = -90;
  let south = 90;
  let east = -180;
  let west = 180;

  for (const pt of valid) {
    if (pt.lat > north) north = pt.lat;
    if (pt.lat < south) south = pt.lat;
    if (pt.lng > east) east = pt.lng;
    if (pt.lng < west) west = pt.lng;
  }

  return {
    north,
    south,
    east,
    west,
    center: {
      lat: (north + south) / 2,
      lng: (east + west) / 2,
    },
  };
}

export function formatCoordinateReadout(coord: RouteCoordinate | null | undefined): string {
  if (!isValidCoordinate(coord)) return '-- · --';
  const latHem = coord.lat >= 0 ? 'N' : 'S';
  const lngHem = coord.lng >= 0 ? 'E' : 'W';
  return `${Math.abs(coord.lat).toFixed(4)}° ${latHem}, ${Math.abs(coord.lng).toFixed(4)}° ${lngHem}`;
}

export function getWorkoutAccentHex(type: WorkoutType): string {
  switch (type) {
    case 'walk':
      return '#30D158';
    case 'run':
      return '#FF375F';
    case 'cycle':
      return '#0A84FF';
    case 'gym':
      return '#FF9F0A';
    case 'yoga':
      return '#A78BFA';
  }
}

export function getMapColorScheme(effectiveTheme: ResolvedThemeMode): 'LIGHT' | 'DARK' {
  return effectiveTheme === 'light' ? 'LIGHT' : 'DARK';
}

export function isLiveMapGpsWorkout(type: WorkoutType | null | undefined): boolean {
  return type === 'walk' || type === 'run';
}

export function shouldShowActivityRouteMap(
  liveWorkout: { active: boolean; activityType: WorkoutType } | null | undefined,
  expandedWorkout: { type: WorkoutType; routePoints?: RouteCoordinate[] } | null | undefined
): boolean {
  if (liveWorkout?.active) {
    return isLiveMapGpsWorkout(liveWorkout.activityType);
  }
  if (expandedWorkout && isLiveMapGpsWorkout(expandedWorkout.type)) {
    return Array.isArray(expandedWorkout.routePoints) && expandedWorkout.routePoints.length > 0;
  }
  return false;
}

const PLACEHOLDER_API_KEYS = new Set([
  'MY_GOOGLE_MAPS_API_KEY',
  'YOUR_GOOGLE_MAPS_API_KEY',
  'YOUR_API_KEY',
  'GOOGLE_MAPS_API_KEY',
  'REPLACE_ME',
  'PLACEHOLDER',
]);

export function isConfiguredMapsApiKey(rawKey: string | null | undefined): boolean {
  const trimmed = (rawKey ?? '').trim();
  if (!trimmed) return false;
  if (PLACEHOLDER_API_KEYS.has(trimmed.toUpperCase())) return false;
  if (/^your[_-]|^my[_-]|^example[_-]/i.test(trimmed)) return false;
  return trimmed.length >= 16;
}

export type MapsErrorCategory =
  | 'quota'
  | 'billing'
  | 'referer'
  | 'api_disabled'
  | 'invalid_key'
  | 'auth';

export function classifyMapsConsoleError(message: string): MapsErrorCategory | null {
  if (!message) return null;
  if (
    message.includes('OverQuotaMapError') ||
    message.includes('QuotaExceededError')
  ) {
    return 'quota';
  }
  if (message.includes('BillingNotEnabledMapError')) {
    return 'billing';
  }
  if (message.includes('RefererNotAllowedMapError')) {
    return 'referer';
  }
  if (
    message.includes('ApiNotActivatedMapError') ||
    message.includes('ApiTargetBlockedMapError')
  ) {
    return 'api_disabled';
  }
  if (
    message.includes('InvalidKeyMapError') ||
    message.includes('ExpiredKeyMapError') ||
    message.includes('MissingKeyMapError')
  ) {
    return 'invalid_key';
  }
  return null;
}


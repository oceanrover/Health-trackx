import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  Map as GoogleMap,
  Polyline,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { getCurrentGpsPosition } from '../services/sensors/sensorBridge';
import type {
  LiveWorkoutSession,
  ResolvedThemeMode,
  RouteCoordinate,
  UnitPreferences,
  WorkoutEntry,
} from '../types/health';
import {
  DEFAULT_MAP_CENTER,
  type MapsErrorCategory,
  computeRouteBounds,
  formatCoordinateReadout,
  getMapColorScheme,
  getWorkoutAccentHex,
  isConfiguredMapsApiKey,
  isLiveMapGpsWorkout,
  isValidCoordinate,
} from '../utils/activityMap';
import { formatDistance } from '../utils/healthMath';

interface ActivityRouteMapProps {
  effectiveTheme: ResolvedThemeMode;
  liveWorkout: LiveWorkoutSession | null;
  selectedWorkout: WorkoutEntry | null;
  distanceUnit: UnitPreferences['distance'];
  reduceMotion: boolean;
  gpsReady: boolean;
}

type MapSurfaceMode = 'roadmap' | 'terrain' | 'hybrid';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
const HAS_VALID_MAPS_KEY = isConfiguredMapsApiKey(MAPS_API_KEY);
const MAPS_LIBRARIES: ('maps' | 'marker' | 'geometry')[] = ['maps', 'marker', 'geometry'];

const MAP_MODE_OPTIONS: { id: MapSurfaceMode; label: string }[] = [
  { id: 'roadmap', label: 'Map' },
  { id: 'terrain', label: 'Terrain' },
  { id: 'hybrid', label: 'Hybrid' },
];

interface ViewportControllerProps {
  routeKey: string;
  fitNonce: number;
  points: RouteCoordinate[];
  focusPoint: RouteCoordinate | null;
}

function MapViewportController({
  routeKey,
  fitNonce,
  points,
  focusPoint,
}: ViewportControllerProps) {
  const map = useMap('activity-route-map');
  const pointsRef = useRef<RouteCoordinate[]>(points);
  const focusRef = useRef<RouteCoordinate | null>(focusPoint);

  pointsRef.current = points;
  focusRef.current = focusPoint;

  useEffect(() => {
    if (!map) return;

    const currentPoints = pointsRef.current;
    const currentFocus = focusRef.current;

    if (currentPoints.length >= 2) {
      const bounds = computeRouteBounds(currentPoints);
      if (bounds) {
        map.fitBounds(
          {
            north: bounds.north,
            south: bounds.south,
            east: bounds.east,
            west: bounds.west,
          },
          { top: 88, right: 40, bottom: 72, left: 40 }
        );
        return;
      }
    }

    if (isValidCoordinate(currentFocus)) {
      map.panTo({ lat: currentFocus.lat, lng: currentFocus.lng });
      if ((map.getZoom() ?? 14) < 15) {
        map.setZoom(16);
      }
    }
  }, [map, routeKey, fitNonce]);

  return null;
}

interface InnerMapCanvasProps extends ActivityRouteMapProps {
  mapTypeId: MapSurfaceMode;
  onMapTypeChange: (mode: MapSurfaceMode) => void;
  authFailure: { category: MapsErrorCategory; origin?: string } | null;
  onRetryMap: () => void;
}

function getAuthFailureMessage(
  authFailure: { category: MapsErrorCategory; origin?: string } | null
): { title: string; detail: string } {
  if (!authFailure) {
    return {
      title: 'Map temporarily unavailable',
      detail:
        'Check your Google Maps API key restrictions, enabled APIs, or billing/quota to resume interactive map rendering. Your GPS workout metrics still record locally.',
    };
  }
  switch (authFailure.category) {
    case 'referer':
      return {
        title: 'Origin not authorized for Maps key',
        detail: authFailure.origin
          ? `Authorize ${authFailure.origin}/* under HTTP referrer restrictions for your Google Maps API key, or retry after updating Cloud Console.`
          : 'Add this app origin under HTTP referrer restrictions for your Google Maps API key.',
      };
    case 'api_disabled':
      return {
        title: 'Maps JavaScript API not enabled',
        detail:
          'Enable the Maps JavaScript API on your Google Cloud project for this API key. Local GPS workout metrics continue recording normally.',
      };
    case 'invalid_key':
      return {
        title: 'Invalid or expired Maps API key',
        detail:
          'Verify VITE_GOOGLE_MAPS_API_KEY in your build environment is valid and unrestricted for this build.',
      };
    case 'quota':
    case 'billing':
      return {
        title: 'Google Maps billing or quota reached',
        detail:
          'Check Google Cloud billing status and Maps JavaScript API quota limits. Local GPS distance tracking continues normally.',
      };
    default:
      return {
        title: 'Google Maps authentication failed',
        detail:
          'Ensure Maps JavaScript API is enabled, billing is active, and this origin is permitted on your key.',
      };
  }
}

function ActivityMapCanvas({
  effectiveTheme,
  liveWorkout,
  selectedWorkout,
  distanceUnit,
  reduceMotion,
  gpsReady,
  mapTypeId,
  onMapTypeChange,
  authFailure,
  onRetryMap,
}: InnerMapCanvasProps) {
  const apiStatus = useApiLoadingStatus();
  const [locatedPoint, setLocatedPoint] = useState<RouteCoordinate | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [fitNonce, setFitNonce] = useState(0);

  const isLight = effectiveTheme === 'light';
  const colorScheme =
    getMapColorScheme(effectiveTheme) === 'LIGHT'
      ? ColorScheme.LIGHT
      : ColorScheme.DARK;

  const isLiveGpsWorkout =
    Boolean(liveWorkout?.active) && isLiveMapGpsWorkout(liveWorkout?.activityType);

  useEffect(() => {
    if (!isLiveGpsWorkout || liveWorkout?.paused) return;
    if (liveWorkout?.currentGpsPosition || (liveWorkout?.routePoints?.length ?? 0) > 0) {
      return;
    }
    let cancelled = false;
    void getCurrentGpsPosition().then((pos) => {
      if (!cancelled && pos && isValidCoordinate(pos)) {
        setLocatedPoint(pos);
        setFitNonce((n) => n + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    isLiveGpsWorkout,
    liveWorkout?.paused,
    liveWorkout?.currentGpsPosition,
    liveWorkout?.routePoints?.length,
  ]);

  const activePoints = useMemo<RouteCoordinate[]>(() => {
    if (isLiveGpsWorkout && liveWorkout?.routePoints && liveWorkout.routePoints.length > 0) {
      return liveWorkout.routePoints.filter(isValidCoordinate);
    }
    if (selectedWorkout?.routePoints && selectedWorkout.routePoints.length > 0) {
      return selectedWorkout.routePoints.filter(isValidCoordinate);
    }
    return [];
  }, [isLiveGpsWorkout, liveWorkout?.routePoints, selectedWorkout?.routePoints]);

  const polylinePath = useMemo(
    () => activePoints.map((pt) => ({ lat: pt.lat, lng: pt.lng })),
    [activePoints]
  );

  const livePosition = isValidCoordinate(liveWorkout?.currentGpsPosition)
    ? liveWorkout!.currentGpsPosition!
    : null;

  const focusPoint = useMemo<RouteCoordinate | null>(() => {
    if (livePosition) return livePosition;
    if (activePoints.length > 0) return activePoints[activePoints.length - 1];
    if (isValidCoordinate(locatedPoint)) return locatedPoint;
    return null;
  }, [livePosition, activePoints, locatedPoint]);

  const accentHex = useMemo(() => {
    if (isLiveGpsWorkout && liveWorkout) {
      return getWorkoutAccentHex(liveWorkout.activityType);
    }
    if (selectedWorkout) {
      return getWorkoutAccentHex(selectedWorkout.type);
    }
    return '#0A84FF';
  }, [isLiveGpsWorkout, liveWorkout, selectedWorkout]);

  const routeKey = useMemo(() => {
    const start = activePoints[0];
    const end = activePoints[activePoints.length - 1];
    return `${selectedWorkout?.id ?? (isLiveGpsWorkout ? 'live' : 'idle')}:${activePoints.length}:${
      start ? `${start.lat.toFixed(4)},${start.lng.toFixed(4)}` : 'none'
    }:${end ? `${end.lat.toFixed(4)},${end.lng.toFixed(4)}` : 'none'}`;
  }, [activePoints, isLiveGpsWorkout, selectedWorkout?.id]);

  const handleLocateMe = useCallback(async () => {
    if (locating) return;
    setLocating(true);
    setLocateError(null);
    try {
      const pos = await getCurrentGpsPosition();
      if (pos && isValidCoordinate(pos)) {
        setLocatedPoint(pos);
        setFitNonce((n) => n + 1);
      } else {
        setLocateError('Enable location permission to center on your position.');
      }
    } finally {
      setLocating(false);
    }
  }, [locating]);

  const handleFitRoute = useCallback(() => {
    setFitNonce((n) => n + 1);
  }, []);

  const hasAuthOrLoadError =
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE ||
    authFailure !== null;

  const failureCopy = hasAuthOrLoadError ? getAuthFailureMessage(authFailure) : null;

  const floatingPillClass = isLight
    ? 'bg-white/82 text-slate-900 border border-slate-900/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_24px_-12px_rgba(15,23,42,0.35)]'
    : 'bg-[#0D1424]/80 text-slate-50 border border-white/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_28px_-12px_rgba(2,6,23,0.78)]';

  const liveActivityLabel =
    liveWorkout?.activityType === 'run' ? 'Run' : 'Walk';

  const statusLabel = isLiveGpsWorkout
    ? liveWorkout?.paused
      ? `Paused ${liveActivityLabel} GPS`
      : `Live ${liveActivityLabel} GPS Track`
    : selectedWorkout && activePoints.length > 0
    ? `${selectedWorkout.title} Route`
    : 'Outdoor Route Map';

  const telemetryText = isLiveGpsWorkout
    ? `${formatDistance(liveWorkout?.distanceKm ?? 0, distanceUnit)} · ${activePoints.length} pts`
    : selectedWorkout && activePoints.length > 0
    ? `${
        typeof selectedWorkout.distanceKm === 'number'
          ? formatDistance(selectedWorkout.distanceKm, distanceUnit)
          : `${selectedWorkout.durationMin}m`
      } · ${activePoints.length} pts`
    : locateError
    ? locateError
    : gpsReady
    ? 'Tap Locate or start a GPS workout to trace your route'
    : 'Location permission prompt ready on first GPS session';

  return (
    <section
      aria-label="Interactive activity route map"
      className="ios-glass-card overflow-hidden"
      style={{ padding: '14px' }}
    >
      <div className="flex items-center justify-between gap-2 mb-3 px-1">
        <div>
          <span className="ios-micro-label oneui-text-secondary block">
            GPS Spatial View
          </span>
          <h2 className="text-[16px] font-bold oneui-text-primary leading-tight mt-0.5">
            {statusLabel}
          </h2>
        </div>

        <span className="text-[11px] font-medium oneui-text-secondary tabular-nums text-right">
          {focusPoint ? formatCoordinateReadout(focusPoint) : 'Google Maps'}
        </span>
      </div>

      <div
        className="relative w-full h-[290px] sm:h-[340px] rounded-[20px] overflow-hidden border"
        style={{
          borderColor: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.16)',
          boxShadow: isLight
            ? 'inset 0 1px 0 rgba(255,255,255,0.75)'
            : 'inset 0 1px 0 rgba(255,255,255,0.2)',
        }}
      >
        {hasAuthOrLoadError && failureCopy ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center oneui-subsurface">
            <span className="material-symbols-rounded text-[30px] text-[#FF9F0A] mb-2">
              map
            </span>
            <p className="text-[14px] font-semibold oneui-text-primary">
              {failureCopy.title}
            </p>
            <p className="text-[12px] oneui-text-secondary mt-1 max-w-xs leading-relaxed">
              {failureCopy.detail}
            </p>
            <button
              type="button"
              onClick={onRetryMap}
              className="pebble-spring mt-3 min-h-[34px] px-4 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary border border-white/15"
            >
              Retry Map
            </button>
          </div>
        ) : (
          <GoogleMap
            key={`gmap-${colorScheme}`}
            id="activity-route-map"
            mapId="DEMO_MAP_ID"
            style={{ width: '100%', height: '100%', position: 'relative' }}
            colorScheme={colorScheme}
            mapTypeId={mapTypeId}
            defaultCenter={focusPoint ?? DEFAULT_MAP_CENTER}
            defaultZoom={focusPoint ? 15 : 13}
            gestureHandling="greedy"
            disableDefaultUI={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          >
            <MapViewportController
              routeKey={routeKey}
              fitNonce={fitNonce}
              points={activePoints}
              focusPoint={focusPoint}
            />

            {polylinePath.length >= 2 && (
              <>
                <Polyline
                  path={polylinePath}
                  strokeColor="#FFFFFF"
                  strokeWeight={8}
                  strokeOpacity={isLight ? 0.55 : 0.28}
                  geodesic={true}
                />
                <Polyline
                  path={polylinePath}
                  strokeColor={accentHex}
                  strokeWeight={4.5}
                  strokeOpacity={0.96}
                  geodesic={true}
                />
              </>
            )}

            {activePoints.length >= 1 && (
              <AdvancedMarker
                position={{ lat: activePoints[0].lat, lng: activePoints[0].lng }}
                title="Workout Start"
              >
                <div
                  className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-md"
                  style={{ backgroundColor: '#30D158' }}
                />
              </AdvancedMarker>
            )}

            {focusPoint && (
              <AdvancedMarker
                position={{ lat: focusPoint.lat, lng: focusPoint.lng }}
                title={isLiveGpsWorkout ? 'Current Position' : 'Route Marker'}
              >
                <div className="relative flex items-center justify-center w-6 h-6">
                  {!reduceMotion && (
                    <span
                      className="absolute inset-0 rounded-full opacity-40 animate-ping"
                      style={{ backgroundColor: accentHex }}
                    />
                  )}
                  <span
                    className="relative w-4 h-4 rounded-full border-2 border-white shadow-lg"
                    style={{ backgroundColor: accentHex }}
                  />
                </div>
              </AdvancedMarker>
            )}
          </GoogleMap>
        )}

        {/* Top Specular Refraction Rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[20px]"
          style={{
            boxShadow: isLight
              ? 'inset 0 1px 0 rgba(255,255,255,0.65)'
              : 'inset 0 1px 0 rgba(255,255,255,0.24)',
          }}
        />

        {/* Floating Liquid Glass Top HUD */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 z-10 flex items-center justify-between gap-1.5 sm:gap-2 flex-wrap">
          <div
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 backdrop-blur-md ${floatingPillClass}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isLiveGpsWorkout && !liveWorkout?.paused && !reduceMotion
                  ? 'animate-pulse'
                  : ''
              }`}
              style={{
                backgroundColor: isLiveGpsWorkout
                  ? liveWorkout?.paused
                    ? '#FF9F0A'
                    : '#30D158'
                  : accentHex,
              }}
            />
            <span className="text-[10px] sm:text-[11px] font-semibold tracking-tight whitespace-nowrap">
              {isLiveGpsWorkout
                ? liveWorkout?.gpsActive
                  ? 'GPS Signal Locked'
                  : 'Waiting for Fix'
                : selectedWorkout
                ? 'Route Replay'
                : 'Ready'}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <div
              className={`inline-flex items-center rounded-full p-0.5 backdrop-blur-md ${floatingPillClass}`}
              role="group"
              aria-label="Map surface style"
            >
              {MAP_MODE_OPTIONS.map((opt) => {
                const active = mapTypeId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onMapTypeChange(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[26px] sm:min-h-[28px] px-2 sm:px-2.5 rounded-full text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'text-white shadow-sm'
                        : isLight
                        ? 'text-slate-700 hover:text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    style={
                      active
                        ? { backgroundColor: accentHex }
                        : undefined
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              aria-label="Locate my position"
              title="Center map on current location"
              className={`pebble-spring w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-95 ${floatingPillClass}`}
            >
              <span
                className={`material-symbols-rounded text-[17px] ${
                  locating ? 'animate-spin' : ''
                }`}
              >
                {locating ? 'progress_activity' : 'my_location'}
              </span>
            </button>

            {(activePoints.length >= 2 || focusPoint !== null) && (
              <button
                type="button"
                onClick={handleFitRoute}
                aria-label="Fit route to map view"
                title="Fit route to view"
                className={`pebble-spring w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-95 ${floatingPillClass}`}
              >
                <span className="material-symbols-rounded text-[17px]">
                  fit_screen
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Floating Liquid Glass Bottom Telemetry Strip (clears bottom Google watermark & Terms links) */}
        <div className="pointer-events-none absolute bottom-8 left-3 right-3 z-10 flex justify-between items-end gap-2">
          <div
            className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 backdrop-blur-md max-w-full ${floatingPillClass}`}
          >
            <span
              className="material-symbols-rounded text-[15px] shrink-0"
              style={{ color: accentHex }}
            >
              route
            </span>
            <span className="text-[11px] font-medium tabular-nums truncate">
              {telemetryText}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ActivityRouteMap(props: ActivityRouteMapProps) {
  const [mapTypeId, setMapTypeId] = useState<MapSurfaceMode>('roadmap');
  const [providerError, setProviderError] = useState(false);
  const [authFailure, setAuthFailure] = useState<{
    category: MapsErrorCategory;
    origin?: string;
  } | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const handleProviderError = useCallback(() => {
    setProviderError(true);
  }, []);

  const handleRetryMap = useCallback(() => {
    setProviderError(false);
    setAuthFailure(null);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const onAuthFailure = (event: Event) => {
      const detail = (
        event as CustomEvent<{ category?: MapsErrorCategory; origin?: string }>
      ).detail;
      setAuthFailure({
        category: detail?.category ?? 'auth',
        origin: detail?.origin,
      });
    };
    const onQuotaExceeded = (event: Event) => {
      const detail = (event as CustomEvent<{ category?: MapsErrorCategory }>).detail;
      setAuthFailure({
        category: detail?.category ?? 'quota',
      });
    };

    window.addEventListener('gmp-auth-failure', onAuthFailure);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-auth-failure', onAuthFailure);
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  if (!HAS_VALID_MAPS_KEY) {
    return (
      <section
        aria-label="Interactive activity route map"
        className="ios-glass-card"
        style={{ padding: 'var(--card-padding)' }}
      >
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-[14px] oneui-subsurface flex items-center justify-center shrink-0">
            <span className="material-symbols-rounded text-[20px] text-[#FF9F0A]">
              map
            </span>
          </span>
          <div>
            <p className="text-[14px] font-bold oneui-text-primary">
              Google Maps Route View
            </p>
            <p className="text-[12px] oneui-text-secondary mt-0.5">
              Set a valid <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> in your build environment to display your interactive Liquid Glass route map.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (providerError) {
    return (
      <section
        aria-label="Interactive activity route map"
        className="ios-glass-card"
        style={{ padding: 'var(--card-padding)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[14px] font-bold oneui-text-primary">
              Unable to initialize map
            </p>
            <p className="text-[12px] oneui-text-secondary mt-0.5">
              Maps script failed to load. Local GPS distance tracking continues normally.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRetryMap}
            className="pebble-spring min-h-[36px] px-3.5 rounded-full oneui-subsurface text-[12px] font-semibold oneui-text-primary"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  return (
    <APIProvider
      key={`gmp-provider-${retryNonce}`}
      apiKey={MAPS_API_KEY}
      libraries={MAPS_LIBRARIES}
      language="en"
      onError={handleProviderError}
    >
      <ActivityMapCanvas
        {...props}
        mapTypeId={mapTypeId}
        onMapTypeChange={setMapTypeId}
        authFailure={authFailure}
        onRetryMap={handleRetryMap}
      />
    </APIProvider>
  );
}

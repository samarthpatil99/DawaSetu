export type TravelMode = 'DRIVING' | 'WALKING' | 'TRANSIT';

export type RouteCalculationStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'unavailable'
  | 'error';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface TransitStepDetails {
  lineName: string;
  lineShortName: string | null;
  vehicleType: string;
  vehicleLabel: string;
  lineColorHex: string | null;
  agencyName: string | null;
  departureStopName: string;
  departureStopLocation: LatLngPoint;
  arrivalStopName: string;
  arrivalStopLocation: LatLngPoint;
  headsign: string | null;
  stopCount: number | null;
  departureTimeIso: string | null;
  arrivalTimeIso: string | null;
}

export interface NormalizedRouteSegment {
  id: string;
  segmentMode: 'DRIVING' | 'WALKING' | 'TRANSIT';
  distanceMeters: number;
  durationMillis: number;
  path: LatLngPoint[];
  instructions: string | null;
  transitDetails: TransitStepDetails | null;
}

export interface TransitJourneySummary {
  boardingStopName: string;
  boardingStopLocation: LatLngPoint;
  alightingStopName: string;
  alightingStopLocation: LatLngPoint;
  primaryLineLabel: string;
  primaryVehicleLabel: string;
  headsign: string | null;
  totalStopCount: number;
  transferCount: number;
  walkingAccessMeters: number;
  walkingEgressMeters: number;
  totalWalkingMeters: number;
  transitSteps: TransitStepDetails[];
}

export interface NormalizedRouteResult {
  status: RouteCalculationStatus;
  travelMode: TravelMode;
  origin: LatLngPoint;
  destination: LatLngPoint;
  distanceMeters: number | null;
  durationMillis: number | null;
  formattedDistance: string | null;
  formattedDuration: string | null;
  overviewPath: LatLngPoint[];
  segments: NormalizedRouteSegment[];
  transitSummary: TransitJourneySummary | null;
  isWalkOnlyTransit: boolean;
  unverifiedStraightLineMeters: number;
  errorMessage: string | null;
  calculatedAt: number;
}

export interface ComputeRoutesRequestPayload {
  origin: LatLngPoint;
  destination: LatLngPoint;
  travelMode: TravelMode;
  fields: string[];
}

export interface SvgPoint {
  x: number;
  y: number;
}

export interface SvgProjectedSegment {
  id: string;
  segmentMode: 'DRIVING' | 'WALKING' | 'TRANSIT';
  svgPathD: string;
  strokeColor: string;
  strokeDasharray?: string;
  transitDetails: TransitStepDetails | null;
}

export interface SvgProjectedStop {
  id: string;
  label: string;
  role: 'boarding' | 'alighting';
  lineLabel: string;
  point: SvgPoint;
  location: LatLngPoint;
}

export interface SvgProjectedRoute {
  originPoint: SvgPoint;
  destinationPoint: SvgPoint;
  midpoint: SvgPoint;
  segments: SvgProjectedSegment[];
  transitStops: SvgProjectedStop[];
  fallbackConnectorD: string;
  projectPoint: (pt: LatLngPoint) => SvgPoint;
}

export const DRIVING_WALKING_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const TRANSIT_CACHE_TTL_MS = 60 * 1000; // 60 seconds
const MAX_CACHE_ENTRIES = 50;

interface CachedRouteEntry {
  result: NormalizedRouteResult;
  expiresAt: number;
}

const routeCache = new Map<string, CachedRouteEntry>();

export function isValidLatLng(point: unknown): point is LatLngPoint {
  if (!point || typeof point !== 'object') return false;
  const candidate = point as Record<string, unknown>;
  return (
    typeof candidate.lat === 'number' &&
    Number.isFinite(candidate.lat) &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    typeof candidate.lng === 'number' &&
    Number.isFinite(candidate.lng) &&
    candidate.lng >= -180 &&
    candidate.lng <= 180
  );
}

export function extractLatLngPoint(rawLocation: any): LatLngPoint | null {
  if (!rawLocation) return null;
  const lat =
    typeof rawLocation.lat === 'function'
      ? rawLocation.lat()
      : rawLocation.lat;
  const lng =
    typeof rawLocation.lng === 'function'
      ? rawLocation.lng()
      : rawLocation.lng;

  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return { lat, lng };
  }
  return null;
}

export function computeHaversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export function computeHaversineMeters(a: LatLngPoint, b: LatLngPoint): number {
  return Math.round(computeHaversineKm(a, b) * 1000);
}

export function formatDistanceMeters(meters: number | null | undefined): string | null {
  if (typeof meters !== 'number' || !Number.isFinite(meters) || meters < 0) {
    return null;
  }
  if (meters < 1000) {
    return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  }
  const km = Math.round((meters / 1000) * 10) / 10;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export function formatDurationMillis(durationMillis: number | null | undefined): string | null {
  if (
    typeof durationMillis !== 'number' ||
    !Number.isFinite(durationMillis) ||
    durationMillis <= 0
  ) {
    return null;
  }
  const totalMinutes = Math.max(1, Math.round(durationMillis / 60000));
  if (totalMinutes < 60) {
    return `${totalMinutes} min${totalMinutes === 1 ? '' : 's'}`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const remMins = totalMinutes % 60;
  return remMins > 0 ? `${hours} hr ${remMins} min` : `${hours} hr`;
}

export function buildRouteCacheKey(
  origin: LatLngPoint,
  destination: LatLngPoint,
  travelMode: TravelMode
): string {
  return `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}->${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}:${travelMode}`;
}

export function getCachedRoute(
  origin: LatLngPoint,
  destination: LatLngPoint,
  travelMode: TravelMode,
  nowMs: number = Date.now()
): NormalizedRouteResult | null {
  const key = buildRouteCacheKey(origin, destination, travelMode);
  const entry = routeCache.get(key);
  if (!entry) return null;
  if (nowMs >= entry.expiresAt) {
    routeCache.delete(key);
    return null;
  }
  return entry.result;
}

export function setCachedRoute(
  result: NormalizedRouteResult,
  nowMs: number = Date.now()
): void {
  if (result.status !== 'success' && result.status !== 'unavailable') {
    return;
  }
  const key = buildRouteCacheKey(result.origin, result.destination, result.travelMode);
  const ttl =
    result.travelMode === 'TRANSIT'
      ? TRANSIT_CACHE_TTL_MS
      : DRIVING_WALKING_CACHE_TTL_MS;

  if (routeCache.size >= MAX_CACHE_ENTRIES && !routeCache.has(key)) {
    const oldestKey = routeCache.keys().next().value;
    if (oldestKey) {
      routeCache.delete(oldestKey);
    }
  }

  routeCache.set(key, {
    result,
    expiresAt: nowMs + ttl,
  });
}

export function clearRouteCache(): void {
  routeCache.clear();
}

/**
 * Builds a strictly validated ComputeRoutesRequest payload for
 * `google.maps.routes.Route.computeRoutes(request)`.
 * Never uses wildcard `['*']` field masks and omits driving-only traffic
 * preferences for WALKING and TRANSIT modes.
 */
export function buildComputeRoutesRequest(
  origin: LatLngPoint,
  destination: LatLngPoint,
  travelMode: TravelMode
): ComputeRoutesRequestPayload {
  return {
    origin: { lat: origin.lat, lng: origin.lng },
    destination: { lat: destination.lat, lng: destination.lng },
    travelMode,
    fields: ['distanceMeters', 'durationMillis', 'path', 'viewport', 'legs'],
  };
}

function sanitizeHexColor(rawColor: unknown): string | null {
  if (typeof rawColor !== 'string') return null;
  const trimmed = rawColor.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function resolveVehicleLabel(rawVehicle: any): { type: string; label: string } {
  const rawType = String(rawVehicle?.type || 'TRANSIT').toUpperCase();
  const rawNameText =
    typeof rawVehicle?.name?.text === 'string'
      ? rawVehicle.name.text.trim()
      : typeof rawVehicle?.name === 'string'
      ? rawVehicle.name.trim()
      : '';

  if (rawNameText) {
    return { type: rawType, label: rawNameText };
  }
  if (
    rawType.includes('SUBWAY') ||
    rawType.includes('METRO') ||
    rawType.includes('HEAVY_RAIL')
  ) {
    return { type: rawType, label: 'Metro' };
  }
  if (rawType.includes('BUS') || rawType.includes('INTERCITY_BUS')) {
    return { type: rawType, label: 'Bus' };
  }
  if (rawType.includes('RAIL') || rawType.includes('COMMUTER_TRAIN')) {
    return { type: rawType, label: 'Train' };
  }
  return { type: rawType, label: 'Transit' };
}

function extractTransitStepDetails(
  rawTransitDetails: any,
  fallbackPath: LatLngPoint[]
): TransitStepDetails | null {
  if (!rawTransitDetails) return null;

  const departureStopName =
    typeof rawTransitDetails.departureStop?.name === 'string' &&
    rawTransitDetails.departureStop.name.trim().length > 0
      ? rawTransitDetails.departureStop.name.trim()
      : null;

  const arrivalStopName =
    typeof rawTransitDetails.arrivalStop?.name === 'string' &&
    rawTransitDetails.arrivalStop.name.trim().length > 0
      ? rawTransitDetails.arrivalStop.name.trim()
      : null;

  // Never fabricate stop names if SDK response omits them
  if (!departureStopName || !arrivalStopName) {
    return null;
  }

  const departureStopLocation =
    extractLatLngPoint(rawTransitDetails.departureStop?.location) ||
    fallbackPath[0] || { lat: 0, lng: 0 };

  const arrivalStopLocation =
    extractLatLngPoint(rawTransitDetails.arrivalStop?.location) ||
    fallbackPath[fallbackPath.length - 1] ||
    departureStopLocation;

  const line = rawTransitDetails.transitLine;
  const lineShortName =
    typeof line?.shortName === 'string' && line.shortName.trim().length > 0
      ? line.shortName.trim()
      : null;
  const lineFullName =
    typeof line?.name === 'string' && line.name.trim().length > 0
      ? line.name.trim()
      : null;

  const vehicleInfo = resolveVehicleLabel(line?.vehicle);
  const lineName = lineFullName || lineShortName || vehicleInfo.label;
  const agencyName =
    Array.isArray(line?.agencies) &&
    typeof line.agencies[0]?.name === 'string' &&
    line.agencies[0].name.trim().length > 0
      ? line.agencies[0].name.trim()
      : null;

  const headsign =
    typeof rawTransitDetails.headsign === 'string' &&
    rawTransitDetails.headsign.trim().length > 0
      ? rawTransitDetails.headsign.trim()
      : null;

  const stopCount =
    typeof rawTransitDetails.stopCount === 'number' &&
    Number.isFinite(rawTransitDetails.stopCount) &&
    rawTransitDetails.stopCount > 0
      ? rawTransitDetails.stopCount
      : null;

  const departureTimeIso =
    rawTransitDetails.departureTime instanceof Date
      ? rawTransitDetails.departureTime.toISOString()
      : typeof rawTransitDetails.departureTime === 'string'
      ? rawTransitDetails.departureTime
      : null;

  const arrivalTimeIso =
    rawTransitDetails.arrivalTime instanceof Date
      ? rawTransitDetails.arrivalTime.toISOString()
      : typeof rawTransitDetails.arrivalTime === 'string'
      ? rawTransitDetails.arrivalTime
      : null;

  return {
    lineName,
    lineShortName,
    vehicleType: vehicleInfo.type,
    vehicleLabel: vehicleInfo.label,
    lineColorHex: sanitizeHexColor(line?.color),
    agencyName,
    departureStopName,
    departureStopLocation,
    arrivalStopName,
    arrivalStopLocation,
    headsign,
    stopCount,
    departureTimeIso,
    arrivalTimeIso,
  };
}

function extractPathPoints(rawPath: any): LatLngPoint[] {
  if (!Array.isArray(rawPath)) return [];
  const points: LatLngPoint[] = [];
  for (const item of rawPath) {
    const pt = extractLatLngPoint(item);
    if (pt) {
      points.push(pt);
    }
  }
  return points;
}

export function createIdleOrLoadingRouteResult(
  status: 'idle' | 'loading',
  origin: LatLngPoint,
  destination: LatLngPoint,
  travelMode: TravelMode,
  nowMs: number = Date.now()
): NormalizedRouteResult {
  return {
    status,
    travelMode,
    origin,
    destination,
    distanceMeters: null,
    durationMillis: null,
    formattedDistance: null,
    formattedDuration: null,
    overviewPath: [],
    segments: [],
    transitSummary: null,
    isWalkOnlyTransit: false,
    unverifiedStraightLineMeters: computeHaversineMeters(origin, destination),
    errorMessage: null,
    calculatedAt: nowMs,
  };
}

export function createErrorRouteResult(
  origin: LatLngPoint,
  destination: LatLngPoint,
  travelMode: TravelMode,
  errorMessage: string,
  nowMs: number = Date.now()
): NormalizedRouteResult {
  return {
    status: 'error',
    travelMode,
    origin,
    destination,
    distanceMeters: null,
    durationMillis: null,
    formattedDistance: null,
    formattedDuration: null,
    overviewPath: [],
    segments: [],
    transitSummary: null,
    isWalkOnlyTransit: false,
    unverifiedStraightLineMeters: computeHaversineMeters(origin, destination),
    errorMessage,
    calculatedAt: nowMs,
  };
}

/**
 * Pure normalizer that transforms a `google.maps.routes.Route.computeRoutes`
 * response into our single-source-of-truth `NormalizedRouteResult`.
 * Guarantees zero fabricated transit stops, line numbers, or synthetic ETAs.
 */
export function normalizeRouteResponse(
  rawResponse: any,
  origin: LatLngPoint,
  destination: LatLngPoint,
  travelMode: TravelMode,
  nowMs: number = Date.now()
): NormalizedRouteResult {
  const straightLineMeters = computeHaversineMeters(origin, destination);
  const routes = Array.isArray(rawResponse?.routes) ? rawResponse.routes : [];

  if (routes.length === 0) {
    return {
      status: 'unavailable',
      travelMode,
      origin,
      destination,
      distanceMeters: null,
      durationMillis: null,
      formattedDistance: null,
      formattedDuration: null,
      overviewPath: [],
      segments: [],
      transitSummary: null,
      isWalkOnlyTransit: false,
      unverifiedStraightLineMeters: straightLineMeters,
      errorMessage: null,
      calculatedAt: nowMs,
    };
  }

  const primaryRoute = routes[0];
  const primaryLeg =
    Array.isArray(primaryRoute?.legs) && primaryRoute.legs.length > 0
      ? primaryRoute.legs[0]
      : null;

  const rawSteps = Array.isArray(primaryLeg?.steps) ? primaryLeg.steps : [];
  const overviewPathFromRoute = extractPathPoints(primaryRoute?.path);

  const segments: NormalizedRouteSegment[] = [];
  rawSteps.forEach((step: any, index: number) => {
    const stepPath = extractPathPoints(step?.path);
    const rawStepMode = String(step?.travelMode || travelMode).toUpperCase();
    const segmentMode: 'DRIVING' | 'WALKING' | 'TRANSIT' =
      rawStepMode === 'WALKING'
        ? 'WALKING'
        : rawStepMode === 'TRANSIT'
        ? 'TRANSIT'
        : travelMode === 'WALKING'
        ? 'WALKING'
        : 'DRIVING';

    const stepDistance =
      typeof step?.distanceMeters === 'number' && Number.isFinite(step.distanceMeters)
        ? step.distanceMeters
        : 0;
    const stepDuration =
      typeof step?.staticDurationMillis === 'number' &&
      Number.isFinite(step.staticDurationMillis)
        ? step.staticDurationMillis
        : typeof step?.durationMillis === 'number' &&
          Number.isFinite(step.durationMillis)
        ? step.durationMillis
        : 0;

    const transitDetails =
      segmentMode === 'TRANSIT'
        ? extractTransitStepDetails(step?.transitDetails, stepPath)
        : null;

    segments.push({
      id: `seg-${index}`,
      segmentMode,
      distanceMeters: stepDistance,
      durationMillis: stepDuration,
      path: stepPath,
      instructions:
        typeof step?.instructions === 'string' && step.instructions.trim().length > 0
          ? step.instructions.trim()
          : null,
      transitDetails,
    });
  });

  // Assemble overviewPath from route.path or union of step paths
  const overviewPath: LatLngPoint[] =
    overviewPathFromRoute.length >= 2
      ? overviewPathFromRoute
      : segments.flatMap((s) => s.path).length >= 2
      ? segments.flatMap((s) => s.path)
      : [origin, destination];

  // Ensure at least one segment exists when route succeeds
  if (segments.length === 0) {
    segments.push({
      id: 'seg-0',
      segmentMode: travelMode === 'WALKING' ? 'WALKING' : 'DRIVING',
      distanceMeters:
        typeof primaryRoute?.distanceMeters === 'number'
          ? primaryRoute.distanceMeters
          : straightLineMeters,
      durationMillis:
        typeof primaryRoute?.durationMillis === 'number'
          ? primaryRoute.durationMillis
          : 0,
      path: overviewPath,
      instructions: null,
      transitDetails: null,
    });
  }

  const totalDistanceMeters =
    typeof primaryRoute?.distanceMeters === 'number' &&
    Number.isFinite(primaryRoute.distanceMeters) &&
    primaryRoute.distanceMeters > 0
      ? primaryRoute.distanceMeters
      : typeof primaryLeg?.distanceMeters === 'number' &&
        Number.isFinite(primaryLeg.distanceMeters) &&
        primaryLeg.distanceMeters > 0
      ? primaryLeg.distanceMeters
      : segments.reduce((acc, s) => acc + s.distanceMeters, 0);

  const totalDurationMillis =
    typeof primaryRoute?.durationMillis === 'number' &&
    Number.isFinite(primaryRoute.durationMillis) &&
    primaryRoute.durationMillis > 0
      ? primaryRoute.durationMillis
      : typeof primaryRoute?.staticDurationMillis === 'number' &&
        Number.isFinite(primaryRoute.staticDurationMillis) &&
        primaryRoute.staticDurationMillis > 0
      ? primaryRoute.staticDurationMillis
      : typeof primaryLeg?.durationMillis === 'number' &&
        Number.isFinite(primaryLeg.durationMillis) &&
        primaryLeg.durationMillis > 0
      ? primaryLeg.durationMillis
      : segments.reduce((acc, s) => acc + s.durationMillis, 0);

  let transitSummary: TransitJourneySummary | null = null;
  let isWalkOnlyTransit = false;

  if (travelMode === 'TRANSIT') {
    const verifiedTransitStepIndices: number[] = [];
    const verifiedTransitSteps: TransitStepDetails[] = [];

    segments.forEach((seg, idx) => {
      if (seg.segmentMode === 'TRANSIT' && seg.transitDetails) {
        verifiedTransitStepIndices.push(idx);
        verifiedTransitSteps.push(seg.transitDetails);
      }
    });

    if (verifiedTransitSteps.length > 0) {
      const firstTransitIdx = verifiedTransitStepIndices[0];
      const lastTransitIdx =
        verifiedTransitStepIndices[verifiedTransitStepIndices.length - 1];

      const walkingAccessMeters = segments
        .slice(0, firstTransitIdx)
        .filter((s) => s.segmentMode === 'WALKING')
        .reduce((sum, s) => sum + s.distanceMeters, 0);

      const walkingEgressMeters = segments
        .slice(lastTransitIdx + 1)
        .filter((s) => s.segmentMode === 'WALKING')
        .reduce((sum, s) => sum + s.distanceMeters, 0);

      const totalWalkingMeters = segments
        .filter((s) => s.segmentMode === 'WALKING')
        .reduce((sum, s) => sum + s.distanceMeters, 0);

      const firstTransit = verifiedTransitSteps[0];
      const lastTransit = verifiedTransitSteps[verifiedTransitSteps.length - 1];
      const totalStopCount = verifiedTransitSteps.reduce(
        (sum, step) => sum + (step.stopCount || 0),
        0
      );

      transitSummary = {
        boardingStopName: firstTransit.departureStopName,
        boardingStopLocation: firstTransit.departureStopLocation,
        alightingStopName: lastTransit.arrivalStopName,
        alightingStopLocation: lastTransit.arrivalStopLocation,
        primaryLineLabel: firstTransit.lineShortName || firstTransit.lineName,
        primaryVehicleLabel: firstTransit.vehicleLabel,
        headsign: firstTransit.headsign,
        totalStopCount,
        transferCount: Math.max(0, verifiedTransitSteps.length - 1),
        walkingAccessMeters,
        walkingEgressMeters,
        totalWalkingMeters,
        transitSteps: verifiedTransitSteps,
      };
    } else if (segments.every((s) => s.segmentMode === 'WALKING')) {
      isWalkOnlyTransit = true;
    } else {
      // Transit mode was requested, steps were not walk-only, and no verified transitDetails were present
      return {
        status: 'unavailable',
        travelMode,
        origin,
        destination,
        distanceMeters: null,
        durationMillis: null,
        formattedDistance: null,
        formattedDuration: null,
        overviewPath: [],
        segments: [],
        transitSummary: null,
        isWalkOnlyTransit: false,
        unverifiedStraightLineMeters: straightLineMeters,
        errorMessage: null,
        calculatedAt: nowMs,
      };
    }
  }

  return {
    status: 'success',
    travelMode,
    origin,
    destination,
    distanceMeters: totalDistanceMeters > 0 ? totalDistanceMeters : null,
    durationMillis: totalDurationMillis > 0 ? totalDurationMillis : null,
    formattedDistance: formatDistanceMeters(totalDistanceMeters),
    formattedDuration: formatDurationMillis(totalDurationMillis),
    overviewPath,
    segments,
    transitSummary,
    isWalkOnlyTransit,
    unverifiedStraightLineMeters: straightLineMeters,
    errorMessage: null,
    calculatedAt: nowMs,
  };
}

/**
 * Projects geographic coordinates from `NormalizedRouteResult` onto the Schematic
 * Neighborhood Radar SVG viewBox (`width x height`), preserving aspect ratio
 * and producing SVG path strings for each route segment.
 */
export function projectRouteToSvg(
  routeResult: NormalizedRouteResult,
  extraPoints: LatLngPoint[] = [],
  width: number = 800,
  height: number = 380,
  padding: { top: number; right: number; bottom: number; left: number } = {
    top: 68,
    right: 135,
    bottom: 68,
    left: 135,
  }
): SvgProjectedRoute {
  const allPoints: LatLngPoint[] = [
    routeResult.origin,
    routeResult.destination,
    ...routeResult.overviewPath,
    ...extraPoints,
  ];

  if (routeResult.transitSummary) {
    allPoints.push(
      routeResult.transitSummary.boardingStopLocation,
      routeResult.transitSummary.alightingStopLocation
    );
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const pt of allPoints) {
    if (!isValidLatLng(pt)) continue;
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }

  if (!Number.isFinite(minLat) || !Number.isFinite(minLng)) {
    minLat = 12.97;
    maxLat = 12.98;
    minLng = 77.63;
    maxLng = 77.65;
  }

  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;
  const cosLat = Math.max(0.2, Math.cos((centerLat * Math.PI) / 180));

  const MIN_SPAN_DEG = 0.0025;
  const latSpan = Math.max(MIN_SPAN_DEG, maxLat - minLat);
  const lngSpanAdjusted = Math.max(MIN_SPAN_DEG, (maxLng - minLng) * cosLat);

  const innerWidth = Math.max(100, width - padding.left - padding.right);
  const innerHeight = Math.max(80, height - padding.top - padding.bottom);

  const scaleX = innerWidth / lngSpanAdjusted;
  const scaleY = innerHeight / latSpan;
  const scale = Math.min(scaleX, scaleY);

  const viewCenterX = padding.left + innerWidth / 2;
  const viewCenterY = padding.top + innerHeight / 2;

  const projectPoint = (pt: LatLngPoint): SvgPoint => {
    const dx = (pt.lng - centerLng) * cosLat * scale;
    const dy = (pt.lat - centerLat) * scale;
    return {
      x: Number((viewCenterX + dx).toFixed(1)),
      y: Number((viewCenterY - dy).toFixed(1)),
    };
  };

  const buildPathD = (pts: LatLngPoint[]): string => {
    if (pts.length === 0) return '';
    const projected = pts.map(projectPoint);
    if (projected.length === 1) {
      return `M ${projected[0].x} ${projected[0].y}`;
    }
    return projected
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
      .join(' ');
  };

  const originPoint = projectPoint(routeResult.origin);
  const destinationPoint = projectPoint(routeResult.destination);
  const fallbackConnectorD = `M ${originPoint.x} ${originPoint.y} L ${destinationPoint.x} ${destinationPoint.y}`;

  const segments: SvgProjectedSegment[] = [];
  if (routeResult.status === 'success') {
    for (const seg of routeResult.segments) {
      const segPts = seg.path.length >= 2 ? seg.path : [routeResult.origin, routeResult.destination];
      const svgPathD = buildPathD(segPts);
      if (!svgPathD) continue;

      const isWalking = seg.segmentMode === 'WALKING';
      const isTransit = seg.segmentMode === 'TRANSIT';

      const strokeColor = isTransit
        ? seg.transitDetails?.lineColorHex || '#6366f1'
        : isWalking
        ? '#14b8a6'
        : '#10b981';

      segments.push({
        id: seg.id,
        segmentMode: seg.segmentMode,
        svgPathD,
        strokeColor,
        strokeDasharray: isWalking ? '6 6' : undefined,
        transitDetails: seg.transitDetails,
      });
    }
  }

  const transitStops: SvgProjectedStop[] = [];
  if (routeResult.status === 'success' && routeResult.transitSummary) {
    const summary = routeResult.transitSummary;
    transitStops.push({
      id: 'stop-boarding',
      label: summary.boardingStopName,
      role: 'boarding',
      lineLabel: summary.primaryLineLabel,
      point: projectPoint(summary.boardingStopLocation),
      location: summary.boardingStopLocation,
    });
    transitStops.push({
      id: 'stop-alighting',
      label: summary.alightingStopName,
      role: 'alighting',
      lineLabel: summary.primaryLineLabel,
      point: projectPoint(summary.alightingStopLocation),
      location: summary.alightingStopLocation,
    });
  }

  const midPathPoint =
    routeResult.overviewPath.length >= 2
      ? routeResult.overviewPath[Math.floor(routeResult.overviewPath.length / 2)]
      : {
          lat: (routeResult.origin.lat + routeResult.destination.lat) / 2,
          lng: (routeResult.origin.lng + routeResult.destination.lng) / 2,
        };
  const midpoint = projectPoint(midPathPoint);

  return {
    originPoint,
    destinationPoint,
    midpoint,
    segments,
    transitStops,
    fallbackConnectorD,
    projectPoint,
  };
}

/**
 * Pure URL builder for external turn-by-turn navigation in Google Maps.
 * Synchronizes origin coordinates, destination coordinates/query, and travelMode.
 */
export function buildGoogleMapsDirectionsUrl(params: {
  origin: LatLngPoint;
  destination: LatLngPoint;
  travelMode: TravelMode;
}): string {
  const modeMap: Record<TravelMode, string> = {
    DRIVING: 'driving',
    WALKING: 'walking',
    TRANSIT: 'transit',
  };

  const searchParams = new URLSearchParams({
    api: '1',
    origin: `${params.origin.lat.toFixed(6)},${params.origin.lng.toFixed(6)}`,
    destination: `${params.destination.lat.toFixed(6)},${params.destination.lng.toFixed(6)}`,
    travelmode: modeMap[params.travelMode],
  });

  return `https://www.google.com/maps/dir/?${searchParams.toString()}`;
}

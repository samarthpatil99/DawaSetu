import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Navigation,
  Train,
  ExternalLink,
  LocateFixed,
  Car,
  Footprints,
  CheckCircle2,
  AlertCircle,
  Layers,
  Map as MapIcon,
  Radar,
  RefreshCw,
  ArrowRight,
  Clock,
  Info,
} from 'lucide-react';
import { Pharmacy } from '../types';
import {
  TravelMode,
  LatLngPoint,
  NormalizedRouteResult,
  computeHaversineKm,
  formatDistanceMeters,
  projectRouteToSvg,
  buildGoogleMapsDirectionsUrl,
  createErrorRouteResult,
} from '../utils/pharmacyRouting';
import { usePharmacyRoute } from '../hooks/usePharmacyRoute';

interface NearbyLandmark {
  id: string;
  name: string;
  category: 'metro' | 'bus' | 'hospital';
  position: LatLngPoint;
  distanceMeters: number;
  address?: string;
}

interface PharmacyLocationMapProps {
  pharmacy: Pharmacy;
  selectedCity: string;
  selectedLocality: string;
}

const TRAVEL_MODES: Array<{
  mode: TravelMode;
  label: string;
  shortLabel: string;
  ctaLabel: string;
}> = [
  {
    mode: 'DRIVING',
    label: 'Driving',
    shortLabel: 'Drive / 2W',
    ctaLabel: 'Open Driving Route',
  },
  {
    mode: 'WALKING',
    label: 'Walking',
    shortLabel: 'Walking',
    ctaLabel: 'Open Walking Route',
  },
  {
    mode: 'TRANSIT',
    label: 'Transit',
    shortLabel: 'Transit',
    ctaLabel: 'Open Transit Route',
  },
];

// Baseline locality coordinates for camera framing and locality-pin origin
const LOCALITY_COORDINATES: Record<string, LatLngPoint> = {
  'Indiranagar': { lat: 12.9784, lng: 77.6408 },
  'Koramangala': { lat: 12.9352, lng: 77.6245 },
  'HSR Layout': { lat: 12.9121, lng: 77.6446 },
  'Jayanagar': { lat: 12.9308, lng: 77.5838 },
  'Whitefield': { lat: 12.9698, lng: 77.7500 },
  'Malleshwaram': { lat: 13.0031, lng: 77.5643 },
  'Bandra West': { lat: 19.0596, lng: 72.8295 },
  'Dadar': { lat: 19.0178, lng: 72.8478 },
  'Andheri West': { lat: 19.1364, lng: 72.8296 },
  'Powai': { lat: 19.1176, lng: 72.9060 },
  'Borivali': { lat: 19.2307, lng: 72.8567 },
  'Colaba': { lat: 18.9067, lng: 72.8147 },
  'Connaught Place': { lat: 28.6315, lng: 77.2167 },
  'Lajpat Nagar': { lat: 28.5677, lng: 77.2433 },
  'Saket': { lat: 28.5246, lng: 77.2066 },
  'Dwarka': { lat: 28.5921, lng: 77.0460 },
  'Rohini': { lat: 28.7041, lng: 77.1025 },
  'Noida Sec 18': { lat: 28.5708, lng: 77.3260 },
  'Banjara Hills': { lat: 17.4156, lng: 78.4347 },
  'Jubilee Hills': { lat: 17.4326, lng: 78.4071 },
  'Madhapur': { lat: 17.4486, lng: 78.3908 },
  'Gachibowli': { lat: 17.4401, lng: 78.3489 },
  'Kukatpally': { lat: 17.4948, lng: 78.3996 },
  'Kothrud': { lat: 18.5074, lng: 73.8077 },
  'Kalyani Nagar': { lat: 18.5463, lng: 73.9033 },
  'Viman Nagar': { lat: 18.5679, lng: 73.9143 },
  'Aundh': { lat: 18.5580, lng: 73.8075 },
  'Hinjawadi': { lat: 18.5913, lng: 73.7389 },
  'T. Nagar': { lat: 13.0418, lng: 80.2341 },
  'Adyar': { lat: 13.0012, lng: 80.2565 },
  'Anna Nagar': { lat: 13.0850, lng: 80.2101 },
  'Velachery': { lat: 12.9815, lng: 80.2180 },
  'Mylapore': { lat: 13.0368, lng: 80.2676 },
};

const PHARMACY_COORDINATE_OFFSETS: Record<string, LatLngPoint> = {
  'ph-sri-krishna': { lat: 12.9739, lng: 77.6412 },
  'ph-sanjeevani-247': { lat: 12.9344, lng: 77.6284 },
  'ph-jan-aushadhi-402': { lat: 12.9279, lng: 77.5831 },
  'ph-lifecare-chemist': { lat: 12.9328, lng: 77.6192 },
  'ph-apollo-associate': { lat: 12.9162, lng: 77.6481 },
  'p1': { lat: 12.9739, lng: 77.6412 },
  'p2': { lat: 12.9344, lng: 77.6284 },
  'p3': { lat: 12.9162, lng: 77.6481 },
  'p4': { lat: 12.9698, lng: 77.7480 },
  'p5': { lat: 12.9308, lng: 77.5838 },
};

/**
 * Headless Places API (New) controller mounted inside `<APIProvider>` so verified
 * nearby landmarks are discovered once per destination/toggle regardless of whether
 * the user is viewing the Google Map canvas or the Schematic Radar canvas.
 * Never fabricates synthetic station names.
 */
interface PlacesDiscoveryControllerProps {
  destination: LatLngPoint;
  showLandmarks: boolean;
  onLandmarksLoaded: (landmarks: NearbyLandmark[]) => void;
}

const PlacesDiscoveryController: React.FC<PlacesDiscoveryControllerProps> = ({
  destination,
  showLandmarks,
  onLandmarksLoaded,
}) => {
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!placesLib || !showLandmarks) return;

    let isCancelled = false;

    const fetchVerifiedNearbyNodes = async () => {
      try {
        const PlaceClass = (placesLib as any).Place;
        if (!PlaceClass || typeof PlaceClass.searchNearby !== 'function') return;

        const request = {
          fields: ['id', 'displayName', 'location', 'primaryType', 'formattedAddress'],
          locationRestriction: {
            center: destination,
            radius: 1500,
          },
          includedPrimaryTypes: [
            'subway_station',
            'transit_station',
            'bus_station',
            'hospital',
          ],
          maxResultCount: 6,
        };

        const { places } = await PlaceClass.searchNearby(request);
        if (isCancelled || !Array.isArray(places)) return;

        const mapped: NearbyLandmark[] = places
          .map((p: any, idx: number) => {
            const lat =
              typeof p.location?.lat === 'function'
                ? p.location.lat()
                : p.location?.lat;
            const lng =
              typeof p.location?.lng === 'function'
                ? p.location.lng()
                : p.location?.lng;
            if (typeof lat !== 'number' || typeof lng !== 'number' || ! p.displayName) {
              return null;
            }

            const pos = { lat, lng };
            const distMeters = Math.round(
              computeHaversineKm(destination, pos) * 1000
            );
            const primaryType = String(p.primaryType || '').toLowerCase();
            const category: 'metro' | 'bus' | 'hospital' = primaryType.includes(
              'hospital'
            )
              ? 'hospital'
              : primaryType.includes('bus')
              ? 'bus'
              : 'metro';

            return {
              id: p.id || `place-${idx}`,
              name: String(p.displayName),
              category,
              position: pos,
              distanceMeters: distMeters,
              address: p.formattedAddress || undefined,
            };
          })
          .filter(Boolean) as NearbyLandmark[];

        onLandmarksLoaded(mapped);
      } catch {
        // If Places API (New) is not enabled on the key, leave verified landmarks empty rather than fabricating names
        if (!isCancelled) {
          onLandmarksLoaded([]);
        }
      }
    };

    fetchVerifiedNearbyNodes();

    return () => {
      isCancelled = true;
    };
  }, [placesLib, destination.lat, destination.lng, showLandmarks, onLandmarksLoaded]);

  return null;
};

/**
 * Inner Google Map overlay renderer that draws:
 * - Multi-segment route polylines (`DRIVING` solid emerald, `WALKING` dashed teal,
 *   `TRANSIT` solid indigo/line-colored + dashed teal walking access/egress legs)
 * - Delivery radius coverage circle
 * - Camera viewport bounds fitting
 */
interface GoogleMapRouteOverlaysProps {
  routeResult: NormalizedRouteResult;
  showDeliveryRadius: boolean;
  deliveryRadiusKm: number;
  onMapLoadError: () => void;
}

const GoogleMapRouteOverlays: React.FC<GoogleMapRouteOverlaysProps> = ({
  routeResult,
  showDeliveryRadius,
  deliveryRadiusKm,
  onMapLoadError,
}) => {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const mapsLib = useMapsLibrary('maps');
  const apiStatus = useApiLoadingStatus();

  const polylinesRef = useRef<any[]>([]);
  const deliveryCircleRef = useRef<any | null>(null);

  useEffect(() => {
    if (
      apiStatus === APILoadingStatus.FAILED ||
      apiStatus === APILoadingStatus.AUTH_FAILURE
    ) {
      onMapLoadError();
    }
  }, [apiStatus, onMapLoadError]);

  // Fit bounds encompassing origin, destination, and active route overviewPath
  useEffect(() => {
    if (!map || !coreLib) return;
    const bounds = new coreLib.LatLngBounds();
    bounds.extend(routeResult.origin);
    bounds.extend(routeResult.destination);

    if (routeResult.status === 'success' && routeResult.overviewPath.length > 0) {
      routeResult.overviewPath.forEach((pt) => bounds.extend(pt));
    }

    map.fitBounds(bounds, { top: 52, right: 52, bottom: 52, left: 52 });
  }, [
    map,
    coreLib,
    routeResult.origin,
    routeResult.destination,
    routeResult.status,
    routeResult.overviewPath,
  ]);

  // Delivery coverage circle
  useEffect(() => {
    if (!map || !mapsLib) return;

    if (deliveryCircleRef.current) {
      deliveryCircleRef.current.setMap(null);
      deliveryCircleRef.current = null;
    }

    if (showDeliveryRadius && deliveryRadiusKm > 0) {
      deliveryCircleRef.current = new mapsLib.Circle({
        map,
        center: routeResult.destination,
        radius: deliveryRadiusKm * 1000,
        fillColor: '#10b981',
        fillOpacity: 0.08,
        strokeColor: '#059669',
        strokeOpacity: 0.55,
        strokeWeight: 1.5,
        clickable: false,
      });
    }

    return () => {
      if (deliveryCircleRef.current) {
        deliveryCircleRef.current.setMap(null);
        deliveryCircleRef.current = null;
      }
    };
  }, [map, mapsLib, routeResult.destination, showDeliveryRadius, deliveryRadiusKm]);

  // Multi-segment route polylines
  useEffect(() => {
    if (!map || !mapsLib) return;

    // Teardown previous polylines
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (routeResult.status === 'success' && routeResult.segments.length > 0) {
      const createdPolylines: any[] = [];

      for (const segment of routeResult.segments) {
        const segmentPath =
          segment.path.length >= 2
            ? segment.path
            : [routeResult.origin, routeResult.destination];

        if (segment.segmentMode === 'WALKING') {
          const walkingLineSymbol = {
            path: 'M 0,-1 0,1',
            strokeOpacity: 1,
            strokeColor: '#0d9488',
            strokeWeight: 3.5,
            scale: 3.2,
          };

          const walkPolyline = new mapsLib.Polyline({
            path: segmentPath,
            geodesic: true,
            strokeOpacity: 0,
            icons: [
              {
                icon: walkingLineSymbol,
                offset: '0',
                repeat: '14px',
              },
            ],
            map,
          });
          createdPolylines.push(walkPolyline);
        } else if (segment.segmentMode === 'TRANSIT') {
          const strokeColor =
            segment.transitDetails?.lineColorHex || '#4f46e5';
          const transitPolyline = new mapsLib.Polyline({
            path: segmentPath,
            geodesic: true,
            strokeColor,
            strokeOpacity: 0.92,
            strokeWeight: 5.5,
            map,
          });
          createdPolylines.push(transitPolyline);
        } else {
          // DRIVING
          const drivingPolyline = new mapsLib.Polyline({
            path: segmentPath,
            geodesic: true,
            strokeColor: '#059669',
            strokeOpacity: 0.9,
            strokeWeight: 5,
            map,
          });
          createdPolylines.push(drivingPolyline);
        }
      }

      polylinesRef.current = createdPolylines;
    }

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, mapsLib, routeResult]);

  return null;
};

interface PharmacyLocationMapViewProps {
  pharmacy: Pharmacy;
  selectedCity: string;
  selectedLocality: string;
  hasApiKey: boolean;
  originMode: 'locality' | 'gps';
  setOriginMode: React.Dispatch<React.SetStateAction<'locality' | 'gps'>>;
  travelMode: TravelMode;
  setTravelMode: React.Dispatch<React.SetStateAction<TravelMode>>;
  showLandmarks: boolean;
  setShowLandmarks: React.Dispatch<React.SetStateAction<boolean>>;
  showDeliveryRadius: boolean;
  setShowDeliveryRadius: React.Dispatch<React.SetStateAction<boolean>>;
  mapRenderMode: 'google' | 'schematic';
  setMapRenderMode: React.Dispatch<React.SetStateAction<'google' | 'schematic'>>;
  originCoords: LatLngPoint;
  pharmacyCoords: LatLngPoint;
  gpsStatus: string | null;
  gpsError: string | null;
  onSelectLocalityOrigin: () => void;
  onSelectGpsOrigin: () => void;
  routeResult: NormalizedRouteResult;
  retryRoute: () => void;
  liveLandmarks: NearbyLandmark[];
  onMapLoadError: () => void;
}

const PharmacyLocationMapView: React.FC<PharmacyLocationMapViewProps> = ({
  pharmacy,
  selectedCity,
  selectedLocality,
  hasApiKey,
  originMode,
  travelMode,
  setTravelMode,
  showLandmarks,
  setShowLandmarks,
  showDeliveryRadius,
  setShowDeliveryRadius,
  mapRenderMode,
  setMapRenderMode,
  originCoords,
  pharmacyCoords,
  gpsStatus,
  gpsError,
  onSelectLocalityOrigin,
  onSelectGpsOrigin,
  routeResult,
  retryRoute,
  liveLandmarks,
  onMapLoadError,
}) => {
  const [selectedPinId, setSelectedPinId] = useState<string | null>('pharmacy');
  const modeButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);

  // Project route into Schematic Radar SVG coordinates using the exact same NormalizedRouteResult
  const projectedSvgRoute = useMemo(() => {
    const landmarkCoords = showLandmarks
      ? liveLandmarks.map((l) => l.position)
      : [];
    return projectRouteToSvg(routeResult, landmarkCoords, 800, 380);
  }, [routeResult, showLandmarks, liveLandmarks]);

  // Synchronized External Google Maps Directions URL
  const googleMapsDirectionsUrl = useMemo(
    () =>
      buildGoogleMapsDirectionsUrl({
        origin: originCoords,
        destination: pharmacyCoords,
        travelMode,
      }),
    [originCoords, pharmacyCoords, travelMode]
  );

  const activeModeConfig =
    TRAVEL_MODES.find((m) => m.mode === travelMode) || TRAVEL_MODES[0];

  const handleModeKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (index + 1) % TRAVEL_MODES.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (index - 1 + TRAVEL_MODES.length) % TRAVEL_MODES.length;
    }
    if (nextIndex !== null) {
      const targetMode = TRAVEL_MODES[nextIndex].mode;
      setTravelMode(targetMode);
      modeButtonsRef.current[nextIndex]?.focus();
    }
  };

  const unverifiedStraightKm = Number(
    (routeResult.unverifiedStraightLineMeters / 1000).toFixed(2)
  );

  const verifiedDistanceKmForDelivery =
    routeResult.status === 'success' && routeResult.distanceMeters !== null
      ? routeResult.distanceMeters / 1000
      : unverifiedStraightKm;

  const isWithinDeliveryZone =
    pharmacy.deliveryAvailable &&
    verifiedDistanceKmForDelivery <= pharmacy.homeDeliveryRadiusKm;

  const activeLandmark = liveLandmarks.find((l) => l.id === selectedPinId);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Top Header & Interactive Control Bar */}
      <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            {/* Live Route Status & Metrics Header (aria-live for screen readers) */}
            <div
              className="flex flex-wrap items-center gap-2 text-xs text-slate-500 min-h-[20px]"
              aria-live="polite"
            >
              <span className="font-semibold text-emerald-700">
                Spatial Distance & Route Verification
              </span>
              <span aria-hidden="true">·</span>

              {routeResult.status === 'loading' && (
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-600">
                  <RefreshCw className="w-3 h-3 animate-spin text-emerald-600" />
                  <span>
                    Calculating {activeModeConfig.label.toLowerCase()} route...
                  </span>
                </span>
              )}

              {routeResult.status === 'success' && (
                <>
                  <span className="font-mono tabular-nums text-slate-800 font-semibold">
                    {routeResult.formattedDistance}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-700">
                    ~{routeResult.formattedDuration} ({activeModeConfig.shortLabel})
                  </span>
                </>
              )}

              {routeResult.status === 'unavailable' && (
                <span className="font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                  {travelMode === 'TRANSIT'
                    ? 'Public transit route unavailable for this pair'
                    : `${activeModeConfig.label} route unavailable`}
                </span>
              )}

              {(routeResult.status === 'error' ||
                routeResult.status === 'idle') && (
                <span className="font-mono tabular-nums text-slate-600">
                  Unverified Straight-Line Reference: {unverifiedStraightKm} km
                </span>
              )}
            </div>

            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Pharmacy Location & Route Verification
            </h2>
            <p className="text-xs text-slate-500">
              Compare {pharmacy.name} against your selected locality pin or live
              GPS position across Driving, Walking, and Transit modes
            </p>
          </div>

          {/* Primary Action: Synchronized One-Click Open in Google Maps */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-xs whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{activeModeConfig.ctaLabel}</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          </div>
        </div>

        {/* Interactive Segmented Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          {/* 1. Origin Selector: Locality Pin vs Live GPS */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 font-medium">Origin:</span>
            <div
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Select route origin"
            >
              <button
                type="button"
                aria-pressed={originMode === 'locality'}
                onClick={onSelectLocalityOrigin}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  originMode === 'locality'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                <span>Locality Pin ({selectedLocality})</span>
              </button>
              <button
                type="button"
                aria-pressed={originMode === 'gps'}
                onClick={onSelectGpsOrigin}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  originMode === 'gps'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LocateFixed className="w-3.5 h-3.5 text-emerald-600" />
                <span>My Live GPS</span>
              </button>
            </div>
            {gpsStatus && originMode === 'gps' && (
              <span className="text-[11px] text-emerald-700 font-mono">
                {gpsStatus}
              </span>
            )}
          </div>

          {/* 2. Travel Mode Selection Toggle (Driving, Walking, Transit) & Layer Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Select travel mode for route calculation"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            >
              {TRAVEL_MODES.map((item, idx) => {
                const isSelected = travelMode === item.mode;
                return (
                  <button
                    key={item.mode}
                    ref={(el) => {
                      modeButtonsRef.current[idx] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setTravelMode(item.mode)}
                    onKeyDown={(e) => handleModeKeyDown(e, idx)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.mode === 'DRIVING' && (
                      <Car
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-emerald-600' : 'text-slate-500'
                        }`}
                      />
                    )}
                    {item.mode === 'WALKING' && (
                      <Footprints
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-teal-600' : 'text-slate-500'
                        }`}
                      />
                    )}
                    {item.mode === 'TRANSIT' && (
                      <Train
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-indigo-600' : 'text-slate-500'
                        }`}
                      />
                    )}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Verified Nearby Places Toggle */}
            <button
              type="button"
              aria-pressed={showLandmarks}
              onClick={() => setShowLandmarks(!showLandmarks)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                showLandmarks
                  ? 'bg-indigo-50 text-indigo-900 border-indigo-200 font-semibold'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Train className="w-3.5 h-3.5 text-indigo-600" />
              <span>Nearby Stops</span>
            </button>

            {/* Delivery Coverage Circle Toggle */}
            {pharmacy.deliveryAvailable && (
              <button
                type="button"
                aria-pressed={showDeliveryRadius}
                onClick={() => setShowDeliveryRadius(!showDeliveryRadius)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  showDeliveryRadius
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200 font-semibold'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-emerald-600" />
                <span>{pharmacy.homeDeliveryRadiusKm} km Delivery Ring</span>
              </button>
            )}

            {/* Map Engine Switcher (Live Google Map vs Schematic Radar) */}
            {hasApiKey && (
              <button
                type="button"
                onClick={() =>
                  setMapRenderMode(
                    mapRenderMode === 'google' ? 'schematic' : 'google'
                  )
                }
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                title="Switch between Google Maps and Schematic Neighborhood Radar"
              >
                {mapRenderMode === 'google' ? (
                  <>
                    <Radar className="w-3.5 h-3.5 text-slate-600" />
                    <span>Radar View</span>
                  </>
                ) : (
                  <>
                    <MapIcon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Google Map</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* GPS Permission / Timeout Warning Banner */}
        {gpsError && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{gpsError}</span>
            </div>
            <button
              type="button"
              onClick={onSelectGpsOrigin}
              className="px-2.5 py-1 rounded-md bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100 transition-colors"
            >
              Retry Live GPS
            </button>
          </div>
        )}

        {/* Contextual Transit Journey Summary Strip OR Unavailable / Error Banner */}
        {travelMode === 'TRANSIT' && routeResult.status === 'loading' && (
          <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 px-4 py-3 text-xs text-indigo-900 flex items-center gap-2.5">
            <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
            <span>
              Querying verified metro, bus, and rail connections via Google Maps
              Routes...
            </span>
          </div>
        )}

        {travelMode === 'TRANSIT' &&
          routeResult.status === 'success' &&
          routeResult.transitSummary && (
            <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-2.5 py-1 rounded-md text-white font-bold tracking-tight flex items-center gap-1.5 shadow-2xs"
                    style={{
                      backgroundColor:
                        routeResult.transitSummary.transitSteps[0]
                          ?.lineColorHex || '#4f46e5',
                    }}
                  >
                    <Train className="w-3.5 h-3.5" />
                    <span>
                      {routeResult.transitSummary.primaryVehicleLabel} ·{' '}
                      {routeResult.transitSummary.primaryLineLabel}
                    </span>
                  </span>

                  {routeResult.transitSummary.headsign && (
                    <span className="text-indigo-950 font-semibold">
                      Towards {routeResult.transitSummary.headsign}
                    </span>
                  )}

                  <span className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-900 font-mono text-[11px]">
                    {routeResult.transitSummary.transferCount === 0
                      ? 'Direct Transit'
                      : `${routeResult.transitSummary.transferCount} Transfer${
                          routeResult.transitSummary.transferCount > 1 ? 's' : ''
                        }`}
                    {routeResult.transitSummary.totalStopCount > 0
                      ? ` · ${routeResult.transitSummary.totalStopCount} stops`
                      : ''}
                  </span>
                </div>

                <div className="font-mono tabular-nums font-semibold text-indigo-950 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-600" />
                  <span>
                    {routeResult.formattedDuration} ({routeResult.formattedDistance})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-indigo-100 text-slate-700">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                  <span className="text-slate-500">Board at:</span>
                  <button
                    type="button"
                    onClick={() => setSelectedPinId('stop-boarding')}
                    className="font-semibold text-indigo-950 hover:underline text-left truncate"
                  >
                    {routeResult.transitSummary.boardingStopName}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                  <span className="text-slate-500">Alight at:</span>
                  <button
                    type="button"
                    onClick={() => setSelectedPinId('stop-alighting')}
                    className="font-semibold text-indigo-950 hover:underline text-left truncate"
                  >
                    {routeResult.transitSummary.alightingStopName}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                {routeResult.transitSummary.walkingAccessMeters > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Footprints className="w-3 h-3 text-teal-600" />
                    <span>
                      Walk{' '}
                      {formatDistanceMeters(
                        routeResult.transitSummary.walkingAccessMeters
                      )}{' '}
                      to boarding stop
                    </span>
                  </span>
                )}
                {routeResult.transitSummary.walkingEgressMeters > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                    <Footprints className="w-3 h-3 text-teal-600" />
                    <span>
                      Walk{' '}
                      {formatDistanceMeters(
                        routeResult.transitSummary.walkingEgressMeters
                      )}{' '}
                      to pharmacy
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}

        {travelMode === 'TRANSIT' &&
          routeResult.status === 'success' &&
          routeResult.isWalkOnlyTransit && (
            <div className="rounded-xl bg-teal-50 border border-teal-200 px-4 py-3 text-xs text-teal-950 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Footprints className="w-4 h-4 text-teal-700 shrink-0" />
                <span>
                  <strong>Direct walking route recommended</strong> (
                  {routeResult.formattedDistance} · ~{routeResult.formattedDuration}
                  ) — shorter than boarding public transit for this distance.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTravelMode('WALKING')}
                className="px-2.5 py-1 rounded-md bg-white border border-teal-300 text-teal-900 font-semibold hover:bg-teal-100 transition-colors"
              >
                View as Walking Mode
              </button>
            </div>
          )}

        {routeResult.status === 'unavailable' && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {travelMode === 'TRANSIT'
                    ? `No verified public transit route available between this origin and ${pharmacy.name}.`
                    : `No verified ${activeModeConfig.label.toLowerCase()} route returned for this origin and destination.`}
                </div>
                <p className="text-[11px] text-amber-800">
                  Unverified straight-line distance is {unverifiedStraightKm} km.
                  Switch travel mode or open Google Maps for broader regional
                  schedules.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {travelMode !== 'DRIVING' && (
                <button
                  type="button"
                  onClick={() => setTravelMode('DRIVING')}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-950 font-semibold hover:bg-amber-100 transition-colors"
                >
                  Switch to Driving
                </button>
              )}
              {travelMode !== 'WALKING' && (
                <button
                  type="button"
                  onClick={() => setTravelMode('WALKING')}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-950 font-semibold hover:bg-amber-100 transition-colors"
                >
                  Switch to Walking
                </button>
              )}
            </div>
          </div>
        )}

        {routeResult.status === 'error' && (
          <div className="rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                {routeResult.errorMessage ||
                  'Live route calculation unavailable.'}{' '}
                Showing unverified straight-line reference ({unverifiedStraightKm}{' '}
                km).
              </span>
            </div>
            {hasApiKey && (
              <button
                type="button"
                onClick={retryRoute}
                className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry Route</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Map Viewport */}
      <div className="relative w-full h-80 sm:h-96 bg-slate-100 overflow-hidden">
        {mapRenderMode === 'google' && hasApiKey ? (
          <GoogleMap
            defaultCenter={pharmacyCoords}
            defaultZoom={15}
            mapId="DEMO_MAP_ID"
            gestureHandling="cooperative"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <GoogleMapRouteOverlays
              routeResult={routeResult}
              showDeliveryRadius={showDeliveryRadius}
              deliveryRadiusKm={pharmacy.homeDeliveryRadiusKm}
              onMapLoadError={onMapLoadError}
            />

            {/* User Origin Marker */}
            <AdvancedMarker
              position={originCoords}
              title={
                originMode === 'gps'
                  ? 'Your Live GPS Location'
                  : `Selected Locality: ${selectedLocality}, ${selectedCity}`
              }
              onClick={() => setSelectedPinId('origin')}
            >
              <Pin
                background="#2563eb"
                borderColor="#1e40af"
                glyphColor="#ffffff"
                scale={1.15}
              />
            </AdvancedMarker>

            {/* Verified Pharmacy Destination Marker */}
            <AdvancedMarker
              position={pharmacyCoords}
              title={`${pharmacy.name} (Verified Chemist)`}
              onClick={() => setSelectedPinId('pharmacy')}
            >
              <Pin
                background="#059669"
                borderColor="#065f46"
                glyphColor="#ffffff"
                scale={1.3}
              />
            </AdvancedMarker>

            {/* Verified Transit Boarding & Alighting Stop Markers when in Transit Mode */}
            {travelMode === 'TRANSIT' &&
              routeResult.status === 'success' &&
              routeResult.transitSummary && (
                <>
                  <AdvancedMarker
                    position={routeResult.transitSummary.boardingStopLocation}
                    title={`Board (${routeResult.transitSummary.primaryLineLabel}): ${routeResult.transitSummary.boardingStopName}`}
                    onClick={() => setSelectedPinId('stop-boarding')}
                  >
                    <Pin
                      background="#4f46e5"
                      borderColor="#312e81"
                      glyphColor="#ffffff"
                      scale={1.0}
                    />
                  </AdvancedMarker>
                  <AdvancedMarker
                    position={routeResult.transitSummary.alightingStopLocation}
                    title={`Alight (${routeResult.transitSummary.primaryLineLabel}): ${routeResult.transitSummary.alightingStopName}`}
                    onClick={() => setSelectedPinId('stop-alighting')}
                  >
                    <Pin
                      background="#4338ca"
                      borderColor="#1e1b4b"
                      glyphColor="#ffffff"
                      scale={1.0}
                    />
                  </AdvancedMarker>
                </>
              )}

            {/* Verified Nearby Places Pins (Only from real Places API results) */}
            {showLandmarks &&
              liveLandmarks.map((lm) => (
                <AdvancedMarker
                  key={lm.id}
                  position={lm.position}
                  title={`${lm.name} (${lm.distanceMeters}m from pharmacy)`}
                  onClick={() => setSelectedPinId(lm.id)}
                >
                  <Pin
                    background={
                      lm.category === 'hospital' ? '#e11d48' : '#6366f1'
                    }
                    borderColor={
                      lm.category === 'hospital' ? '#9f1239' : '#3730a3'
                    }
                    glyphColor="#ffffff"
                    scale={0.92}
                  />
                </AdvancedMarker>
              ))}

            {/* InfoWindows for Active Selected Markers */}
            {selectedPinId === 'pharmacy' && (
              <InfoWindow
                position={pharmacyCoords}
                pixelOffset={[0, -38]}
                onCloseClick={() => setSelectedPinId(null)}
              >
                <div className="p-1 max-w-[220px] text-xs space-y-1 text-slate-900">
                  <div className="font-bold text-slate-900 leading-snug">
                    {pharmacy.name}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {pharmacy.address}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-700 font-semibold">
                    DL: {pharmacy.dlNumber}
                    {routeResult.formattedDistance
                      ? ` · ${routeResult.formattedDistance}`
                      : ''}
                  </div>
                </div>
              </InfoWindow>
            )}

            {selectedPinId === 'origin' && (
              <InfoWindow
                position={originCoords}
                pixelOffset={[0, -34]}
                onCloseClick={() => setSelectedPinId(null)}
              >
                <div className="p-1 max-w-[200px] text-xs space-y-1 text-slate-900">
                  <div className="font-bold text-blue-900">
                    {originMode === 'gps'
                      ? 'Your Live GPS Origin'
                      : `${selectedLocality} Reference Pin`}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    {originCoords.lat.toFixed(4)}° N,{' '}
                    {originCoords.lng.toFixed(4)}° E
                  </div>
                </div>
              </InfoWindow>
            )}

            {selectedPinId === 'stop-boarding' &&
              routeResult.transitSummary && (
                <InfoWindow
                  position={routeResult.transitSummary.boardingStopLocation}
                  pixelOffset={[0, -32]}
                  onCloseClick={() => setSelectedPinId(null)}
                >
                  <div className="p-1 max-w-[210px] text-xs space-y-1 text-slate-900">
                    <div className="font-bold text-indigo-950">
                      Board: {routeResult.transitSummary.boardingStopName}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {routeResult.transitSummary.primaryVehicleLabel} ·{' '}
                      {routeResult.transitSummary.primaryLineLabel}
                    </div>
                  </div>
                </InfoWindow>
              )}

            {selectedPinId === 'stop-alighting' &&
              routeResult.transitSummary && (
                <InfoWindow
                  position={routeResult.transitSummary.alightingStopLocation}
                  pixelOffset={[0, -32]}
                  onCloseClick={() => setSelectedPinId(null)}
                >
                  <div className="p-1 max-w-[210px] text-xs space-y-1 text-slate-900">
                    <div className="font-bold text-indigo-950">
                      Alight: {routeResult.transitSummary.alightingStopName}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {routeResult.transitSummary.primaryVehicleLabel} ·{' '}
                      {routeResult.transitSummary.primaryLineLabel}
                    </div>
                  </div>
                </InfoWindow>
              )}

            {activeLandmark && (
              <InfoWindow
                position={activeLandmark.position}
                pixelOffset={[0, -30]}
                onCloseClick={() => setSelectedPinId(null)}
              >
                <div className="p-1 max-w-[200px] text-xs space-y-1 text-slate-900">
                  <div className="font-bold text-indigo-950">
                    {activeLandmark.name}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {activeLandmark.distanceMeters}m from {pharmacy.name}
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        ) : (
          /* High-Contrast Schematic Neighborhood Radar Map (Driven by the exact same NormalizedRouteResult) */
          <div className="w-full h-full bg-slate-900 text-white relative select-none overflow-hidden">
            <svg
              viewBox="0 0 800 380"
              className="w-full h-full object-cover"
              role="img"
              aria-label={`Neighborhood route radar between ${selectedLocality} and ${pharmacy.name}`}
            >
              <defs>
                <pattern
                  id="radar-grid"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.12)"
                    strokeWidth="1"
                  />
                </pattern>
                <radialGradient id="delivery-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(16, 185, 129, 0.22)" />
                  <stop offset="100%" stopColor="rgba(16, 185, 129, 0.03)" />
                </radialGradient>
              </defs>

              {/* Background Grid */}
              <rect width="800" height="380" fill="url(#radar-grid)" />

              {/* Delivery Radius Ring around Projected Pharmacy Point */}
              {showDeliveryRadius && pharmacy.deliveryAvailable && (
                <g>
                  <circle
                    cx={projectedSvgRoute.destinationPoint.x}
                    cy={projectedSvgRoute.destinationPoint.y}
                    r="115"
                    fill="url(#delivery-glow)"
                    stroke="#10b981"
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                  />
                  <text
                    x={projectedSvgRoute.destinationPoint.x}
                    y={Math.max(24, projectedSvgRoute.destinationPoint.y - 122)}
                    textAnchor="middle"
                    fill="#6ee7b7"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pharmacy.homeDeliveryRadiusKm} km Home Delivery Zone
                  </text>
                </g>
              )}

              {/* Projected Multi-Segment Route Geometry OR Unverified Straight-Line Connector */}
              {routeResult.status === 'success' &&
              projectedSvgRoute.segments.length > 0 ? (
                projectedSvgRoute.segments.map((seg) => (
                  <path
                    key={seg.id}
                    d={seg.svgPathD}
                    fill="none"
                    stroke={seg.strokeColor}
                    strokeWidth={seg.segmentMode === 'TRANSIT' ? 5 : 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={seg.strokeDasharray}
                  />
                ))
              ) : (
                <path
                  d={projectedSvgRoute.fallbackConnectorD}
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="2.5"
                  strokeDasharray="3 8"
                />
              )}

              {/* Projected Verified Transit Stop Nodes on Radar */}
              {projectedSvgRoute.transitStops.map((stop) => (
                <g
                  key={stop.id}
                  transform={`translate(${stop.point.x}, ${stop.point.y})`}
                  className="cursor-pointer"
                  onClick={() => setSelectedPinId(stop.id)}
                >
                  <circle
                    r="8"
                    fill="#4f46e5"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    y="-12"
                    textAnchor="middle"
                    fill="#c7d2fe"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    {stop.role === 'boarding' ? 'Board' : 'Alight'}: {stop.label}
                  </text>
                </g>
              ))}

              {/* Verified Nearby Places on Radar */}
              {showLandmarks &&
                liveLandmarks.map((lm) => {
                  const pt = projectedSvgRoute.projectPoint(lm.position);
                  const isSelected = selectedPinId === lm.id;
                  return (
                    <g
                      key={lm.id}
                      transform={`translate(${pt.x}, ${pt.y})`}
                      className="cursor-pointer"
                      onClick={() => setSelectedPinId(lm.id)}
                    >
                      <circle
                        r={isSelected ? 11 : 8}
                        fill={
                          lm.category === 'hospital' ? '#e11d48' : '#6366f1'
                        }
                        stroke="#ffffff"
                        strokeWidth="1.8"
                      />
                      <text
                        y="20"
                        textAnchor="middle"
                        fill="#cbd5e1"
                        fontSize="9.5"
                        fontWeight="600"
                      >
                        {lm.name} ({lm.distanceMeters}m)
                      </text>
                    </g>
                  );
                })}

              {/* Midpoint Route Metric HUD Pill */}
              <g
                transform={`translate(${projectedSvgRoute.midpoint.x}, ${projectedSvgRoute.midpoint.y})`}
              >
                <rect
                  x="-92"
                  y="-14"
                  width="184"
                  height="26"
                  rx="6"
                  fill="#0f172a"
                  stroke={
                    routeResult.status === 'success'
                      ? travelMode === 'TRANSIT'
                        ? '#6366f1'
                        : travelMode === 'WALKING'
                        ? '#14b8a6'
                        : '#10b981'
                      : '#64748b'
                  }
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="10.5"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {routeResult.status === 'loading'
                    ? 'Calculating route...'
                    : routeResult.status === 'success'
                    ? `${routeResult.formattedDistance} · ~${routeResult.formattedDuration}`
                    : routeResult.status === 'unavailable'
                    ? `${activeModeConfig.label} Unavailable`
                    : `${unverifiedStraightKm} km (Straight-line)`}
                </text>
              </g>

              {/* Projected User Origin Pin */}
              <g
                transform={`translate(${projectedSvgRoute.originPoint.x}, ${projectedSvgRoute.originPoint.y})`}
                className="cursor-pointer"
                onClick={() => setSelectedPinId('origin')}
              >
                <circle r="20" fill="rgba(37, 99, 235, 0.25)" />
                <circle
                  r="10"
                  fill="#2563eb"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  y="24"
                  textAnchor="middle"
                  fill="#93c5fd"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {originMode === 'gps'
                    ? 'Your Live GPS'
                    : `${selectedLocality} Pin`}
                </text>
              </g>

              {/* Projected Verified Pharmacy Pin */}
              <g
                transform={`translate(${projectedSvgRoute.destinationPoint.x}, ${projectedSvgRoute.destinationPoint.y})`}
                className="cursor-pointer"
                onClick={() => setSelectedPinId('pharmacy')}
              >
                <circle r="24" fill="rgba(16, 185, 129, 0.25)" />
                <circle
                  r="12"
                  fill="#059669"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  y="4"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontWeight="bold"
                >
                  +
                </text>
                <text
                  y="-18"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11.5"
                  fontWeight="bold"
                >
                  {pharmacy.name}
                </text>
              </g>
            </svg>

            {/* Interactive Pin Inspector Card on Schematic Overlay */}
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-xs bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-xl p-3 text-xs space-y-1">
              {selectedPinId === 'origin' ? (
                <>
                  <div className="font-bold text-blue-400">
                    {originMode === 'gps'
                      ? 'Active Origin: Your Live GPS'
                      : `Active Origin: ${selectedLocality}, ${selectedCity}`}
                  </div>
                  <p className="text-slate-300 font-mono text-[11px]">
                    Coordinates: {originCoords.lat.toFixed(4)}° N,{' '}
                    {originCoords.lng.toFixed(4)}° E
                  </p>
                </>
              ) : selectedPinId === 'stop-boarding' &&
                routeResult.transitSummary ? (
                <>
                  <div className="font-bold text-indigo-300">
                    Boarding Stop: {routeResult.transitSummary.boardingStopName}
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    Line: {routeResult.transitSummary.primaryVehicleLabel} ·{' '}
                    {routeResult.transitSummary.primaryLineLabel}
                  </p>
                </>
              ) : selectedPinId === 'stop-alighting' &&
                routeResult.transitSummary ? (
                <>
                  <div className="font-bold text-indigo-300">
                    Alighting Stop:{' '}
                    {routeResult.transitSummary.alightingStopName}
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    Line: {routeResult.transitSummary.primaryVehicleLabel} ·{' '}
                    {routeResult.transitSummary.primaryLineLabel}
                  </p>
                </>
              ) : activeLandmark ? (
                <>
                  <div className="font-bold text-indigo-300">
                    Verified Stop: {activeLandmark.name}
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    {activeLandmark.distanceMeters}m from pharmacy
                  </p>
                </>
              ) : (
                <>
                  <div className="font-bold text-emerald-400">
                    Verified Chemist: {pharmacy.name}
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    {pharmacy.address}
                    {routeResult.formattedDistance
                      ? ` (${routeResult.formattedDistance})`
                      : ''}
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Floating Map Legend Overlay (Top-Left) */}
        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-3 py-2 shadow-xs text-[11px] text-slate-700 flex flex-wrap items-center gap-3 pointer-events-none">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            <span>Chemist Pin</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            <span>
              {originMode === 'gps' ? 'Your GPS' : `${selectedLocality} Origin`}
            </span>
          </span>
          {travelMode === 'DRIVING' && (
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-4 h-1 rounded-full bg-emerald-600 inline-block" />
              <span>Driving Path</span>
            </span>
          )}
          {travelMode === 'WALKING' && (
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-4 border-b-2 border-dashed border-teal-600 inline-block" />
              <span>Walking Path</span>
            </span>
          )}
          {travelMode === 'TRANSIT' && (
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-4 h-1 rounded-full bg-indigo-600 inline-block" />
              <span>Transit + Dashed Walk</span>
            </span>
          )}
        </div>
      </div>

      {/* Bottom Distance Verification & Delivery Eligibility Bar */}
      <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-600">
          <span className="font-semibold text-slate-900">
            {routeResult.status === 'success'
              ? 'Verified Route Summary:'
              : 'Distance Reference:'}
          </span>

          {routeResult.status === 'success' ? (
            <>
              <span className="font-mono tabular-nums text-slate-800">
                {routeResult.formattedDistance} ({activeModeConfig.shortLabel})
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-800">
                ~{routeResult.formattedDuration}
              </span>
            </>
          ) : (
            <span className="font-mono tabular-nums text-slate-700">
              {unverifiedStraightKm} km unverified straight-line distance
            </span>
          )}

          <span aria-hidden="true">·</span>
          {pharmacy.deliveryAvailable ? (
            isWithinDeliveryZone ? (
              <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Eligible for Home Delivery (Within{' '}
                  {pharmacy.homeDeliveryRadiusKm} km radius)
                </span>
              </span>
            ) : (
              <span className="text-amber-800 font-semibold inline-flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  Outside {pharmacy.homeDeliveryRadiusKm} km delivery radius
                  (4-Hour Counter Pickup available)
                </span>
              </span>
            )
          ) : (
            <span className="text-slate-700 font-medium">
              Counter Pickup Only Store
            </span>
          )}
        </div>

        {/* Clickable Verified Nearby Landmarks Quick-Jump Bar */}
        {showLandmarks && liveLandmarks.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto text-[11px] text-slate-500 shrink-0">
            <span>Verified Nearby:</span>
            {liveLandmarks.slice(0, 2).map((lm) => (
              <button
                key={lm.id}
                type="button"
                onClick={() => setSelectedPinId(lm.id)}
                className="text-slate-700 hover:text-emerald-700 underline underline-offset-2 font-medium whitespace-nowrap"
              >
                {lm.name} ({lm.distanceMeters}m)
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface SDKConnectedPharmacyMapProps
  extends Omit<
    PharmacyLocationMapViewProps,
    'routeResult' | 'retryRoute' | 'liveLandmarks'
  > {}

const SDKConnectedPharmacyMap: React.FC<SDKConnectedPharmacyMapProps> = (
  props
) => {
  const [liveLandmarks, setLiveLandmarks] = useState<NearbyLandmark[]>([]);
  const { routeResult, retryRoute } = usePharmacyRoute({
    origin: props.originCoords,
    destination: props.pharmacyCoords,
    travelMode: props.travelMode,
    hasApiKey: props.hasApiKey,
  });

  return (
    <>
      <PlacesDiscoveryController
        destination={props.pharmacyCoords}
        showLandmarks={props.showLandmarks}
        onLandmarksLoaded={setLiveLandmarks}
      />
      <PharmacyLocationMapView
        {...props}
        routeResult={routeResult}
        retryRoute={retryRoute}
        liveLandmarks={liveLandmarks}
      />
    </>
  );
};

export const PharmacyLocationMap: React.FC<PharmacyLocationMapProps> = ({
  pharmacy,
  selectedCity,
  selectedLocality,
}) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const hasApiKey = Boolean(
    apiKey &&
      apiKey !== 'MY_GOOGLE_MAPS_API_KEY' &&
      apiKey !== 'YOUR_GOOGLE_MAPS_API_KEY' &&
      apiKey.length > 10
  );

  const [originMode, setOriginMode] = useState<'locality' | 'gps'>('locality');
  const [travelMode, setTravelMode] = useState<TravelMode>('DRIVING');
  const [showLandmarks, setShowLandmarks] = useState<boolean>(true);
  const [showDeliveryRadius, setShowDeliveryRadius] = useState<boolean>(true);
  const [mapRenderMode, setMapRenderMode] = useState<'google' | 'schematic'>(
    hasApiKey ? 'google' : 'schematic'
  );
  const [gpsCoords, setGpsCoords] = useState<LatLngPoint | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Resolve Pharmacy Coordinates (canonical pharmacy.coordinates first for all 6 cities)
  const pharmacyCoords: LatLngPoint = useMemo(() => {
    if (
      pharmacy.coordinates &&
      typeof pharmacy.coordinates.lat === 'number' &&
      typeof pharmacy.coordinates.lng === 'number'
    ) {
      return pharmacy.coordinates;
    }
    if (PHARMACY_COORDINATE_OFFSETS[pharmacy.id]) {
      return PHARMACY_COORDINATE_OFFSETS[pharmacy.id];
    }
    const base =
      LOCALITY_COORDINATES[pharmacy.locality] ||
      LOCALITY_COORDINATES[selectedLocality] || {
        lat: 12.9716,
        lng: 77.5946,
      };
    return {
      lat: base.lat + 0.0035,
      lng: base.lng + 0.0042,
    };
  }, [pharmacy.coordinates, pharmacy.id, pharmacy.locality, selectedLocality]);

  // Resolve Active Origin Coordinates (Selected Locality Pin vs Verified Live GPS)
  const originCoords: LatLngPoint = useMemo(() => {
    if (originMode === 'gps' && gpsCoords) {
      return gpsCoords;
    }
    const localityBase = LOCALITY_COORDINATES[selectedLocality];
    if (localityBase) {
      if (selectedLocality === pharmacy.locality) {
        return {
          lat: pharmacyCoords.lat - pharmacy.distanceKm * 0.0062,
          lng: pharmacyCoords.lng - pharmacy.distanceKm * 0.0058,
        };
      }
      return localityBase;
    }
    return {
      lat: pharmacyCoords.lat - pharmacy.distanceKm * 0.0062,
      lng: pharmacyCoords.lng - pharmacy.distanceKm * 0.0058,
    };
  }, [
    originMode,
    gpsCoords,
    selectedLocality,
    pharmacy.locality,
    pharmacy.distanceKm,
    pharmacyCoords,
  ]);

  const handleSelectLocalityOrigin = useCallback(() => {
    setOriginMode('locality');
    setGpsStatus(null);
    setGpsError(null);
  }, []);

  const handleSelectGpsOrigin = useCallback(() => {
    setGpsError(null);
    setGpsStatus('Acquiring GPS...');

    if (!('geolocation' in navigator)) {
      setOriginMode('locality');
      setGpsStatus(null);
      setGpsError(
        `Browser geolocation is not supported in this environment. Routing from ${selectedLocality} locality pin.`
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setOriginMode('gps');
        setGpsStatus('Live GPS active');
        setGpsError(null);
      },
      () => {
        setOriginMode('locality');
        setGpsStatus(null);
        setGpsError(
          `Live GPS permission was denied or timed out. Routing from ${selectedLocality} locality pin.`
        );
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, [selectedLocality]);

  const handleMapLoadError = useCallback(() => {
    setMapRenderMode('schematic');
  }, []);

  const sharedProps: SDKConnectedPharmacyMapProps = {
    pharmacy,
    selectedCity,
    selectedLocality,
    hasApiKey,
    originMode,
    setOriginMode,
    travelMode,
    setTravelMode,
    showLandmarks,
    setShowLandmarks,
    showDeliveryRadius,
    setShowDeliveryRadius,
    mapRenderMode,
    setMapRenderMode,
    originCoords,
    pharmacyCoords,
    gpsStatus,
    gpsError,
    onSelectLocalityOrigin: handleSelectLocalityOrigin,
    onSelectGpsOrigin: handleSelectGpsOrigin,
    onMapLoadError: handleMapLoadError,
  };

  if (hasApiKey) {
    return (
      <APIProvider apiKey={apiKey} region="IN" language="en">
        <SDKConnectedPharmacyMap {...sharedProps} />
      </APIProvider>
    );
  }

  const offlineRouteResult = createErrorRouteResult(
    originCoords,
    pharmacyCoords,
    travelMode,
    'Google Maps API key is not configured for live route computation.'
  );

  return (
    <PharmacyLocationMapView
      {...sharedProps}
      routeResult={offlineRouteResult}
      retryRoute={() => {}}
      liveLandmarks={[]}
    />
  );
};

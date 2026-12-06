import { useState, useEffect, useRef, useCallback } from 'react';
import {
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  LatLngPoint,
  TravelMode,
  NormalizedRouteResult,
  buildComputeRoutesRequest,
  normalizeRouteResponse,
  getCachedRoute,
  setCachedRoute,
  clearRouteCache,
  createIdleOrLoadingRouteResult,
  createErrorRouteResult,
  isValidLatLng,
} from '../utils/pharmacyRouting';

const ROUTE_REQUEST_TIMEOUT_MS = 10000;

export interface UsePharmacyRouteOptions {
  origin: LatLngPoint;
  destination: LatLngPoint;
  travelMode: TravelMode;
  hasApiKey: boolean;
}

export interface UsePharmacyRouteReturn {
  routeResult: NormalizedRouteResult;
  retryRoute: () => void;
}

/**
 * Stateful routing hook that calculates Driving, Walking, and Transit routes
 * using `google.maps.routes.Route.computeRoutes` via `@vis.gl/react-google-maps`.
 *
 * Architectural guarantees:
 * - Mounted inside `<APIProvider>` at the component root so both the Google Map
 *   view and the Schematic Neighborhood Radar consume the exact same normalized
 *   route state.
 * - Monotonically increasing `requestIdRef` prevents stale out-of-order responses
 *   from overwriting newer travelMode or origin selections.
 * - Mode-aware in-memory TTL cache (5 min Driving/Walking, 60s Transit).
 */
export function usePharmacyRoute({
  origin,
  destination,
  travelMode,
  hasApiKey,
}: UsePharmacyRouteOptions): UsePharmacyRouteReturn {
  const routesLib = useMapsLibrary('routes');
  const apiStatus = useApiLoadingStatus();
  const requestIdRef = useRef<number>(0);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  const [routeResult, setRouteResult] = useState<NormalizedRouteResult>(() => {
    const cached = getCachedRoute(origin, destination, travelMode);
    if (cached) return cached;
    return createIdleOrLoadingRouteResult(
      hasApiKey ? 'loading' : 'idle',
      origin,
      destination,
      travelMode
    );
  });

  const retryRoute = useCallback(() => {
    clearRouteCache();
    setRetryCounter((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const currentRequestId = ++requestIdRef.current;

    if (!isValidLatLng(origin) || !isValidLatLng(destination)) {
      setRouteResult(
        createErrorRouteResult(
          origin,
          destination,
          travelMode,
          'Invalid origin or destination coordinates.'
        )
      );
      return;
    }

    if (!hasApiKey) {
      setRouteResult(
        createErrorRouteResult(
          origin,
          destination,
          travelMode,
          'Google Maps API key is not configured for live route computation.'
        )
      );
      return;
    }

    if (
      apiStatus === APILoadingStatus.FAILED ||
      apiStatus === APILoadingStatus.AUTH_FAILURE
    ) {
      setRouteResult(
        createErrorRouteResult(
          origin,
          destination,
          travelMode,
          'Google Maps SDK failed to authenticate or load.'
        )
      );
      return;
    }

    // Check mode-aware TTL cache first
    const cached = getCachedRoute(origin, destination, travelMode);
    if (cached) {
      setRouteResult(cached);
      return;
    }

    // Transition immediately to loading state while preserving origin/destination/mode
    setRouteResult(
      createIdleOrLoadingRouteResult('loading', origin, destination, travelMode)
    );

    if (!routesLib) {
      // Waiting for `useMapsLibrary('routes')` to finish loading; effect will re-run once `routesLib` is ready
      return;
    }

    const RouteClass = (routesLib as any).Route;
    if (!RouteClass || typeof RouteClass.computeRoutes !== 'function') {
      setRouteResult(
        createErrorRouteResult(
          origin,
          destination,
          travelMode,
          'Google Maps Routes library does not expose Route.computeRoutes.'
        )
      );
      return;
    }

    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

    const executeRouteCalculation = async () => {
      try {
        const requestPayload = buildComputeRoutesRequest(
          origin,
          destination,
          travelMode
        );

        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error('ROUTE_TIMEOUT'));
          }, ROUTE_REQUEST_TIMEOUT_MS);
        });

        const rawResponse = await Promise.race([
          RouteClass.computeRoutes(requestPayload),
          timeoutPromise,
        ]);

        if (timeoutHandle) clearTimeout(timeoutHandle);
        if (currentRequestId !== requestIdRef.current) return;

        const normalized = normalizeRouteResponse(
          rawResponse,
          origin,
          destination,
          travelMode
        );
        setCachedRoute(normalized);
        setRouteResult(normalized);
      } catch (err: any) {
        if (timeoutHandle) clearTimeout(timeoutHandle);
        if (currentRequestId !== requestIdRef.current) return;

        const errMsg = String(err?.message || err?.code || '');
        const isZeroResults =
          errMsg.includes('ZERO_RESULTS') ||
          errMsg.includes('NOT_FOUND') ||
          errMsg.includes('No route');

        if (isZeroResults) {
          const unavailableResult = normalizeRouteResponse(
            { routes: [] },
            origin,
            destination,
            travelMode
          );
          setCachedRoute(unavailableResult);
          setRouteResult(unavailableResult);
          return;
        }

        const userFacingError =
          errMsg === 'ROUTE_TIMEOUT'
            ? 'Route calculation timed out after 10 seconds.'
            : 'Unable to calculate live route from Google Maps Routes service.';

        setRouteResult(
          createErrorRouteResult(
            origin,
            destination,
            travelMode,
            userFacingError
          )
        );
      }
    };

    executeRouteCalculation();

    return () => {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    };
  }, [
    routesLib,
    apiStatus,
    hasApiKey,
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng,
    travelMode,
    retryCounter,
  ]);

  return {
    routeResult,
    retryRoute,
  };
}

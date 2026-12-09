import assert from 'node:assert/strict';
import {
  buildComputeRoutesRequest,
  normalizeRouteResponse,
  projectRouteToSvg,
  buildGoogleMapsDirectionsUrl,
  getCachedRoute,
  setCachedRoute,
  clearRouteCache,
  DRIVING_WALKING_CACHE_TTL_MS,
  TRANSIT_CACHE_TTL_MS,
} from '../pharmacyRouting';

const ORIGIN = { lat: 12.9784, lng: 77.6408 };
const DESTINATION = { lat: 12.9739, lng: 77.6412 };

function runTests() {
  // 1. Test buildComputeRoutesRequest for DRIVING, WALKING, TRANSIT
  const drivingReq = buildComputeRoutesRequest(ORIGIN, DESTINATION, 'DRIVING');
  assert.equal(drivingReq.travelMode, 'DRIVING');
  assert.deepEqual(drivingReq.fields, [
    'distanceMeters',
    'durationMillis',
    'path',
    'viewport',
    'legs',
  ]);
  assert.equal('routingPreference' in drivingReq, false);

  const walkingReq = buildComputeRoutesRequest(ORIGIN, DESTINATION, 'WALKING');
  assert.equal(walkingReq.travelMode, 'WALKING');
  assert.equal('routingPreference' in walkingReq, false);

  const transitReq = buildComputeRoutesRequest(ORIGIN, DESTINATION, 'TRANSIT');
  assert.equal(transitReq.travelMode, 'TRANSIT');
  assert.equal('routingPreference' in transitReq, false);

  // 2. Test normalizeRouteResponse for DRIVING
  const drivingRaw = {
    routes: [
      {
        distanceMeters: 1450,
        durationMillis: 360000,
        path: [ORIGIN, { lat: 12.976, lng: 77.641 }, DESTINATION],
        legs: [
          {
            distanceMeters: 1450,
            durationMillis: 360000,
            steps: [
              {
                travelMode: 'DRIVING',
                distanceMeters: 1450,
                staticDurationMillis: 360000,
                path: [ORIGIN, { lat: 12.976, lng: 77.641 }, DESTINATION],
              },
            ],
          },
        ],
      },
    ],
  };

  const drivingNorm = normalizeRouteResponse(
    drivingRaw,
    ORIGIN,
    DESTINATION,
    'DRIVING',
    1000
  );
  assert.equal(drivingNorm.status, 'success');
  assert.equal(drivingNorm.formattedDistance, '1.5 km');
  assert.equal(drivingNorm.formattedDuration, '6 mins');
  assert.equal(drivingNorm.segments.length, 1);
  assert.equal(drivingNorm.segments[0].segmentMode, 'DRIVING');
  assert.equal(drivingNorm.transitSummary, null);

  // 3. Test normalizeRouteResponse for WALKING (sub-kilometer meters formatting)
  const walkingRaw = {
    routes: [
      {
        distanceMeters: 680,
        durationMillis: 540000,
        path: [ORIGIN, DESTINATION],
        legs: [
          {
            distanceMeters: 680,
            durationMillis: 540000,
            steps: [
              {
                travelMode: 'WALKING',
                distanceMeters: 680,
                staticDurationMillis: 540000,
                path: [ORIGIN, DESTINATION],
              },
            ],
          },
        ],
      },
    ],
  };

  const walkingNorm = normalizeRouteResponse(
    walkingRaw,
    ORIGIN,
    DESTINATION,
    'WALKING',
    1000
  );
  assert.equal(walkingNorm.status, 'success');
  assert.equal(walkingNorm.formattedDistance, '680 m');
  assert.equal(walkingNorm.formattedDuration, '9 mins');
  assert.equal(walkingNorm.segments[0].segmentMode, 'WALKING');

  // 4. Test normalizeRouteResponse for Multi-Leg TRANSIT (Walk -> Metro -> Walk)
  const transitRaw = {
    routes: [
      {
        distanceMeters: 3200,
        durationMillis: 900000,
        path: [
          ORIGIN,
          { lat: 12.978, lng: 77.638 },
          { lat: 12.975, lng: 77.62 },
          DESTINATION,
        ],
        legs: [
          {
            distanceMeters: 3200,
            durationMillis: 900000,
            steps: [
              {
                travelMode: 'WALKING',
                distanceMeters: 250,
                staticDurationMillis: 180000,
                path: [ORIGIN, { lat: 12.978, lng: 77.638 }],
              },
              {
                travelMode: 'TRANSIT',
                distanceMeters: 2770,
                staticDurationMillis: 540000,
                path: [
                  { lat: 12.978, lng: 77.638 },
                  { lat: 12.975, lng: 77.62 },
                ],
                transitDetails: {
                  departureStop: {
                    name: 'Indiranagar Metro Station',
                    location: { lat: () => 12.978, lng: () => 77.638 },
                  },
                  arrivalStop: {
                    name: 'Halasuru Metro Station',
                    location: { lat: () => 12.975, lng: () => 77.62 },
                  },
                  headsign: 'Challaghatta',
                  stopCount: 2,
                  transitLine: {
                    name: 'Purple Line',
                    shortName: 'Purple',
                    color: '#7e22ce',
                    agencies: [{ name: 'BMRCL' }],
                    vehicle: {
                      name: { text: 'Metro' },
                      type: 'SUBWAY',
                    },
                  },
                },
              },
              {
                travelMode: 'WALKING',
                distanceMeters: 180,
                staticDurationMillis: 180000,
                path: [{ lat: 12.975, lng: 77.62 }, DESTINATION],
              },
            ],
          },
        ],
      },
    ],
  };

  const transitNorm = normalizeRouteResponse(
    transitRaw,
    ORIGIN,
    DESTINATION,
    'TRANSIT',
    1000
  );
  assert.equal(transitNorm.status, 'success');
  assert.equal(transitNorm.segments.length, 3);
  assert.ok(transitNorm.transitSummary);
  assert.equal(
    transitNorm.transitSummary.boardingStopName,
    'Indiranagar Metro Station'
  );
  assert.equal(
    transitNorm.transitSummary.alightingStopName,
    'Halasuru Metro Station'
  );
  assert.equal(transitNorm.transitSummary.primaryLineLabel, 'Purple');
  assert.equal(transitNorm.transitSummary.primaryVehicleLabel, 'Metro');
  assert.equal(transitNorm.transitSummary.headsign, 'Challaghatta');
  assert.equal(transitNorm.transitSummary.totalStopCount, 2);
  assert.equal(transitNorm.transitSummary.transferCount, 0);
  assert.equal(transitNorm.transitSummary.walkingAccessMeters, 250);
  assert.equal(transitNorm.transitSummary.walkingEgressMeters, 180);
  assert.equal(transitNorm.transitSummary.totalWalkingMeters, 430);

  // 5. Test Walk-Only TRANSIT response (short distance)
  const walkOnlyTransitNorm = normalizeRouteResponse(
    walkingRaw,
    ORIGIN,
    DESTINATION,
    'TRANSIT',
    1000
  );
  assert.equal(walkOnlyTransitNorm.status, 'success');
  assert.equal(walkOnlyTransitNorm.isWalkOnlyTransit, true);
  assert.equal(walkOnlyTransitNorm.transitSummary, null);

  // 6. Test ZERO_RESULTS / Empty routes -> status: 'unavailable' with zero fabricated metrics
  const unavailableNorm = normalizeRouteResponse(
    { routes: [] },
    ORIGIN,
    DESTINATION,
    'TRANSIT',
    1000
  );
  assert.equal(unavailableNorm.status, 'unavailable');
  assert.equal(unavailableNorm.distanceMeters, null);
  assert.equal(unavailableNorm.durationMillis, null);
  assert.equal(unavailableNorm.transitSummary, null);
  assert.ok(unavailableNorm.unverifiedStraightLineMeters > 0);

  // 7. Test projectRouteToSvg coordinate projection
  const projected = projectRouteToSvg(transitNorm, [], 800, 380);
  assert.equal(projected.segments.length, 3);
  assert.equal(projected.transitStops.length, 2);
  assert.ok(projected.originPoint.x >= 100 && projected.originPoint.x <= 700);
  assert.ok(projected.originPoint.y >= 40 && projected.originPoint.y <= 340);

  // 8. Test buildGoogleMapsDirectionsUrl for all 3 modes
  const urlDriving = buildGoogleMapsDirectionsUrl({
    origin: ORIGIN,
    destination: DESTINATION,
    travelMode: 'DRIVING',
  });
  assert.ok(urlDriving.includes('travelmode=driving'));

  const urlWalking = buildGoogleMapsDirectionsUrl({
    origin: ORIGIN,
    destination: DESTINATION,
    travelMode: 'WALKING',
  });
  assert.ok(urlWalking.includes('travelmode=walking'));

  const urlTransit = buildGoogleMapsDirectionsUrl({
    origin: ORIGIN,
    destination: DESTINATION,
    travelMode: 'TRANSIT',
  });
  assert.ok(urlTransit.includes('travelmode=transit'));

  // 9. Test Mode-Aware TTL Cache (5m Driving/Walking vs 60s Transit)
  clearRouteCache();
  const t0 = 1_000_000;
  const cacheCases = [
    { route: drivingNorm, ttl: DRIVING_WALKING_CACHE_TTL_MS },
    { route: walkingNorm, ttl: DRIVING_WALKING_CACHE_TTL_MS },
    { route: transitNorm, ttl: TRANSIT_CACHE_TTL_MS },
  ];
  for (const { route } of cacheCases) setCachedRoute(route, t0);

  // Entries are isolated by travel mode even when the endpoints are the same.
  assert.equal(getCachedRoute(ORIGIN, DESTINATION, 'WALKING', t0 + 1), walkingNorm);
  assert.equal(getCachedRoute(ORIGIN, DESTINATION, 'DRIVING', t0 + 1), drivingNorm);
  assert.equal(getCachedRoute(ORIGIN, DESTINATION, 'TRANSIT', t0 + 1), transitNorm);

  // A fixed clock checks just-before, exact-expiry, and just-after without sleeping.
  for (const { route, ttl } of cacheCases) {
    assert.equal(
      getCachedRoute(ORIGIN, DESTINATION, route.travelMode, t0 + ttl - 1),
      route,
      `${route.travelMode} stays cached just before expiry`
    );
    assert.equal(
      getCachedRoute(ORIGIN, DESTINATION, route.travelMode, t0 + ttl),
      null,
      `${route.travelMode} expires at the exact TTL boundary`
    );
    assert.equal(
      getCachedRoute(ORIGIN, DESTINATION, route.travelMode, t0 + ttl + 1),
      null,
      `${route.travelMode} stays expired just after the boundary`
    );
  }
  clearRouteCache();

  console.log('All pharmacyRouting unit tests passed successfully.');
}

runTests();

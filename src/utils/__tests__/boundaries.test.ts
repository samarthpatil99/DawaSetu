import assert from 'node:assert/strict';
import test from 'node:test';
import { MOCK_MEDICINES } from '../../data/mockData';
import { searchMedicinesBilingual } from '../bilingualSearch';
import {
  isValidLatLng, computeHaversineMeters, formatDistanceMeters, formatDurationMillis,
} from '../pharmacyRouting';

test('blank search restores the full catalogue without a symptom hint', () => {
  const result = searchMedicinesBilingual(MOCK_MEDICINES, '  \t ');
  assert.deepEqual(result.matches, MOCK_MEDICINES);
  assert.equal(result.detectedHint, null);
});

test('case and surrounding spaces do not change search results', () => {
  assert.deepEqual(searchMedicinesBilingual(MOCK_MEDICINES, '  BuKhAr '),
    searchMedicinesBilingual(MOCK_MEDICINES, 'bukhar'));
});

test('coordinates accept geographic limits and reject malformed values', () => {
  assert.ok(isValidLatLng({ lat: -90, lng: 180 }));
  assert.ok(isValidLatLng({ lat: 90, lng: -180 }));
  for (const value of [null, {}, { lat: 91, lng: 0 }, { lat: 0, lng: -181 },
    { lat: NaN, lng: 1 }, { lat: 0, lng: Infinity }, { lat: '0', lng: 0 }]) {
    assert.equal(isValidLatLng(value), false);
  }
});

test('distance uses the short path across the date line', () => {
  const a = { lat: 0, lng: 179.99 };
  const b = { lat: 0, lng: -179.99 };
  assert.equal(computeHaversineMeters(a, a), 0);
  assert.equal(computeHaversineMeters(a, b), computeHaversineMeters(b, a));
  assert.ok(Math.abs(computeHaversineMeters(a, b) - 2224) < 2);
});

test('missing route data stays unknown and unit transitions are readable', () => {
  for (const invalid of [null, undefined, -1, Infinity, NaN]) {
    assert.equal(formatDistanceMeters(invalid), null);
    assert.equal(formatDurationMillis(invalid), null);
  }
  assert.equal(formatDistanceMeters(1000), '1.0 km');
  assert.equal(formatDurationMillis(3600000), '1 hr');
  assert.equal(formatDurationMillis(3660000), '1 hr 1 min');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { authors, cutoff } from './contributors.mjs';

test('one entry per human account, with evidence for each eligible merge', () => {
  const now = new Date('2026-12-09T12:00:00Z');
  const pr = { user: { id: 1, login: 'guest', type: 'User' }, merged_at: '2025-12-09T12:00:00Z', html_url: 'a' };
  const rows = [pr, { ...pr, html_url: 'b' }, { ...pr, user: null },
    { ...pr, user: { id: 2, login: 'OWNER', type: 'User' } },
    { ...pr, user: { id: 3, login: 'helper', type: 'Bot' } },
    ...[null, '2025-12-09T11:59:59Z', '2027-01-01', 'invalid'].map(merged_at => ({ ...pr, merged_at }))];
  assert.deepEqual(authors(rows, now, 'owner'), [{ login: 'guest', links: ['a', 'b'] }]);
});
test('leap day uses the last day of February in the prior year', () => {
  assert.equal(cutoff(new Date('2028-02-29T12:00Z')).toISOString(), '2027-02-28T12:00:00.000Z');
});

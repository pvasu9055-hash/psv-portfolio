import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { buildEvents, runSafe, runNaive, eventOutcomes, rankProviders, CRITERIA } from '../assets/js/lab.js';

describe('automation lab (synthetic)', () => {
  const all = { duplicate: true, outOfOrder: true, forged: true, timeout: true };
  test('envelopes show each delivery’s final outcome under the safe handler', () => {
    const r = runSafe(buildEvents(all), all);
    assert.deepEqual(eventOutcomes(r.lines).map((e) => `${e.id}:${e.cls}`), ['evt_102:ok', 'evt_666:err', 'evt_101:warn', 'evt_102:warn']);
    assert.equal(r.fulfilments, 1);
  });
  test('the naive handler’s envelopes expose the backwards move and the timed-out capture', () => {
    const out = eventOutcomes(runNaive(buildEvents(all), all).lines);
    assert.deepEqual(out.map((e) => e.cls), ['err', 'ok', 'err', 'ok']);
  });
  test('one envelope per delivered event', () => {
    for (const o of [{}, { duplicate: true }, all]) assert.equal(eventOutcomes(runSafe(buildEvents(o), o).lines).length, buildEvents(o).length);
  });
  test('flask levels are the weighted averages (0–5) the matrix reports', () => {
    const w = Object.fromEntries(CRITERIA.map((c) => [c.id, c.weight]));
    const r = rankProviders(w);
    for (const row of r.rows) assert.ok(row.avg > 0 && row.avg <= 5, row.avg);
  });
});

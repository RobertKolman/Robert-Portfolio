import test from 'node:test';
import assert from 'node:assert/strict';
import {initialSweep, nextSweepTarget, sweepLevel} from '../src/portrait.js';

test('the portrait starts at 70% ASCII and reveals the photo before cycling', () => {
  assert.equal(sweepLevel(initialSweep), 70);
  assert.ok(sweepLevel({...initialSweep, elapsed: 100}) < 70);
  assert.equal(sweepLevel({...initialSweep, elapsed: 8000}), 10);
  assert.equal(nextSweepTarget(initialSweep.to), 90);
});

test('the portrait sweeps smoothly in both directions without overshooting', () => {
  for (const [from, to] of [[10, 90], [90, 10]]) {
    assert.equal(nextSweepTarget(from), to);
    const level = elapsed => sweepLevel({from, to, elapsed, duration: 8000});
    assert.equal(level(0), from);
    assert.ok(Math.abs(level(4000) - (from + to) / 2) < 1e-10);
    assert.ok(Math.abs(level(1000) - from) < Math.abs(level(4000) - level(3000)));
    assert.equal(level(8000), to);
    assert.equal(level(8020), to);
  }
});

test('manual transitions start at the slider position and reach pure photo or ASCII', () => {
  for (const to of [0, 100]) {
    const level = elapsed => sweepLevel({from: 51.7, to, elapsed, duration: 570});
    assert.equal(level(0), 51.7);
    assert.equal(level(570), to);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {spinFrame} from '../src/spin.js';

test('instant stop cannot win, even when everything still lines up', () => {
  assert.equal(spinFrame(0.001).score, 0);
  assert.equal(spinFrame(0).hit, false);
});

test('the return to zero takes the shorter arc on either side of the target', () => {
  const before = spinFrame(1.875);
  const after = spinFrame(2.125);
  assert.equal(before.angle, -45);
  assert.equal(after.angle, 45);
  assert.equal(before.angleError, 45);
  assert.equal(after.angleError, 45);
  assert.equal(before.score, after.score);
});

test('the wordmark fades out completely and returns without leaving the opacity range', () => {
  assert.equal(spinFrame(0).opacity, 1);
  for (const turns of [1 / 3, 1, 5 / 3]) {
    assert.equal(spinFrame(turns).opacity, 0);
    assert.equal(spinFrame(turns).opacityPercent, 0);
  }
  for (let i = 0; i <= 600; i++) {
    const frame = spinFrame(i / 120);
    assert.ok(frame.opacity >= 0 && frame.opacity <= 1);
    assert.equal(frame.opacityPercent, Math.round(frame.opacity * 100));
  }
});

test('rotation and opacity must both return to the target', () => {
  const first = spinFrame(1);
  assert.equal(first.angleError, 0);
  assert.equal(first.opacity, 0);
  assert.equal(first.score, 50);
  assert.equal(first.hit, false);
  const visible = spinFrame(2 / 3);
  assert.equal(visible.opacity, 1);
  assert.equal(visible.hit, false);
  for (const turns of [2, 4, 100]) {
    assert.equal(spinFrame(turns).score, 100);
    assert.equal(spinFrame(turns).opacityPercent, 100);
    assert.equal(spinFrame(turns).hit, true);
  }
});

test('both edges of the 12 degree target count when the text is visible', () => {
  for (const direction of [-1, 1]) {
    assert.equal(spinFrame(2 + direction * 12 / 360).hit, true);
    assert.equal(spinFrame(2 + direction * 13 / 360).hit, false);
    assert.equal(spinFrame(1 + direction * 12 / 360).hit, false);
  }
});

test('only a valid stop showing 0° and 100% earns the celebration', () => {
  for (const direction of [-1, 1]) {
    const near = spinFrame(2 + direction / 360);
    assert.equal(near.hit, true);
    assert.equal(near.angleError, 1);
    assert.equal(near.score, 99);
    const perfect = spinFrame(2 + direction * 0.4 / 360);
    assert.equal(perfect.angleError, 0);
    assert.equal(perfect.opacityPercent, 100);
    assert.equal(perfect.score, 100);
  }
  assert.equal(spinFrame(0).score, 0);
  assert.equal(spinFrame(1).score, 50);
});

test('stops equally far before and after the target get the same result', () => {
  for (const offset of [0.02, 0.05, 0.25]) {
    const before = spinFrame(2 - offset);
    const after = spinFrame(2 + offset);
    assert.equal(before.score, after.score);
    assert.equal(before.hit, offset === 0.02);
    assert.equal(before.hit, after.hit);
  }
});

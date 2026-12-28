// Simulated motion only. Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRepCounter } from './rep-counter.js';

// Small repeatable random numbers, so a failure can be reproduced.
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function simulate({ reps, repMs = 2500, top = 125, hz = 60, noise = 0.6, sign = 1, tilt = 0, stopAt = 1 }) {
  const counter = createRepCounter(), rnd = random(42), still = 1500;
  const end = still + repMs * (reps - 1 + stopAt) + (stopAt === 1 ? 800 : 0);
  let out;
  for (let t = 0; t <= end; t += 1000 / hz) {
    const p = Math.min(reps, Math.max(0, (t - still) / repMs));
    const a = top * (1 - Math.cos(2 * Math.PI * p)) / 2 * Math.PI / 180;
    const n = () => (rnd() - 0.5) * 2 * noise;
    const y = 9.81 * Math.cos(a), z = 9.81 * Math.sin(a);
    out = counter.add(t, sign * y * Math.sin(tilt) + n(), sign * y * Math.cos(tilt) + n(), sign * z + n());
  }
  return out.reps;
}

test('counts 10 normal curls', () => assert.equal(simulate({ reps: 10 }), 10));
test('counts slow curls', () => assert.equal(simulate({ reps: 8, repMs: 6000 }), 8));
test('counts fast curls', () => assert.equal(simulate({ reps: 12, repMs: 1200 }), 12));
test('works with the phone held at an angle', () => assert.equal(simulate({ reps: 10, tilt: 0.9 }), 10));
test('works when the sensor signs are flipped', () => assert.equal(simulate({ reps: 10, sign: -1 }), 10));
test('works at a low sample rate', () => assert.equal(simulate({ reps: 10, hz: 20 }), 10));
test('copes with heavy shaking', () => assert.equal(simulate({ reps: 10, noise: 4 }), 10));
test('ignores small arm swings', () => assert.equal(simulate({ reps: 10, top: 30 }), 0));
test('does not count an unfinished curl', () => assert.equal(simulate({ reps: 3, stopAt: 0.5 }), 2));
test('ignores missing sensor values', () => {
  assert.equal(createRepCounter().add(0, null, undefined, NaN).reps, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { runQuery, checkQuery, makeQuery, SUGGESTIONS, EXERCISES, MUSCLES, QUERY_SCHEMA } from './stats.js';
import { workouts, exercises, today } from './sample-data.js';

const ask = o => runQuery(makeQuery(o));
const values = a => a.chart.rows.map(r => r.value);
const texts = a => a.chart.rows.map(r => r.text);

test('sample data is complete and in date order', () => {
  assert.deepEqual(workouts.map(w => w.date), [...new Set(workouts.map(w => w.date))].sort());
  assert.ok(workouts.at(-1).date <= today);
  for (const e of workouts.flatMap(w => w.exercises)) {
    assert.ok(exercises[e.name], e.name);
    assert.ok(e.kg > 0 && e.rest > 0 && e.reps.length && e.reps.every(r => r > 0));
  }
});

test('matches the figures in the original mockup', () => {
  assert.deepEqual(values(ask({ kind: 'next_weight', exercise: 'Bench press' })), [19, 21, 22, 24, 24]);
  assert.deepEqual(texts(ask({ metric: 'estimated_max', exercise: 'Bench press', group_by: 'week', show: 'change' })),
    ['92 kg', '90 kg', '93 kg', '95 kg', '96 kg', '98 kg', '99 kg', '101 kg']);
  assert.deepEqual(values(ask({ metric: 'sets', group_by: 'muscle', show: 'highest', period: 'this_month' })), [36, 30, 22, 20, 9]);
  const rest = Object.fromEntries(ask({ metric: 'rest', group_by: 'exercise', show: 'highest' }).chart.rows.map(r => [r.label, r.text]));
  assert.deepEqual([rest['Bench press'], rest['Overhead press'], rest['Barbell row'], rest['Bicep curl']], ['2:40', '2:15', '2:05', '1:20']);
});

test('volume matches a separate sum of the raw data', () => {
  const byHand = workouts.flatMap(w => w.exercises).reduce((s, e) => s + e.kg * e.reps.reduce((a, b) => a + b, 0), 0);
  for (const group_by of ['week', 'month', 'workout', 'muscle', 'exercise']) {
    assert.equal(values(ask({ metric: 'volume', group_by, show: 'breakdown' })).reduce((a, b) => a + b, 0), byHand, group_by);
  }
});

test('counts workouts in each period', () => {
  const inside = (a, b) => workouts.filter(w => w.date >= a && w.date <= b).length;
  assert.equal(ask({ period: 'this_week' }).title, `${inside('2026-12-21', '2026-12-27')} workouts this week`);
  assert.equal(ask({ period: 'last_week' }).title, `${inside('2026-12-14', '2026-12-20')} workouts last week`);
  assert.equal(ask({ period: 'last_month' }).title, `${inside('2026-11-01', '2026-11-30')} workouts last month`);
  assert.match(ask({ period: 'custom', from: '2026-12-01', to: '2026-12-01' }).title, /^1 workout /);
});

test('picks a chart that fits the question', () => {
  assert.equal(ask({ metric: 'volume', group_by: 'week', show: 'change' }).chart.type, 'line');
  assert.equal(ask({ group_by: 'muscle', show: 'breakdown' }).chart.type, 'bar');
  assert.equal(ask({ metric: 'sets', group_by: 'muscle', show: 'share' }).chart.type, 'pie');
  assert.equal(ask({ group_by: 'muscle', show: 'share' }).chart.type, 'bar', 'workouts per muscle overlap, so no pie');
  assert.equal(ask({ period: 'this_week' }).chart, null);
});

test('says so when there is no data', () => {
  assert.equal(ask({ kind: 'not_in_data' }).chart, null);
  assert.match(ask({ period: 'custom', from: '2025-01-01', to: '2025-02-01' }).title, /No workouts/);
});

test('rejects queries it does not understand', () => {
  assert.throws(() => checkQuery(null));
  assert.throws(() => checkQuery(makeQuery({ metric: 'calories' })));
  assert.throws(() => checkQuery(makeQuery({ period: 'custom', from: '2026-02-31', to: '2026-03-01' })));
  assert.throws(() => checkQuery(makeQuery({ period: 'custom', from: '2026-12-10', to: '2026-12-01' })));
});

test('every allowed combination gives a clean answer', () => {
  const p = QUERY_SCHEMA.properties;
  for (const metric of p.metric.enum) for (const group_by of p.group_by.enum) for (const show of p.show.enum)
    for (const period of p.period.enum) for (const [muscle, exercise] of [['any', 'any'], ['Legs', 'any'], ['any', 'Squat'], ['Chest', 'Squat']]) {
      const o = { metric, group_by, show, period, muscle, exercise, ...(period === 'custom' && { from: '2026-10-01', to: '2027-01-31' }) };
      const a = ask(o), about = JSON.stringify(o);
      assert.doesNotMatch(a.title + a.text + JSON.stringify(a.chart), /NaN|undefined|Infinity|\[object/, about);
      assert.ok(a.title && a.text, about);
      if (a.chart) assert.ok(a.chart.rows.length > 1 && values(a).every(Number.isFinite), about);
    }
  for (const exercise of EXERCISES) assert.ok(ask({ kind: 'next_weight', exercise }).title);
  assert.equal(MUSCLES.length, 5);
});

test('suggested questions all have an answer and a chart', () => {
  for (const s of SUGGESTIONS) assert.ok(runQuery(s.query).chart, s.question);
});

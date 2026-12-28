// Every number Tally shows is calculated here, from the workouts in sample-data.js.
// The AI only fills in a query (see QUERY_SCHEMA). It never supplies a statistic.
// This file runs in both the browser and the server.
import { today, exercises, workouts } from './sample-data.js';

export const MUSCLES = [...new Set(Object.values(exercises).map(e => e.muscle))];
export const EXERCISES = Object.keys(exercises);

const options = {
  kind: ['stat', 'next_weight', 'not_in_data'],
  metric: ['workouts', 'sets', 'reps', 'volume', 'estimated_max', 'top_weight', 'rest', 'duration'],
  group_by: ['none', 'workout', 'week', 'month', 'muscle', 'exercise'],
  show: ['total', 'highest', 'lowest', 'change', 'breakdown', 'share'],
  muscle: ['any', ...MUSCLES],
  exercise: ['any', ...EXERCISES],
  period: ['all', 'this_week', 'last_week', 'last_2_weeks', 'last_4_weeks', 'this_month', 'last_month', 'custom']
};

// JSON Schema for the AI's reply.
export const QUERY_SCHEMA = {
  type: 'object',
  properties: {
    ...Object.fromEntries(Object.entries(options).map(([k, v]) => [k, { type: 'string', enum: v }])),
    from: { type: 'string', description: 'YYYY-MM-DD when period is custom, otherwise empty' },
    to: { type: 'string', description: 'YYYY-MM-DD when period is custom, otherwise empty' }
  },
  required: [...Object.keys(options), 'from', 'to'],
  additionalProperties: false
};

const metrics = {
  workouts: { name: 'workouts', one: 'workout', unit: '', adds: true },
  sets: { name: 'sets', one: 'set', unit: '', adds: true },
  reps: { name: 'reps', one: 'rep', unit: '', adds: true },
  volume: { name: 'training volume', unit: ' kg', adds: true, note: 'Volume is weight times reps, added up over every set.' },
  estimated_max: { name: 'estimated one-rep max', unit: ' kg', note: 'Estimated from the best set with the Epley formula.' },
  top_weight: { name: 'heaviest weight', unit: ' kg' },
  rest: { name: 'average rest between sets', unit: '' },
  duration: { name: 'average workout length', unit: ' min' }
};

const DAY = 86400000;
const ms = d => Date.parse(d + 'T00:00:00Z');
const iso = t => new Date(t).toISOString().slice(0, 10);
const addDays = (d, n) => iso(ms(d) + n * DAY);
export const weekStart = d => addDays(d, -((new Date(ms(d)).getUTCDay() + 6) % 7));
const realDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(ms(d)) && iso(ms(d)) === d;
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDate = d => `${Number(d.slice(8))} ${months[d.slice(5, 7) - 1]}`;

export function format(metric, value) {
  if (metric === 'rest') {
    const s = Math.round(value);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  const digits = metric === 'top_weight' ? 1 : 0;
  return value.toLocaleString('en-US', { maximumFractionDigits: digits }) + metrics[metric].unit;
}
const counted = (metric, v) => {
  const m = metrics[metric];
  return m.one ? `${format(metric, v)} ${v === 1 ? m.one : m.name}` : format(metric, v);
};
const upper = s => s[0].toUpperCase() + s.slice(1);
const listed = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

// The AI's reply is checked again here, so a bad one can't reach the maths.
export function checkQuery(q) {
  if (!q || typeof q !== 'object') throw new TypeError('query is missing');
  for (const [key, allowed] of Object.entries(options)) {
    if (!allowed.includes(q[key])) throw new TypeError(`query.${key} is not valid`);
  }
  if (q.period === 'custom' && !(realDate(q.from) && realDate(q.to) && q.from <= q.to)) {
    throw new TypeError('query dates are not valid');
  }
  return q;
}

function range({ period, from, to }) {
  const first = workouts[0].date, week = weekStart(today), month = today.slice(0, 8) + '01';
  const lastMonthEnd = addDays(month, -1);
  return {
    all: [first, today, `${shortDate(first)} to ${shortDate(today)}`],
    this_week: [week, today, 'this week'],
    last_week: [addDays(week, -7), addDays(week, -1), 'last week'],
    last_2_weeks: [addDays(week, -7), today, 'the last 2 weeks'],
    last_4_weeks: [addDays(week, -21), today, 'the last 4 weeks'],
    this_month: [month, today, 'this month'],
    last_month: [lastMonthEnd.slice(0, 8) + '01', lastMonthEnd, 'last month'],
    custom: [from, to, from === to ? shortDate(from || today) : `${shortDate(from || today)} to ${shortDate(to || today)}`]
  }[period];
}

function collect(from, to, muscle, exercise) {
  const out = [];
  for (const w of workouts) {
    if (w.date < from || w.date > to) continue;
    for (const e of w.exercises) {
      const m = exercises[e.name].muscle;
      if ((muscle !== 'any' && m !== muscle) || (exercise !== 'any' && e.name !== exercise)) continue;
      for (const reps of e.reps) out.push({ date: w.date, minutes: w.minutes, exercise: e.name, muscle: m, kg: e.kg, reps, rest: e.rest });
    }
  }
  return out;
}

function measure(metric, sets) {
  const total = f => sets.reduce((s, x) => s + f(x), 0);
  if (metric === 'sets') return sets.length;
  if (metric === 'reps') return total(x => x.reps);
  if (metric === 'volume') return total(x => x.kg * x.reps);
  const days = new Map(sets.map(x => [x.date, x.minutes]));
  if (metric === 'workouts') return days.size;
  if (!sets.length) return null;
  if (metric === 'estimated_max') return Math.max(...sets.map(x => x.kg * (30 + x.reps) / 30));
  if (metric === 'top_weight') return Math.max(...sets.map(x => x.kg));
  if (metric === 'rest') return total(x => x.rest) / sets.length;
  return [...days.values()].reduce((a, b) => a + b, 0) / days.size;
}

function groupsFor(by, sets, from, to, muscle, exercise) {
  if (by === 'muscle') return MUSCLES.filter(m => muscle === 'any' || m === muscle).map(m => [m, m, sets.filter(s => s.muscle === m)]);
  if (by === 'exercise') {
    return EXERCISES.filter(e => (exercise === 'any' || e === exercise) && (muscle === 'any' || exercises[e].muscle === muscle))
      .map(e => [e, e, sets.filter(s => s.exercise === e)]);
  }
  if (by === 'workout') return [...new Set(sets.map(s => s.date))].map(d => [shortDate(d), shortDate(d), sets.filter(s => s.date === d)]);
  // Weeks and months outside the data are left out. Empty ones inside it count as zero.
  const start = from < workouts[0].date ? workouts[0].date : from, end = to > today ? today : to, out = [];
  if (by === 'week') {
    for (let d = weekStart(start); d <= end; d = addDays(d, 7)) {
      out.push([shortDate(d), `the week of ${shortDate(d)}`, sets.filter(s => weekStart(s.date) === d)]);
    }
  } else {
    for (let d = start.slice(0, 7); d <= end.slice(0, 7);) {
      const [y, m] = d.split('-').map(Number), key = d;
      out.push([months[m - 1], `${months[m - 1]} ${y}`, sets.filter(s => s.date.startsWith(key))]);
      d = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
    }
  }
  return out;
}

const chartOf = (type, metric, rows) => ({
  type, metric, label: upper(metrics[metric].name),
  rows: rows.map(r => ({ label: r.label, value: r.value, text: format(metric, r.value) }))
});

// More than six slices are hard to read, so the smallest become "Other".
const topFew = rows => rows.length <= 6 ? rows
  : [...rows.slice(0, 5), { label: 'Other', value: rows.slice(5).reduce((s, r) => s + r.value, 0) }];

export function notInData() {
  return {
    title: 'The sample data can’t answer that',
    text: `It covers workouts from ${shortDate(workouts[0].date)} to ${shortDate(today)}: exercises, sets, reps, weight, rest and workout length. Try asking about one of those.`,
    chart: null
  };
}

function nextWeight(exercise) {
  if (exercise === 'any') exercise = EXERCISES[0];
  const { target } = exercises[exercise];
  const all = workouts.flatMap(w => w.exercises.filter(e => e.name === exercise).map(e => ({ date: w.date, ...e })));
  const [before, last] = all.slice(-2);
  const hit = s => s.reps.every(r => r >= target);
  const ready = before.kg === last.kg && hit(before) && hit(last);
  const name = exercise.toLowerCase();
  const rows = all.filter(s => s.kg === last.kg).slice(-5)
    .map(s => ({ label: shortDate(s.date), value: s.reps.reduce((a, b) => a + b, 0) }));
  return {
    title: ready ? `Go to ${last.kg + 2.5} kg on ${name} next session` : `Stay at ${last.kg} kg on ${name} for now`,
    text: (ready
      ? `You hit ${target} reps on every set at ${last.kg} kg in your last two sessions.`
      : `Tally suggests adding weight after two sessions in a row with ${target} reps on every set. Last time you did ${listed(last.reps)}.`)
      + ` Total reps per session at ${last.kg} kg:`,
    chart: chartOf('bar', 'reps', rows)
  };
}

export function runQuery(query) {
  let { kind, metric, group_by: by, show, muscle, exercise, period, from, to } = checkQuery(query);
  if (kind === 'not_in_data') return notInData();
  if (kind === 'next_weight') return nextWeight(exercise);

  const m = metrics[metric];
  // Weights of different exercises can't be compared, so list them separately.
  if (['estimated_max', 'top_weight'].includes(metric) && exercise === 'any' && by !== 'exercise') { by = 'exercise'; show = 'breakdown'; }
  if (show === 'change' && !['week', 'month', 'workout'].includes(by)) by = 'week';
  if (show !== 'total' && by === 'none') by = 'week';

  const [start, end, when] = range({ period, from, to });
  const sets = collect(start, end, muscle, exercise);
  const subject = exercise !== 'any' ? exercise : muscle !== 'any' ? muscle : '';
  const what = subject ? `${subject.toLowerCase()} ${m.name}` : m.name;
  const inside = /^(this|last) /.test(when) ? when : /^the last/.test(when) ? `in ${when}` : `from ${when}`;
  if (!sets.length) {
    return {
      title: `No ${subject ? subject.toLowerCase() + ' ' : ''}workouts in that period`,
      text: `The sample data covers ${shortDate(workouts[0].date)} to ${shortDate(today)}.`,
      chart: null
    };
  }

  const total = measure(metric, sets);
  const rows = by === 'none' ? [] : groupsFor(by, sets, start, end, muscle, exercise)
    .map(([label, long, s]) => ({ label, long, value: measure(metric, s) }))
    .filter(r => r.value !== null);
  const overTime = ['week', 'month', 'workout'].includes(by);
  const note = m.note ? ` ${m.note}` : '';
  const ranked = [...rows].sort((a, b) => b.value - a.value);
  const summary = m.one ? `${counted(metric, total)}${subject ? ` for ${subject.toLowerCase()}` : ''} ${inside}.`
    : `${upper(what)} ${inside}: ${format(metric, total)}.`;

  if (rows.length < 2) {
    return { title: m.one ? summary.slice(0, -1) : `${upper(what)}: ${format(metric, total)}`, text: `${shortDate(start)} to ${shortDate(end)}.${note}`, chart: null };
  }

  if (show === 'highest' || show === 'lowest') {
    const best = show === 'highest' ? ranked[0].value : ranked.at(-1).value;
    const winners = rows.filter(r => r.value === best);
    const shown = overTime ? (show === 'highest' ? ranked.slice(0, 5) : ranked.slice(-5).reverse()) : ranked;
    const list = overTime && rows.length > shown.length ? ` The ${shown.length} ${show}:` : '';
    const rank = !m.adds ? upper(show) : show === 'highest' ? 'Most' : m.one ? 'Fewest' : 'Least';
    return {
      title: winners.length > 3 ? `${winners.length} tied, with ${counted(metric, best)} each`
        : `${upper(listed(winners.map(r => r.long)))}, with ${counted(metric, best)}${winners.length > 1 ? ' each' : ''}`,
      text: `${rank} ${what} ${inside}.${note}${list}`,
      chart: chartOf('bar', metric, shown)
    };
  }

  if (show === 'change') {
    const a = rows[0], b = rows.at(-1);
    // Subtract the rounded figures, so the sum matches what the reader sees.
    const step = metric === 'top_weight' ? 10 : 1, round = v => Math.round(v * step) / step;
    const diff = round(b.value) - round(a.value);
    const pct = a.value ? ` (${Math.abs(Math.round(diff / a.value * 100))}%)` : '';
    const same = format(metric, a.value) === format(metric, b.value);
    return {
      title: same ? `${upper(what)} is the same as at the start` : `${upper(what)} is ${diff > 0 ? 'up' : 'down'} ${format(metric, Math.abs(diff))}${pct}`,
      text: `From ${format(metric, a.value)} in ${by === 'workout' ? `the ${a.label} workout` : a.long} to ${format(metric, b.value)} in ${by === 'workout' ? `the ${b.label} workout` : b.long}.${note}`,
      chart: chartOf('line', metric, rows)
    };
  }

  // Shares only make sense when the parts add up. One workout can train several
  // muscles, so workouts per muscle or exercise do not.
  const pie = show === 'share' && m.adds && !overTime && metric !== 'workouts';
  if (pie) {
    const top = ranked[0];
    return {
      title: `${top.long} gets the biggest share, at ${Math.round(top.value / total * 100)}%`,
      text: `${summary}${note}`,
      chart: chartOf('pie', metric, by === 'exercise' ? topFew(ranked) : rows)
    };
  }
  return {
    title: m.adds ? summary.slice(0, -1) : `${upper(what)} by ${by}`,
    text: `${m.adds ? `Split by ${by}.` : `${upper(inside)}.`}${note}`,
    chart: chartOf(overTime ? 'line' : 'bar', metric, overTime ? rows : ranked)
  };
}

// One-click questions on the home screen. They run through the same calculations
// as typed ones, but need no AI because the query is already known.
const q = o => ({ kind: 'stat', metric: 'workouts', group_by: 'none', show: 'total', muscle: 'any', exercise: 'any', period: 'all', from: '', to: '', ...o });
export const SUGGESTIONS = [
  { question: 'How has my training volume changed?', query: q({ metric: 'volume', group_by: 'week', show: 'change' }) },
  { question: 'Which muscle did I train most this month?', query: q({ metric: 'sets', group_by: 'muscle', show: 'highest', period: 'this_month' }) },
  { question: 'What was my best workout?', query: q({ metric: 'volume', group_by: 'workout', show: 'highest' }) },
  { question: 'How are my sets split between muscles?', query: q({ metric: 'sets', group_by: 'muscle', show: 'share' }) },
  { question: 'When should I add weight on bench?', query: q({ kind: 'next_weight', exercise: 'Bench press' }) }
];
export const makeQuery = q;

import { SUGGESTIONS, format, makeQuery, runQuery, shortDate, weekStart } from './stats.js';
import { today, workouts } from './sample-data.js';
import { drawChart } from './charts.js';

const $ = s => document.querySelector(s);
const panel = $('#answer'), input = $('#question'), send = $('#send');
let latest = 0;

function show(question, { title, text = '', chart = null }, { busy = false, move = true } = {}) {
  panel.classList.toggle('busy', busy);
  panel.setAttribute('aria-busy', busy);
  $('.asked').textContent = question;
  $('#answer h2').textContent = title;
  $('.detail').textContent = text;
  drawChart($('.chart'), chart);
  document.querySelectorAll('#suggestions button').forEach(b => b.setAttribute('aria-pressed', b.textContent === question));
  if (busy) return;
  panel.classList.remove('new');
  void panel.offsetWidth; // restarts the entrance animation
  panel.classList.add('new');
  if (move && panel.getBoundingClientRect().bottom > innerHeight) {
    panel.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}

async function ask(question) {
  const id = ++latest;
  send.disabled = true;
  show(question, { title: 'Working it out…' }, { busy: true });
  let result;
  try {
    const res = await fetch('api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question }) });
    const body = await res.json().catch(() => null);
    result = body?.answer || {
      title: 'No answer this time',
      text: body?.error?.message || 'Typed questions need Tally’s server, and it isn’t running here. The suggested questions still work.'
    };
  } catch {
    result = { title: 'Can’t reach Tally’s server', text: 'Check that it’s running, then ask again. The suggested questions still work.' };
  }
  if (id !== latest) return; // a newer question has replaced this one
  send.disabled = false;
  show(question, result);
}

$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const question = input.value.trim();
  if (question) ask(question); else input.focus();
});

$('#suggestions').append(...SUGGESTIONS.map(s => {
  const li = document.createElement('li'), b = document.createElement('button');
  b.type = 'button';
  b.textContent = s.question;
  b.onclick = () => { latest++; send.disabled = false; show(s.question, runQuery(s.query)); };
  li.append(b);
  return li;
}));

function drawWeek() {
  const start = weekStart(today);
  const count = workouts.filter(w => w.date >= start && w.date <= today).length;
  const groups = Math.ceil(count / 5);
  $('#marks').setAttribute('viewBox', `0 0 ${Math.max(1, groups) * 120} 100`);
  $('#marks').innerHTML = Array.from({ length: count }, (_, i) => {
    const x = Math.floor(i / 5) * 120, k = i % 5;
    return `<path d="${k < 4 ? `M${x + 16 + k * 24} ${8 + k % 2 * 4}l-2 ${84 - k % 2 * 5}` : `M${x + 6} 76L${x + 104} 26`}"/>`;
  }).join('');
  $('#count').textContent = `${count} workouts since Monday`;

  const weeks = runQuery(makeQuery({ metric: 'volume', group_by: 'week', show: 'change', period: 'last_2_weeks' })).chart.rows;
  const [before, now] = weeks, diff = Math.round(now.value) - Math.round(before.value);
  $('#volume').textContent = now.text;
  $('#compare').textContent = `lifted in total, ${diff === 0 ? 'the same as' : `${format('volume', Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than`} last week`;

  $('#latest').append(...workouts.slice(-3).reverse().map(w => {
    const li = document.createElement('li'), what = document.createElement('span');
    li.textContent = `${shortDate(w.date)}, ${w.minutes} minutes`;
    what.textContent = w.exercises.map(e => e.name).join(', ');
    li.append(document.createElement('br'), what);
    return li;
  }));
}

drawWeek();
show(SUGGESTIONS[0].question, runQuery(SUGGESTIONS[0].query), { move: false });

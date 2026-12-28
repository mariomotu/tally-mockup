// Draws the chart in an answer. Values come from stats.js and are never changed here.
const COLORS = ['#c4122d', '#1f6fb5', '#d99a00', '#2b8a5a', '#7a4fb0', '#77696c'];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let observer;

// Round steps that cover the range, such as 9,000 / 12,000 / 15,000.
export function ticks(min, max, count = 4) {
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / count, power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find(n => n * power >= raw) * power;
  const out = [];
  for (let v = Math.floor(min / step) * step; ; v += step) {
    out.push(Number(v.toFixed(6)));
    if (v >= max) return out;
  }
}

const seconds = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function line(box, { rows, label, metric }) {
  const plot = document.createElement('div');
  plot.className = 'plot';
  box.append(plot);
  const values = rows.map(r => r.value), scale = ticks(Math.min(...values), Math.max(...values));
  const low = scale[0], high = scale.at(-1), last = rows.length - 1;

  const draw = () => {
    const W = plot.clientWidth, H = 260, L = 58, R = 22, T = 40, B = 30;
    if (!W) return;
    const x = i => L + (W - L - R) * i / last, y = v => H - B - (H - T - B) * (v - low) / (high - low);
    const every = Math.ceil(rows.length / Math.max(2, Math.floor((W - L - R) / 62)));
    plot.innerHTML = `<svg height="${H}" role="img" aria-label="${esc(`${label}, from ${rows[0].text} (${rows[0].label}) to ${rows[last].text} (${rows[last].label})`)}">
      ${scale.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${metric === 'rest' ? seconds(v) : v.toLocaleString('en-US')}</text>`).join('')}
      ${rows.map((r, i) => (last - i) % every ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === last ? 'end' : 'middle'}" ${i === last ? `dx="${R}"` : ''}>${esc(r.label)}</text>`).join('')}
      <path class="path" d="M${rows.map((r, i) => `${x(i)} ${y(r.value)}`).join('L')}"/>
      ${rows.map((r, i) => `<circle class="dot" cx="${x(i)}" cy="${y(r.value)}" r="5"/>`).join('')}
      <text class="value" x="${W - R + 16}" y="${y(rows[last].value) + (rows[last - 1].value > rows[last].value ? 24 : -14)}" text-anchor="end">${esc(rows[last].text)}</text>
      <line class="cross" y1="${T - 8}" y2="${H - B}" visibility="hidden"/></svg><div class="tip" hidden></div>`;
    const cross = plot.querySelector('.cross'), tip = plot.querySelector('.tip');
    plot.onpointermove = plot.onpointerdown = e => {
      const at = e.clientX - plot.getBoundingClientRect().left;
      const i = Math.min(last, Math.max(0, Math.round((at - L) / (W - L - R) * last)));
      cross.setAttribute('x1', x(i));
      cross.setAttribute('x2', x(i));
      cross.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.textContent = `${rows[i].label}: ${rows[i].text}`;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(W - half, Math.max(half, x(i)))}px`;
    };
    plot.onpointerleave = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
  };
  observer = new ResizeObserver(draw);
  observer.observe(plot);
}

function bar(box, { rows }) {
  const max = Math.max(...rows.map(r => r.value)) || 1;
  const list = document.createElement('ul');
  list.className = 'bars';
  list.innerHTML = rows.map(r => `<li><span>${esc(r.label)}</span><i style="width:${r.value / max * 100}%"></i><b>${esc(r.text)}</b></li>`).join('');
  box.append(list);
}

function pie(box, { rows, label }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  const point = share => { const a = share * 2 * Math.PI; return `${(100 + 98 * Math.sin(a)).toFixed(2)} ${(100 - 98 * Math.cos(a)).toFixed(2)}`; };
  let from = 0;
  const slices = rows.map((r, i) => {
    const share = r.value / total, start = from;
    from += share;
    if (!share) return '';
    // A full circle can't be drawn as one arc.
    if (share === 1) return `<circle data-i="${i}" cx="100" cy="100" r="98" fill="${COLORS[i]}"/>`;
    return `<path data-i="${i}" fill="${COLORS[i]}" d="M100 100L${point(start)}A98 98 0 ${share > 0.5 ? 1 : 0} 1 ${point(from)}Z"/>`;
  }).join('');
  const wrap = document.createElement('div');
  wrap.className = 'pie';
  wrap.innerHTML = `<div class="plot"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(`${label} split between ${rows.map(r => r.label).join(', ')}`)}">${slices}</svg></div>
    <ul>${rows.map((r, i) => `<li data-i="${i}"><i style="background:${COLORS[i]}"></i><span>${esc(r.label)}</span><b>${Math.round(r.value / total * 100)}% (${esc(r.text)})</b></li>`).join('')}</ul>`;
  wrap.onpointerover = e => {
    const i = e.target.closest('[data-i]')?.dataset.i;
    wrap.querySelectorAll('svg [data-i]').forEach(s => s.classList.toggle('fade', i !== undefined && s.dataset.i !== i));
  };
  wrap.onpointerleave = () => wrap.querySelectorAll('.fade').forEach(s => s.classList.remove('fade'));
  box.append(wrap);
}

export function drawChart(box, chart) {
  observer?.disconnect();
  box.replaceChildren();
  if (!chart) return;
  ({ line, bar, pie })[chart.type](box, chart);
  if (chart.type !== 'line') return;
  // Bars and pies already show every number. A line gets a table.
  const more = document.createElement('details');
  more.innerHTML = `<summary>Show the numbers</summary><table>${chart.rows.map(r => `<tr><th scope="row">${esc(r.label)}</th><td>${esc(r.text)}</td></tr>`).join('')}</table>`;
  box.append(more);
}

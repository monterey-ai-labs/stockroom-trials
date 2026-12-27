// One graph. Drag the two handles to choose when you bought and sold, and everything follows.
// The numbers are in data.json: for each idea, its return and the index's for every period.

const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const S = (tag, at = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; return e; };

const START = 10000;
const money = v => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `$${(v / 1e6).toFixed(v < 1e7 ? 2 : 1)} million` : `$${Math.round(v / (v < 1000 ? 1 : 100)) * (v < 1000 ? 1 : 100)}`.replace(/\B(?=(\d{3})+$)/g, ','));
const short = v => (v >= 1e9 ? `$${+(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${+(v / 1e6).toFixed(1)}M` : v >= 1000 ? `$${+(v / 1000).toFixed(1)}K` : `$${Math.round(v)}`);
const pct = (v, d = 1) => `${v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(d)}%`;
const when = m => new Date(`${m}-15`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

const data = await fetch('data.json').then(r => r.json());
document.title = data.title;
for (const i of data.ideas) {
  // Running totals make any stretch a subtraction.
  i.a = [0]; i.b = [0];
  i.mine.forEach((r, k) => { i.a.push(i.a[k] + Math.log1p(Math.max(-0.999, r))); i.b.push(i.b[k] + Math.log1p(r === r ? i.index[k] : 0)); });
  i.at = [i.start, ...i.dates];
  i.years = k => k / i.every;
}
let idea = data.ideas[0], from = 0, to = idea.at.length - 1, look = null;

function choose(next) {
  idea = next; from = Math.max(0, idea.at.indexOf(idea.from)); to = idea.at.length - 1; look = null;
  $('ideas').replaceChildren(...(data.ideas.length < 2 ? [] : data.ideas.map(i => {
    const b = el('button', { type: 'button', role: 'tab', textContent: i.name, onclick: () => choose(i) });
    b.setAttribute('aria-selected', String(i === idea));
    return b;
  })));
  $('rule').textContent = idea.rule;
  $('now').replaceChildren(...(idea.now ? [el('strong', { textContent: `${idea.now[0]} ` }), idea.now[1]] : []));
  $('check').replaceChildren(...(idea.check ? [el('strong', { textContent: `${idea.check[0]} ` }), idea.check[1]] : []));
  $('how').replaceChildren(...[...(idea.how ?? []), ...data.how].map(t => el('p', { textContent: t })), ...(data.more ? [el('p', {}, el('a', { href: data.more[1], textContent: data.more[0] }))] : []));
  draw();
}

const worst = (x, i, j) => { let high = x[i], w = 0; for (let k = i; k <= j; k++) { high = Math.max(high, x[k]); w = Math.min(w, x[k] - high); } return Math.exp(w) - 1; };

function words() {
  const end = look ?? to, grow = x => START * Math.exp(x[end] - x[from]), y = idea.years(end - from), a = grow(idea.a), b = grow(idea.b);
  const line = (cls, value, name) => el('div', { className: cls }, el('b', { textContent: money(value) }), el('span', { textContent: name }));
  $('money').replaceChildren(el('p', { textContent: `$10,000 invested from ${when(idea.at[from])} to ${data.live && end === idea.at.length - 1 ? 'now' : when(idea.at[end])}` }), el('div', { className: 'pair' }, line('mine', a, idea.name), line('index', b, idea.vs ?? 'S&P 500')));
  const rate = v => (y >= 1 ? pct((v / START) ** (1 / y) - 1) : pct(v / START - 1));
  // How often it was ahead over every stretch of the same length, inside the chosen dates.
  const n = [5, 3, 1].map(v => v * idea.every).find(v => end - from >= v * 1.6), all = [];
  if (n) for (let k = from; k + n <= end; k++) all.push(idea.a[k + n] - idea.a[k] > idea.b[k + n] - idea.b[k]);
  const fact = (name, x, z) => el('div', {}, el('dt', { textContent: name }), el('dd', {}, el('b', { textContent: x }), z ? el('span', { textContent: ` vs ${z}` }) : null));
  $('facts').replaceChildren(fact(y >= 1 ? 'Growth a year' : 'Growth', rate(a), rate(b)), fact('Worst fall', pct(worst(idea.a, from, end), 0), pct(worst(idea.b, from, end), 0)),
    n ? fact(`${{ 5: 'Five', 3: 'Three', 1: 'One' }[n / idea.every]}-year stretches won`, pct(all.filter(Boolean).length / all.length, 0)) : null);
}

let area;
function draw() {
  const box = $('chart'), W = Math.max(300, box.clientWidth), H = Math.max(230, Math.min(400, innerHeight * 0.46)), L = 52, R = 14, T = 12, B = 34, n = idea.at.length - 1;
  const at = x => k => START * Math.exp(x[k] - x[from]), A = at(idea.a), Z = at(idea.b);
  let lo = Infinity, hi = 0;
  for (let k = 0; k <= n; k++) { lo = Math.min(lo, A(k), Z(k)); hi = Math.max(hi, A(k), Z(k)); }
  const l0 = Math.log(lo), l1 = Math.log(hi), pad = (l1 - l0) * 0.07 + 0.02;
  const x = k => L + (k / n) * (W - L - R), y = v => T + (1 - (Math.log(v) - l0 + pad) / (l1 - l0 + 2 * pad)) * (H - T - B);
  area = { L, R, W, n };
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
  const clip = S('clipPath', { id: 'inside' }); clip.append(S('rect', { x: L, y: T - 4, width: W - L - R + 6, height: H - T - B + 8 })); svg.append(clip);
  let last = 1e9;
  for (let p = 0; p < 10; p++) for (const k of l1 - l0 > 4.5 ? [1] : l1 - l0 > 2 ? [1, 3] : [1, 1.5, 2, 3, 5, 7]) {
    const v = k * 10 ** p, h = y(v);
    if (h > H - B || h < T || last - h < 26) continue;
    last = h; svg.append(S('line', { x1: L, x2: W - R, y1: h, y2: h, class: 'grid' }), S('text', { x: L - 9, y: h + 4, 'text-anchor': 'end' }, short(v)));
  }
  let gone = -99;
  idea.at.forEach((m, k) => { if ((k === 0 || idea.at[k - 1].slice(0, 4) !== m.slice(0, 4)) && k && x(k) - gone > Math.max(54, W / 11) && x(k) < W - 26) { gone = x(k); svg.append(S('text', { x: x(k), y: H - 6, 'text-anchor': 'middle' }, m.slice(0, 4))); } });
  const lines = S('g', { 'clip-path': 'url(#inside)' });
  const trace = (f, i, j, cls) => { let d = ''; for (let k = i; k <= j; k++) d += `${k === i ? 'M' : 'L'}${x(k).toFixed(1)} ${y(Math.max(1e-6, f(k))).toFixed(1)}`; lines.append(S('path', { d, class: cls })); };
  for (const [f, c] of [[Z, 'index'], [A, 'mine']]) { if (from) trace(f, 0, from, `${c} off`); if (to < n) trace(f, to, n, `${c} off`); trace(f, from, to, c); }
  svg.append(lines);
  if (look !== null) svg.append(S('line', { x1: x(look), x2: x(look), y1: T, y2: H - B, class: 'look' }), S('circle', { cx: x(look), cy: y(Z(look)), r: 4.5, class: 'dot index' }), S('circle', { cx: x(look), cy: y(A(look)), r: 4.5, class: 'dot mine' }));
  for (const [k, name] of [[from, 'Bought'], [to, 'Sold']]) {
    const g = S('g', { class: 'handle', tabindex: 0, role: 'slider', 'aria-label': name, 'aria-valuemin': 0, 'aria-valuemax': n, 'aria-valuenow': k, 'aria-valuetext': when(idea.at[k]), 'data-end': name });
    g.append(S('line', { x1: x(k), x2: x(k), y1: T, y2: H - B }), S('rect', { x: x(k) - 10, y: H - B - 13, width: 20, height: 26, rx: 10 }), S('path', { d: `M${x(k) - 2.5} ${H - B - 5}v10M${x(k) + 2.5} ${H - B - 5}v10` }), S('rect', { x: x(k) - 22, y: T, width: 44, height: H - T, class: 'grab' }));
    svg.append(g);
  }
  const had = document.activeElement?.dataset?.end;
  box.replaceChildren(svg);
  if (had) box.querySelector(`[data-end=${had}]`)?.focus({ preventScroll: true });
  words();
}

const least = () => Math.max(2, Math.round(idea.every / 2));
function move(end, k) {
  k = Math.max(0, Math.min(idea.at.length - 1, k));
  if (end === 'Bought') from = Math.min(k, to - least()); else to = Math.max(k, from + least());
  draw();
}

let held = null;
const spot = e => { const r = $('chart').firstChild.getBoundingClientRect(); return Math.round(((e.clientX - r.left) * (area.W / r.width) - area.L) / (area.W - area.L - area.R) * area.n); };
$('chart').addEventListener('pointerdown', e => {
  const k = spot(e), g = e.target.closest('.handle');
  // The handles can sit close together, so take whichever is nearer.
  held = g ? (Math.abs(k - from) <= Math.abs(k - to) ? 'Bought' : 'Sold') : null;
  if (held) { look = null; $('chart').setPointerCapture(e.pointerId); $('chart').classList.add('dragging'); e.preventDefault(); } else hover(e);
});
const hover = e => { const k = spot(e), next = k > from && k < to && !e.target.closest('.handle') ? k : null; if (next !== look) { look = next; draw(); } };
$('chart').addEventListener('pointermove', e => (held ? move(held, spot(e)) : hover(e)));
for (const t of ['pointerup', 'pointercancel']) $('chart').addEventListener(t, () => { held = null; $('chart').classList.remove('dragging'); });
$('chart').addEventListener('pointerleave', () => { if (!held && look !== null) { look = null; draw(); } });
$('chart').addEventListener('keydown', e => {
  const end = e.target.dataset?.end, step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -idea.every, PageUp: idea.every }[e.key];
  if (end && step) { e.preventDefault(); move(end, (end === 'Bought' ? from : to) + step); }
});
let wide = 0;
new ResizeObserver(() => { const w = $('chart').clientWidth; if (Math.abs(w - wide) > 2) { wide = w; draw(); } }).observe($('chart'));

choose(idea);

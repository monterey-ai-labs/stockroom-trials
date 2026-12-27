import { hypotheses, floors, overlays } from './ideas.js'
import { stats, rule, compound, mean } from './calc.js'

const $ = (id) => document.getElementById(id)
const escape = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const pct = (v) => (v == null ? '—' : (v < 0 ? '−' : '+') + (100 * Math.abs(v)).toFixed(1) + '%')
const pp = (v) => (v == null ? '—' : (v < 0 ? '−' : '+') + (100 * Math.abs(v)).toFixed(1) + ' pp')
const stamp = (d) =>
  new Date(d).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
let data,
  id,
  windowName = 'late',
  from,
  to,
  fee,
  loss,
  current,
  selected,
  dates
const titleOf = (item) => hypotheses[item.h][0]
const textOf = (item) => rule(item, hypotheses, floors, overlays)
const strip = (values, n) => values.filter((_, i) => i !== n)
const passed = (item) => item.tests?.every(Boolean)
const details = {
  17: [
    'Inventory up more than 20% year over year',
    'Cash also grew year over year',
    'Price rose in the signal quarter',
  ],
  14: [
    'Cash exceeds 20% of assets',
    'Cash grew more than 20% in a year',
    'Current assets exceed current liabilities',
  ],
  21: [
    'Cash grew more than 5% in a year',
    'Receivables grew more than 10%',
    'Cash grew faster than receivables',
  ],
}

function render() {
  from = windowName === 'late' ? data.split : 0
  to = windowName === 'early' ? data.split : data.dates.length
  dates = [from ? data.dates[from - 1] : data.start, ...data.dates.slice(from, to)]
  fee = +$('fees').value
  loss = +$('loss').value
  selected = data.trials[id]
  current = stats(selected.q.slice(from, to), fee, loss)
  $('picks').replaceChildren()
  for (const [index, key] of data.winners.entries()) {
    const item = data.trials[key]
    const button = document.createElement('button')
    button.innerHTML =
      '<b>0' +
      (index + 1) +
      '</b>' +
      titleOf(item) +
      '<span>' +
      pct(stats(item.q.slice(from, to), fee, loss).total) +
      '</span>'
    button.classList.toggle('active', id === key)
    button.setAttribute('aria-pressed', id === key ? 'true' : 'false')
    button.onclick = () => {
      id = key
      render()
    }
    $('picks').append(button)
  }
  $('title').textContent = titleOf(selected)
  $('rule-label').textContent = 'Trial ' + String(id + 1).padStart(3, '0') + ' / 480'
  $('reason').textContent = hypotheses[selected.h][2]
  const terms = details[selected.h] ? [...details[selected.h]] : hypotheses[selected.h][1].split(' AND ')
  terms.push('Market cap above $' + floors[selected.floor])
  if (selected.overlay)
    terms.push(
      ['', 'Share price above $10', 'Exclude healthcare', 'Exclude financials and real estate'][
        selected.overlay
      ],
    )
  $('conditions').innerHTML = terms.map((t) => '<div class="condition">' + escape(t) + '</div>').join('')
  $('numbers').innerHTML = [
    ['Screen', current.total],
    ['Eligible stocks', current.base],
  ]
    .map(([t, v]) => '<div><span>' + t + '</span><strong>' + pct(v) + '</strong></div>')
    .join('')
  $('caption').textContent =
    stamp(dates[0]) +
    ' – ' +
    stamp(dates.at(-1)) +
    ' · ' +
    current.wins +
    ' of ' +
    current.path.length +
    ' quarters ahead · ' +
    current.avg.toFixed(1) +
    ' matches per active quarter'
  $('positions').textContent = data.holdings[id] ? 'Quarterly holdings ↗' : 'Quarterly results ↗'
  const remaining = strip(current.path, current.best)
  const tight = stats(selected.q.slice(from, to), 50, -0.3)
  const cards = [
    [
      'Skip best relative quarter',
      compound(remaining.map((p) => p.s)),
      compound(remaining.map((p) => p.b)),
    ],
    ['Higher costs and exit losses', tight.total, tight.base],
  ]
  if (data.holdings[id]) {
    const returns = data.holdings[id].slice(from, to).map((group) => {
      const net = group.map((r) =>
        r[2] === 'unfilled' ? 0 : (1 + (r[2] ?? loss)) * (1 - fee / 10000) ** 2 - 1,
      )
      if (!net.length) return 0
      return mean(strip(net, net.indexOf(Math.max(...net)))) ?? 0
    })
    cards.unshift(['Drop top stock each quarter', compound(returns), current.base])
  }
  $('checks').innerHTML =
    cards
      .map(
        ([name, r, b]) =>
          '<div class="check">' +
          name +
          '<strong class="' +
          (r < b ? 'negative' : '') +
          '">' +
          pct(r) +
          '</strong><small>vs. ' +
          pct(b) +
          ' eligible</small></div>',
      )
      .join('') +
    '<div class="check">Against sector &amp; size peers<strong class="' +
    (current.peer < 0 ? 'negative' : '') +
    '">' +
    pp(current.peer) +
    '</strong><small>Avg. quarter · ' +
    current.pairs +
    ' paired positions</small></div>'
  $('warning').textContent =
    (current.active < current.path.length
      ? current.path.length - current.active + ' empty quarters held cash. '
      : '') +
    current.unknown +
    ' unknown exits and ' +
    current.unfilled +
    ' unfilled entries. Stress case uses 0.5% each way and a 30% loss on missing exits. Peer gap uses original costs and flat missing exits.'
  draw()
}

function draw() {
  if (!current) return
  const plot = $('chart'),
    box = plot.getBoundingClientRect(),
    w = box.width,
    h = box.height
  const left = 43,
    right = w - 12,
    bottom = h - 26
  const pts = [{ s: 0, b: 0 }]
  for (const p of current.path)
    pts.push({ s: (1 + pts.at(-1).s) * (1 + p.s) - 1, b: (1 + pts.at(-1).b) * (1 + p.b) - 1 })
  const values = pts.flatMap((p) => [p.s, p.b])
  const lo = Math.min(0, ...values),
    hi = Math.max(0.01, ...values)
  const rough = (hi - lo) / 4,
    unit = 10 ** Math.floor(Math.log10(rough))
  const stride = unit * [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10].find((n) => n * unit >= rough)
  const top = Math.ceil(hi / stride) * stride,
    base = Math.floor(lo / stride) * stride
  const x = (i) => left + ((right - left) * i) / (pts.length - 1)
  const y = (v) => bottom - ((bottom - 9) * (v - base)) / (top - base)
  const grid = []
  for (let v = base; v < top + stride / 10; v += stride) {
    grid.push(
      '<path d="M' +
        left +
        ' ' +
        y(v) +
        'H' +
        right +
        '" stroke="#dce6e0" stroke-dasharray="4 4"/><text x="' +
        (left - 8) +
        '" y="' +
        (y(v) + 4) +
        '" text-anchor="end">' +
        Math.round(v * 1000) / 10 +
        '%</text>',
    )
  }
  const ticks = Math.max(2, Math.min(7, Math.floor(w / 89)))
  for (let i = 0; i <= ticks; i++) {
    const t = Math.round(((pts.length - 1) * i) / ticks)
    grid.push(
      '<text x="' +
        x(t) +
        '" y="' +
        (h - 4) +
        '" text-anchor="' +
        (!i ? 'start' : i === ticks ? 'end' : 'middle') +
        '">' +
        stamp(dates[t]) +
        '</text>',
    )
  }
  const line = (k) => pts.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p[k])).join('')
  const dot = (k, c) =>
    '<circle cx="' +
    right +
    '" cy="' +
    y(pts.at(-1)[k]) +
    '" r="4.7" fill="' +
    c +
    '" stroke="white" stroke-width="2"/>'
  plot.innerHTML =
    '<defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#1eab72" stop-opacity=".22"/><stop offset="100%" stop-color="#1eab72" stop-opacity="0"/></linearGradient></defs>' +
    grid.join('') +
    '<path d="' +
    line('s') +
    'V' +
    bottom +
    'H' +
    left +
    'Z" fill="url(#area)"/>' +
    '<path d="' +
    line('b') +
    '" stroke="#c47b38" stroke-width="2" fill="none" stroke-dasharray="7 5"/>' +
    '<path d="' +
    line('s') +
    '" stroke="#067351" stroke-width="3" fill="none" stroke-linejoin="round"/>' +
    dot('b', '#c47b38') +
    dot('s', '#067351') +
    '<g id="cursor"></g>'
  const hover = $('hover')
  const closest = (e) =>
    Math.max(
      0,
      Math.min(
        pts.length - 1,
        Math.round(
          ((e.clientX - plot.getBoundingClientRect().left - left) / (right - left)) * (pts.length - 1),
        ),
      ),
    )
  plot.onpointermove = (e) => {
    const i = closest(e),
      p = pts[i]
    hover.hidden = false
    hover.innerHTML = stamp(dates[i]) + '<br>Screen ' + pct(p.s) + '<br>Eligible ' + pct(p.b)
    hover.style.left =
      Math.max(0, x(i) + (x(i) + hover.offsetWidth + 12 > w ? -hover.offsetWidth - 10 : 10)) + 'px'
    $('cursor').innerHTML =
      '<path d="M' +
      x(i) +
      ' 4V' +
      bottom +
      '" stroke="#64867a"/><circle cx="' +
      x(i) +
      '" cy="' +
      y(p.s) +
      '" r="4" fill="#067351"/>'
  }
  plot.onpointerleave = () => {
    hover.hidden = true
    $('cursor').innerHTML = ''
  }
  plot.onclick = (e) => positions(Math.max(0, closest(e) - 1))
}
function show(title, markup) {
  $('modalTitle').textContent = title
  $('body').innerHTML = markup
  if (!$('dialog').open) $('dialog').showModal()
  $('dialog').scrollTop = 0
}
function table(head, rows) {
  return (
    '<div class="wrap"><table><thead><tr>' +
    head.map((v) => '<th>' + v + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows.map((row) => '<tr>' + row.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>'
  )
}
function positions(i) {
  const rows = current.path.map((p, j) => [
    data.holdings[id]
      ? '<button data-q="' + j + '">' + stamp(dates[j + 1]) + '</button>'
      : stamp(dates[j + 1]),
    p.size,
    pct(p.s),
    pct(p.b),
    p.unknown,
    p.unfilled,
  ])
  if (i == null || !data.holdings[id]) {
    show(
      titleOf(selected),
      '<p>Returns by quarter ending date. ' +
        (data.holdings[id]
          ? 'Choose a date to inspect the holdings.'
          : 'Individual holdings are included for the three finalists.') +
        '</p>' +
        table(['End', 'Matches', 'Screen', 'Eligible', 'Unknown', 'Unfilled'], rows),
    )
    for (const b of document.querySelectorAll('[data-q]')) b.onclick = () => positions(+b.dataset.q)
  } else {
    const holdings = [...data.holdings[id][from + i]]
    const formatted = holdings
      .sort((a, b) => (Number(b[2]) || 0) - (Number(a[2]) || 0))
      .map(([name, sector, r]) => [
        escape(name),
        escape(sector || '—'),
        r === 'unfilled' ? 'No entry' : r == null ? 'Unknown' : pct(r),
      ])
    show(
      stamp(dates[i]) + ' – ' + stamp(dates[i + 1]),
      '<p>Equal initial weights. Individual price changes are shown before costs.</p><button id="back">← All quarters</button>' +
        table(['Company', 'Sector', 'Return'], formatted),
    )
    $('back').onclick = () => positions()
  }
}
function trials() {
  show(
    'All 480 trials',
    '<p>Results reflect your selected period and costs. The original selection stays fixed. The selections reflect many tests of the same data. Choose any trial to chart it.</p>' +
      '<div class="tabs"><input type="search" aria-label="Search trials" placeholder="Find an idea…" id="filter"><select id="stage" aria-label="Selection stage"><option value="all">All 480</option><option value="nominee">28 nominees</option><option value="pass">6 passed</option><option value="top">3 finalists</option></select><select id="sort" aria-label="Order"><option value="id">Trial number</option><option value="advantage">Lead</option><option value="total">Return</option></select></div><div id="results"></div>',
  )
  const items = data.trials.map((v) => {
    const s = stats(v.q.slice(from, to), fee, loss)
    return { v, total: s.total, advantage: s.total - s.base, id: v.id, avg: s.avg }
  })
  function list() {
    const stage = $('stage').value,
      sort = $('sort').value
    const shown = items.filter(
      ({ v }) =>
        (stage === 'all' ||
          (stage === 'nominee'
            ? v.nominee
            : stage === 'pass'
              ? passed(v)
              : data.winners.includes(v.id))) &&
        (titleOf(v) + ' ' + textOf(v)).toLowerCase().includes($('filter').value.toLowerCase()),
    )
    shown.sort((a, b) => (sort === 'id' ? a.id - b.id : b[sort] - a[sort]))
    $('results').innerHTML = shown.length
      ? table(
          ['Trial', 'Size floor', 'Avg. matches¹', 'Return', 'Lead'],
          shown.map(({ v, total, advantage, avg }) => [
            '<button data-id="' +
              v.id +
              '">' +
              (v.id + 1) +
              ' · ' +
              escape(titleOf(v)) +
              '</button><small>' +
              escape(overlays[v.overlay] || 'All sectors') +
              '</small>',
            '$' + floors[v.floor],
            avg.toFixed(1),
            pct(total),
            pp(advantage),
          ]),
        ) +
        '<p>¹ Average in active quarters. Lead is the cumulative difference from eligible stocks in percentage points.</p>'
      : '<p>No matching trials.</p>'
    for (const b of document.querySelectorAll('[data-id]'))
      b.onclick = () => {
        id = +b.dataset.id
        $('dialog').close()
        render()
        window.scrollTo(0, 0)
      }
  }
  $('stage').onchange = $('sort').onchange = $('filter').oninput = list
  list()
}
$('formula').onclick = () => {
  show(
    titleOf(selected),
    '<p>Paste this rule into Stockroom. Choose the same dates and costs to compare the screen return. The benchmark here is specific to the trial.</p><textarea readonly id="query" rows="5">' +
      escape(textOf(selected)) +
      '</textarea><button id="copy">Copy query</button>',
  )
  $('copy').onclick = async () => {
    $('query').select()
    try {
      await navigator.clipboard.writeText(textOf(selected))
      $('copy').textContent = 'Copied'
    } catch {
      $('copy').textContent = 'Selected for copying'
    }
  }
}
$('method').onclick = () =>
  show(
    'How we tested',
    `
<h3>480 related tests, three finalists</h3>
<p>We combined 40 ideas with three size floors ($300M, $1B, $5B) and four filters (no extra rule, price above $10, exclude healthcare, or exclude financials and real estate). Each benchmark uses the same floor and extra filter. All qualifying names start at equal weights each quarter.</p>
<p>For each idea, 2020–23 selected one version by average quarterly lead less a volatility penalty, with a 30% loss on unknown exits. We required at least 12 active quarters, 20 matches per active quarter on average, 10 quarters with at least 10 names and 20% field coverage. 28 ideas qualified.</p>
<p>Six beat their benchmarks in both periods, averaged a positive later peer gap with at least half their positions paired, and kept a later lead after dropping their best relative quarter and separately after raising costs and penalizing unknown exits. We required 10 active later quarters and 20 matches on average. We ranked by average later lead without the best quarter, skipping portfolios that shared over half their combined selections with a higher choice.</p>
<h3>What the chart means</h3>
<p>Each date is a quarter-end. The later window covers 11 quarters from December 31, 2023 through September 30, 2026. Costs start at 0.10% per side. Unfilled positions stay in cash. Unknown exits start at zero return. The top-stock check removes the best position each quarter from the screen, while the best-quarter check removes the same date from both portfolios. Peer comparisons require five non-matching companies with the same sector, size band and fields. A pp is one percentage point.</p>
<h3>Why the numbers can be wrong</h3>
<p>The sample follows prior disclosed holdings of Vanguard Total Stock Market Index Fund. Price signals end one quarter before entry. Financial periods end by that signal date and their filings must be public at least one week before entry. Share prices are estimated from quarterly SEC reports, adjusted for many splits. Dividends, some corporate actions and final proceeds can be missing. Restatements can leave gaps in historical company data. Later results influenced which ideas appear here. This is exploratory research on a short, already seen period.</p>`,
  )
$('close').onclick = () => $('dialog').close()
$('all').onclick = trials
$('positions').onclick = () => positions()
$('fees').onchange = $('loss').onchange = render
for (const b of document.querySelectorAll('[data-period]'))
  b.onclick = () => {
    windowName = b.dataset.period
    for (const t of document.querySelectorAll('[data-period]')) t.classList.toggle('active', t === b)
    render()
  }
window.addEventListener('resize', draw)
async function load() {
  const response = await fetch('./results.gz')
  if (!response.ok) throw Error('Results unavailable')
  const blob = await response.blob()
  const packed = new Uint8Array(await blob.slice(0, 2).arrayBuffer())[0] === 31
  data = await new Response(
    packed ? blob.stream().pipeThrough(new DecompressionStream('gzip')) : blob.stream(),
  ).json()
  id = data.winners[0]
  $('loading').hidden = true
  $('content').hidden = false
  render()
}
load().catch((e) => {
  $('loading').hidden = false
  $('loading').textContent = 'Could not open the results. ' + e.message
})

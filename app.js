import { hypotheses, floors, overlays } from './ideas.js'
import { stats, rule, compound, mean } from './calc.js'

const $ = (id) => document.getElementById(id)
const escape = (x) =>
  String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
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
  const terms = details[selected.h]
    ? [...details[selected.h]]
    : hypotheses[selected.h][1].split(' AND ')
  terms.push('Market cap above $' + floors[selected.floor])
  if (selected.overlay)
    terms.push(
      ['', 'Share price above $10', 'Exclude healthcare', 'Exclude financials and real estate'][
        selected.overlay
      ],
    )
  $('conditions').innerHTML = terms
    .map((t) => '<div class="condition">' + escape(t) + '</div>')
    .join('')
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
  const { show, periods, safe, table } = StockChart
  const rows = [[1, 1]]
  for (const p of current.path) rows.push([(1 + p.s) * rows.at(-1)[0], (1 + p.b) * rows.at(-1)[1]])
  const ideas = Array.from(new Set([...data.winners, id])).map((key) => [
    key,
    titleOf(data.trials[key]),
  ])
  const sub = {
    17: 'Buy companies building inventory as cash and share prices rise.',
    14: 'Buy companies with large and growing cash reserves.',
    21: 'Buy companies whose cash grows faster than customer IOUs.',
  }
  const ruleInfo =
    '<p>' +
    safe(textOf(selected)) +
    '</p><p>Stocks that pass the size and industry or price filters form the comparison group. Positions start at equal weights each quarter. An unfilled purchase stays in cash.</p><p>' +
    current.unknown +
    ' missing exits, each assigned ' +
    Math.round(100 * loss) +
    '%. ' +
    current.unfilled +
    ' unfilled purchases.</p>'
  show({
    idea: id,
    ideas,
    choose: (i) => {
      id = +i
      render()
    },
    period: windowName,
    periods: [
      ['early', '2020–23'],
      ['late', '2024–26'],
      ['all', 'All years'],
    ],
    setPeriod: (v) => document.querySelector('[data-period="' + v + '"]').click(),
    sub: sub[selected.h] || hypotheses[selected.h][2].split('. ')[0] + '.',
    labels: [
      { 17: 'Inventory', 14: 'Reserves', 21: 'Receivables' }[selected.h] || 'Screen',
      'Eligible stocks',
    ],
    rows,
    dates,
    freq: 4,
    note:
      'Price returns exclude dividends. Costs are ' +
      (fee / 100).toFixed(2) +
      '% per trade. Some sale prices are missing.',
    actions: [
      ['See holdings', () => positions()],
      ['Win rates', periods(rows, 4, 'eligible stocks')],
      ['How it works', ruleInfo],
      ['All 480 trials', trials],
    ],
  })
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
    for (const t of document.querySelectorAll('[data-period]'))
      t.classList.toggle('active', t === b)
    render()
  }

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

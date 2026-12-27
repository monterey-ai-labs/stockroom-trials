// Recompute the experiment from the frozen Stockroom panel with Node 24.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { compile, privateFields } from './query.js'
import { hypotheses, floors, overlays } from './ideas.js'
import { stats, rule, mean } from './calc.js'
const { columns, periods } = JSON.parse(gunzipSync(readFileSync(process.argv[2])))
const idx = Object.fromEntries(columns.map((key, i) => [key, i]))
const fields = new Map()
for (const p of periods)
  for (const r of p.rows) {
    for (let i = 0; i < columns.length; i++)
      if (r[i] != null && !fields.has(columns[i]) && !privateFields.has(columns[i]))
        fields.set(columns[i], { index: i, type: typeof r[i] })
  }
const count = periods.reduce((n, p) => n + p.rows.length, 0)
const split = periods.findIndex((p) => p.start === '2023-12-31')
if (count !== 99891 || split !== 16) throw Error('Expected the published 27-quarter Stockroom panel.')
const empty = () => [0, 0, 0, 0]
function add(t, r) {
  t[0]++
  if (!r[idx.entry]) return
  t[1]++
  if (r[idx.exit_return] === null) t[2]++
  t[3] += r[idx.exit_return] ?? 0
}
function net(row) {
  return row[idx.entry] ? 0.999 * (1 + (row[idx.exit_return] ?? 0)) * 0.999 - 1 : 0
}
function peerKey(row) {
  if (!row[idx.sector]) return null
  const cap = row[idx.market_cap]
  return row[idx.sector] + ':' + (cap < 2e9 ? 0 : cap < 1e10 ? 1 : cap < 2e11 ? 2 : 3)
}
const trials = []
const cuts = floors.map((floor) =>
  overlays.map((overlay) =>
    compile('market_cap > ' + floor + (overlay ? ' AND ' + overlay : ''), fields),
  ),
)
function measure(item, details = false) {
  const filter = compile(hypotheses[item.h][1], fields)
  const universe = cuts[item.floor][item.overlay]
  const used = [...new Set([...filter.used, ...universe.used])]
  let observed = 0,
    earlyCount = 0
  const ids = new Set(),
    names = []
  item.q = periods.map((p, i) => {
    const own = empty(),
      base = empty(),
      others = new Map(),
      selected = []
    for (const row of p.rows) {
      const complete = used.every((k) => row[k] != null)
      if (i < split) {
        earlyCount++
        if (complete) observed++
      }
      if (!universe.test(row)) continue
      add(base, row)
      if (!complete) continue
      if (filter.test(row)) {
        selected.push(row)
        add(own, row)
        if (details && i >= split) ids.add(i + '-' + row[idx.id])
      } else {
        const key = peerKey(row)
        if (!key) continue
        if (!others.has(key)) others.set(key, [0, 0])
        const ctl = others.get(key)
        ctl[0]++
        ctl[1] += net(row)
      }
    }
    const gaps = []
    for (const r of selected) {
      const ctl = others.get(peerKey(r))
      if (ctl && ctl[0] >= 5) gaps.push(net(r) - ctl[1] / ctl[0])
    }
    if (details)
      names.push(
        selected.map((r) => [
          r[idx.name],
          r[idx.sector],
          r[idx.entry] ? r[idx.exit_return] : 'unfilled',
        ]),
      )
    own[3] = Number(own[3].toFixed(7))
    base[3] = Number(base[3].toFixed(7))
    return [own, base, mean(gaps), gaps.length]
  })
  item.coverage = observed / earlyCount
  return { ids, names }
}
// Selection uses the earlier period only.
for (let h = 0; h < hypotheses.length; h++) {
  const variants = []
  for (let floor = 0; floor < floors.length; floor++)
    for (let overlay = 0; overlay < overlays.length; overlay++) {
      const item = { h, floor, overlay, id: trials.length }
      measure(item)
      trials.push(item)
      const train = stats(item.q.slice(0, split), 10, -0.3)
      if (train.active >= 12 && train.dense >= 10 && train.avg >= 20 && item.coverage >= 0.2)
        variants.push({ item, score: train.score })
    }
  if (variants.length) variants.sort((a, b) => b.score - a.score)[0].item.nominee = true
}
const qualified = []
for (const v of trials.filter((t) => t.nominee)) {
  const a = stats(v.q.slice(0, split)),
    b = stats(v.q.slice(split)),
    stress = stats(v.q.slice(split), 50, -0.3)
  const tests = [
    a.total > a.base,
    b.total > b.base,
    b.active >= 10,
    b.avg >= 20,
    b.peer > 0,
    b.pairs >= b.selections * 0.5,
    b.robust > 0,
    stress.total > stress.base,
  ]
  v.tests = tests
  console.log(
    hypotheses[v.h][0],
    v.id,
    tests.map((x) => Number(x)).join(''),
    [a.total - a.base, b.total, b.base, b.peer, b.robust, stress.total - stress.base]
      .map((x) => x?.toFixed(3))
      .join(' '),
  )
  if (tests.every(Boolean)) qualified.push({ v, score: b.trimmed })
}
const winners = [],
  baskets = [],
  holdings = {}
for (const { v } of qualified.sort((a, b) => b.score - a.score)) {
  const { ids, names } = measure(v, true)
  const duplicate = baskets.some((set) => {
    const shared = [...ids].filter((key) => set.has(key)).length
    return shared / (ids.size + set.size - shared) > 0.5
  })
  if (!duplicate && winners.length < 3) {
    winners.push(v.id)
    holdings[v.id] = names
    baskets.push(ids)
    console.log('FINAL', hypotheses[v.h][0], rule(v, hypotheses, floors, overlays))
  }
}
console.log(
  'Tried',
  trials.length,
  'nominated',
  trials.filter((v) => v.nominee).length,
  'passed',
  qualified.length,
  'featured',
  winners.length,
)
const data = {
  dates: periods.map((p) => p.end),
  start: periods[0].start,
  split,
  trials,
  winners,
  holdings,
}
writeFileSync('results.gz', gzipSync(JSON.stringify(data)))

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { stats, change, mean, compound } from './calc.js'
import { rule } from './calc.js'
import { hypotheses, floors, overlays } from './ideas.js'
const { trials, dates, winners, holdings, split } = JSON.parse(
  gunzipSync(readFileSync(new URL('./results.gz', import.meta.url))),
)
function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-7, [a, b].join(' != '))
}
test('every trial is distinct and covers the published dates', () => {
  assert.equal(trials.length, 480)
  assert.equal(new Set(trials.map((v) => rule(v, hypotheses, floors, overlays))).size, 480)
  assert.equal(trials.filter((v) => v.nominee).length, 28)
  assert.equal(trials.filter((v) => v.tests?.every(Boolean)).length, 6)
  for (const trial of trials) {
    assert.equal(trial.q.length, dates.length)
    for (const [s, b] of trial.q) {
      assert.ok(s[0] <= b[0] && s[1] <= s[0] && s[2] <= s[1])
      assert.ok(change(s, 50, -0.3) <= change(s) + 1e-10)
    }
  }
})
test('published figures match individual stock returns each quarter', () => {
  const totals = [0.88235895, 0.60938506, 0.50242605],
    bases = [0.27675096, 0.28283348, 0.28283348],
    trimmed = [0.38446521, 0.24968233, 0.33104284]
  assert.deepEqual(winners, [210, 173, 257])
  for (const [k, id] of winners.entries()) {
    const later = stats(trials[id].q.slice(split))
    near(later.total, totals[k])
    near(later.base, bases[k])
    const stripped = holdings[id].slice(split).map((group, i) => {
      const net = group.map((stock) =>
        stock[2] === 'unfilled' ? 0 : (1 + (stock[2] ?? 0)) * 0.999 ** 2 - 1,
      )
      near(mean(net), later.path[i].s)
      net.sort((a, b) => b - a)
      return mean(net.slice(1))
    })
    near(compound(stripped), trimmed[k])
    assert.ok(later.robust > 0 && later.peer > 0)
  }
})
test('no fills, missing exits and round-trip costs', () => {
  near(change([3, 0, 0, 0], 50, -1), 0)
  near(change([1, 1, 1, 0], 0, -0.3), -0.3)
  near(change([1, 1, 0, 0.2], 50), 1.2 * 0.995 ** 2 - 1)
})

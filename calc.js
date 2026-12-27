export function change(summary, fee = 10, loss = 0) {
  const [size, filled, unresolved, sum] = summary
  if (!size) return 0
  const friction = (1 - fee / 10000) ** 2
  return ((sum + filled + unresolved * loss) * friction - filled) / size
}
export const mean = (values) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
export const compound = (values) => values.reduce((v, r) => v * (1 + r), 1) - 1
export function stats(quarters, fee = 10, loss = 0) {
  const path = quarters.map(([portfolio, market, paired, nPeers]) => {
    const s = change(portfolio, fee, loss),
      b = change(market, fee, loss)
    return {
      s,
      b,
      gap: s - b,
      size: portfolio[0],
      paired,
      nPeers,
      unknown: portfolio[2],
      unfilled: portfolio[0] - portfolio[1],
    }
  })
  const active = path.filter((p) => p.size)
  const spread = active.map((p) => p.gap)
  const gap = mean(spread) ?? 0
  const best = path.indexOf([...path].sort((a, b) => b.gap - a.gap)[0])
  const trimmed = path.filter((_, i) => i !== best)
  const sd = Math.sqrt(mean(spread.map((x) => (x - gap) ** 2)) ?? 0)
  const selections = active.reduce((a, b) => a + b.size, 0)
  return {
    path,
    active: active.length,
    dense: active.filter((p) => p.size >= 10).length,
    avg: selections / (active.length || 1),
    total: compound(path.map((p) => p.s)),
    base: compound(path.map((p) => p.b)),
    robust: compound(trimmed.map((p) => p.s)) - compound(trimmed.map((p) => p.b)),
    best,
    score: gap - 0.25 * sd,
    trimmed: mean(trimmed.map((p) => p.gap)) ?? 0,
    pairs: path.reduce((n, p) => n + p.nPeers, 0),
    selections,
    peer: mean(path.filter((p) => p.nPeers).map((p) => p.paired)),
    wins: spread.filter((g) => g > 0).length,
    unknown: path.reduce((a, p) => a + p.unknown, 0),
    unfilled: path.reduce((a, p) => a + p.unfilled, 0),
  }
}
export function rule(item, hypotheses, floors, overlays) {
  return [hypotheses[item.h][1], 'market_cap > ' + floors[item.floor], overlays[item.overlay]]
    .filter(Boolean)
    .join(' AND ')
}

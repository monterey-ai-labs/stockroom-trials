// The chart owns its own styles so the optional research tools can keep theirs.
const StockChart = (() => {
  const root = document.getElementById('snapshot').attachShadow({ mode: 'open' })
  const by = (id) => root.getElementById(id)
  const safe = (v) =>
    String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const pct = (v, digits = 1) =>
    (v < 0 ? '−' : v > 0 ? '+' : '') +
    Math.abs(v * 100).toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }) +
    '%'
  const money = (v) => '$' + Math.round(v * 10000).toLocaleString('en-US')
  const stamp = (v, full = false) =>
    new Date(v + 'T12:00:00Z').toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'short',
      year: 'numeric',
      ...(full ? { day: 'numeric' } : {}),
    })
  const icon =
    '<svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><path d="m4 6 4 4 4-4" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>'
  const select = (id, label) =>
    '<label class="choice"><span id="' +
    id +
    'Text"></span>' +
    icon +
    '<select id="' +
    id +
    '" aria-label="' +
    label +
    '"></select></label>'
  root.innerHTML = `
<style>
:host{display:block;--blue:#2455f5;--grey:#8a97b1;--ink:#0d1017;--muted:#59647b;--line:#e2e6ed;color:var(--ink);text-align:left;letter-spacing:normal;font:15px/1.42 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
*{box-sizing:border-box}
main{width:min(930px,100%);margin:auto;padding:clamp(8px,1.5vw,20px);container-type:inline-size}
article{border:1px solid #dee1e7;border-radius:clamp(18px,3.9cqw,30px);padding:clamp(16px,3.7cqw,32px);background:white}
header,.heading,.legend,.score,.actions,.axis,.controls{display:flex;align-items:center}
header{justify-content:space-between;gap:12px}
h1{margin:0;min-width:0;font-size:clamp(20px,4.3cqw,34px);font-weight:700;letter-spacing:-.042em;line-height:1.17}
.choice,button,summary{position:relative;display:inline-flex;align-items:center;gap:5px;cursor:pointer}
.choice{max-width:100%}
.choice>svg{flex:none;color:var(--muted);width:1em;height:1em}
h1 .choice>svg{width:.76em;height:.76em}
.choice:hover,.choice:hover svg,button:hover,summary:hover{color:#103ecf}
.choice:focus-within,summary:focus-visible,button:focus-visible,#plot:focus-visible{outline:2px solid var(--blue);outline-offset:4px;border-radius:6px}
select{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;cursor:pointer}
.controls{color:var(--muted);flex:none;font-weight:600;font-size:clamp(13px,2.3cqw,16px)}
.controls .choice{background:#f4f6fa;border-radius:10px;padding:7px 11px;gap:4px}
#sub{color:#596173;font-size:clamp(13px,2.35cqw,18px);margin:6px 0 0;letter-spacing:-.012em}
.score{margin-top:clamp(18px,3.4cqw,28px);gap:4%;align-items:flex-start}
.score>div{width:48%;min-width:0}
.legend{gap:.48em;font-weight:550;font-size:clamp(12px,2.25cqw,17px);color:#596173;letter-spacing:-.01em}
.legend:before{content:"";width:.71em;height:.71em;border-radius:50%;background:var(--blue);flex:none}
.score>div+div .legend:before{background:var(--grey)}
strong{display:block;font-size:clamp(22px,7.25cqw,55px);letter-spacing:-.055em;line-height:1.14;margin-top:4px;font-weight:650;color:var(--blue);white-space:nowrap}
#b{color:#6a7385}
#plot{position:relative;height:clamp(158px,27cqw,276px);touch-action:pan-y;user-select:none;cursor:crosshair;margin:14px -2px 0}
#plot svg{display:block;overflow:visible}
#plot:focus{outline-offset:1px}
#tag{position:absolute;top:0;background:#151f35;color:white;border-radius:6px;transform:translateX(-50%);font-size:12px;padding:4px 9px;white-space:nowrap;pointer-events:none}
.axis{justify-content:space-between;font-size:clamp(11px,2cqw,15px);color:var(--muted);padding:6px 0 0}
#stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;padding:clamp(12px,2.7cqw,21px) 0;border-block:1px solid var(--line);margin:clamp(14px,3cqw,23px) 0 0;color:var(--muted);font-size:clamp(11px,2.1cqw,15px)}
#stats b{display:block;font-size:clamp(18px,3.8cqw,28px);color:var(--ink);letter-spacing:-.038em;font-weight:650;margin-top:2px;line-height:1.18}
#stats .loss{color:#cd293b}
#note{font-size:clamp(12px,2.05cqw,15px);color:var(--muted);margin:clamp(12px,2.1cqw,18px) 0 0}
.actions{gap:9px 22px;flex-wrap:wrap;margin-top:14px;justify-content:flex-start}
button,summary{border:0;background:transparent;font:inherit;font-size:clamp(13px,2.2cqw,16px);font-weight:550;padding:0;color:var(--blue);text-align:left}
button svg{transition:transform .15s}
button[aria-expanded=true] svg{transform:rotate(180deg)}
#more{color:#303d55;line-height:1.55;font-size:clamp(13px,2.05cqw,16px)}
#more p{margin:13px 0 0}
#more h2{font-size:1.08em;margin:18px 0 4px;color:#151c2b}
#more>div{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:.94em;margin-top:12px}
td,th{text-align:right;border-bottom:1px solid var(--line);padding:9px 3px}
th{font-weight:550;color:#52607a}
td:first-child,th:first-child{text-align:left}
details{margin-top:14px}
[hidden]{display:none!important}
@media(min-width:850px) and (max-height:790px){
 main{padding:12px 20px}article{padding:23px 32px} #plot{height:203px;margin-top:6px}
 .score{margin-top:20px} #stats{margin-top:16px;padding:16px 0} #note{margin-top:13px}
}
@container (max-width:490px){
article{padding:16px 15px}
header{gap:5px}
.controls .choice{padding:6px 7px}
#plot{height:clamp(143px,40cqw,174px);margin-top:12px}
.score{gap:1%}.score>div{width:49.5%}.legend{gap:5px}
#stats{gap:4px}
.actions{gap:12px 16px}
.axis{padding-top:4px}
}
@container (max-width:340px){.legend{font-size:11px}#stats{font-size:10.5px}.actions{gap:10px}#stats b{font-size:17px}h1{font-size:18px}article{padding:14px 12px}}
</style>
<main><div id="wait" role="status">Loading the backtest…</div><article hidden>
<header><h1>${select('idea', 'Strategy')}</h1><div class="controls">${select('period', 'Chart period')}</div></header>
<p id="sub"></p>
<div class="score">
<div><div class="legend" id="la"></div><strong id="a"></strong></div>
<div><div class="legend" id="lb"></div><strong id="b"></strong></div>
</div>
<div id="plot" tabindex="0" role="slider" aria-label="Performance by date. Use arrow keys to move or Escape to reset." aria-valuemin="0"><svg id="svg" width="100%" height="100%" aria-hidden="true"></svg><div id="tag" hidden></div></div>
<div class="axis" id="axis"></div>
<div id="stats"></div><p id="note"></p>
<div class="actions" id="actions"></div><div id="more"></div>
</article></main>`
  function options(id, list, value, change) {
    const sel = by(id)
    sel.replaceChildren(...list.map(([k, v]) => new Option(v, k)))
    sel.value = String(value)
    by(id + 'Text').textContent = sel.selectedOptions[0]?.text
    sel.onchange = () => change(sel.value)
  }
  function countWins(rows, k) {
    let count = 0
    for (let i = k; i < rows.length; i++) {
      if (rows[i][0] / rows[i - k][0] > rows[i][1] / rows[i - k][1] + 1e-10) count++
    }
    return [count, rows.length - k]
  }
  function drop(v) {
    let peak = v[0],
      low = 0
    for (const x of v) {
      peak = Math.max(x, peak)
      low = Math.min(low, x / peak - 1)
    }
    return low
  }
  function table(head, rows) {
    const line = (a, k) =>
      '<tr>' + a.map((t) => '<' + k + '>' + safe(t) + '</' + k + '>').join('') + '</tr>'
    return (
      '<div><table><thead>' +
      line(head, 'th') +
      '</thead><tbody>' +
      rows.map((a) => line(a, 'td')).join('') +
      '</tbody></table></div>'
    )
  }
  function periods(rows, freq, bench) {
    return (
      '<p>How often the strategy beat ' +
      safe(bench) +
      ' over periods starting each ' +
      (freq === 4 ? 'quarter' : 'month') +
      '. The periods overlap.</p>' +
      table(
        ['Holding time', 'Wins', 'Win rate'],
        [1 / freq, 1, 3, 5, 10]
          .filter((y) => y * freq < rows.length)
          .map((y) => {
            const [wins, total] = countWins(rows, freq * y)
            return [
              y < 1 ? (freq === 4 ? '3 months' : '1 month') : y + (y === 1 ? ' year' : ' years'),
              wins + ' of ' + total,
              Math.round((100 * wins) / total) + '%',
            ]
          }),
      )
    )
  }
  let data,
    active = null,
    pos,
    unpin
  function show(d) {
    data = d
    by('wait').hidden = true
    root.querySelector('article').hidden = false
    const { rows, dates, freq, labels } = d
    options('idea', d.ideas, d.idea, d.choose)
    options('period', d.periods, d.period, d.setPeriod)
    by('sub').textContent = d.sub
    by('la').textContent = labels[0]
    by('lb').textContent = labels[1]
    const n = rows.length - 1
    const duration = n / freq
    const k = duration >= 6 ? 5 : duration >= 1.5 ? 1 : 1 / freq
    const [w, total] = countWins(rows, Math.round(k * freq))
    const stats = [
      [
        duration >= 1 ? 'Annual return' : 'Total return',
        pct(rows[n][0] ** (duration >= 1 ? 1 / duration : 1) - 1),
      ],
      [(k >= 1 ? k + '-year' : freq === 4 ? '3-month' : '1-month') + ' wins', w + ' of ' + total],
      ['Biggest drop', pct(d.worst ?? drop(rows.map((r) => r[0])))],
    ]
    by('stats').innerHTML = stats
      .map(
        ([label, value], i) =>
          '<div>' + label + '<b class="' + (i === 2 ? 'loss' : '') + '">' + value + '</b></div>',
      )
      .join('')
    by('note').textContent = d.note
    by('axis').innerHTML = [0, Math.round(n / 2), n]
      .map((i) => '<span>' + safe(stamp(dates[i])) + '</span>')
      .join('')
    by('plot').setAttribute('aria-valuemax', n)
    by('actions').replaceChildren()
    by('more').replaceChildren()
    for (const [title, content] of d.actions) {
      const b = document.createElement('button')
      b.innerHTML = safe(title) + (typeof content === 'function' ? '' : icon)
      if (typeof content !== 'function') b.setAttribute('aria-expanded', 'false')
      b.onclick = () => {
        if (typeof content === 'function') {
          content()
          return
        }
        const open = b.getAttribute('aria-expanded') === 'true'
        for (const other of by('actions').querySelectorAll('[aria-expanded]'))
          other.setAttribute('aria-expanded', 'false')
        by('more').innerHTML = open ? '' : content
        b.setAttribute('aria-expanded', String(!open))
      }
      by('actions').append(b)
    }
    active = null
    render()
  }
  function render() {
    if (!data) return
    const { rows, dates, labels } = data
    const w = by('plot').clientWidth,
      h = by('plot').clientHeight
    if (!w || !h) return
    const series = rows.flat()
    const top = Math.max(1.005, ...series),
      bottom = Math.min(1, ...series)
    const right = w - (data.dollars ? (w < 400 ? 39 : 50) : w < 400 ? 28 : 38)
    const x = (i) => 6 + ((right - 6) * i) / (rows.length - 1)
    const y = (v) => h - 11 - ((v - bottom) * (h - 40)) / (top - bottom)
    const line = (j) =>
      rows.map((r, i) => (i ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(r[j]).toFixed(2)).join(' ')
    const path = line(0)
    const end = rows.length - 1
    const sw = w < 400 ? 2.35 : 3
    by('svg').innerHTML = `<defs>
 <linearGradient id="bluewash" x2="0" y2="1"><stop stop-color="#2956ff" stop-opacity=".17"/><stop offset="1" stop-color="#2956ff" stop-opacity=".012"/></linearGradient>
 <filter id="shadow" x="-100%" y="-100%" width="300%" height="300%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-opacity=".16"/></filter></defs>
 <path fill="url(#bluewash)" d="${path} L${right} ${h - 5} L6 ${h - 5}Z"/>
 <path d="M6 ${y(1)} H${right}" stroke="#c8cdd8" stroke-dasharray="2 6" stroke-width="1.7" stroke-linecap="round"/>
 <text x="${w - 2}" y="${y(1) + 4}" fill="#69758d" font-size="${w < 400 ? 11 : 14}" text-anchor="end">${data.dollars ? '$10k' : '0%'}</text>
 <g stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="${sw}">
 <path stroke="var(--grey)" d="${line(1)}"/><path stroke="var(--blue)" d="${path}"/></g>
 <path id="guide" stroke="#8693a9" stroke-dasharray="3 3"/>
 <g stroke="white" stroke-width="2.3" filter="url(#shadow)"><circle id="dot1" r="${sw + 2}" fill="var(--grey)"/><circle id="dot0" r="${sw + 2}" fill="var(--blue)"/></g>`
    pos = (i) => {
      active = i
      const index = i ?? end
      const r = rows[index]
      for (let j = 0; j < 2; j++) {
        by('dot' + j).setAttribute('cx', x(index))
        by('dot' + j).setAttribute('cy', y(r[j]))
        by(j ? 'b' : 'a').textContent = data.dollars
          ? money(r[j])
          : pct(r[j] - 1, r[j] >= 11 ? 0 : 2)
      }
      by('guide').setAttribute('d', i == null ? '' : `M${x(i)} 28 V${h - 5}`)
      const tag = by('tag')
      tag.hidden = i == null
      tag.textContent = stamp(dates[index], true)
      tag.style.left = Math.max(52, Math.min(w - 52, x(index))) + 'px'
      by('plot').setAttribute('aria-valuenow', index)
      by('plot').setAttribute(
        'aria-valuetext',
        tag.textContent +
          ', ' +
          labels[0] +
          ' ' +
          by('a').textContent +
          ', ' +
          labels[1] +
          ' ' +
          by('b').textContent,
      )
    }
    pos(active)
    const move = (e) => {
      const ratio = (e.clientX - by('plot').getBoundingClientRect().left - 6) / (right - 6)
      pos(Math.max(0, Math.min(end, Math.round(ratio * end))))
    }
    const plot = by('plot')
    plot.onpointermove = move
    plot.onpointerdown = (e) => {
      clearTimeout(unpin)
      move(e)
    }
    plot.onpointerleave = (e) => {
      if (e.pointerType === 'mouse') pos(null)
    }
    plot.onpointerup = (e) => {
      if (e.pointerType !== 'mouse') unpin = setTimeout(() => pos(null), 3500)
    }
    plot.onpointercancel = plot.onblur = () => pos(null)
    plot.onkeydown = (e) => {
      const keys = {
        ArrowLeft: (active ?? end) - 1,
        ArrowRight: (active ?? end) + 1,
        Home: 0,
        End: end,
        Escape: null,
      }
      if (!(e.key in keys)) return
      e.preventDefault()
      pos(keys[e.key] == null ? null : Math.max(0, Math.min(end, keys[e.key])))
    }
  }
  new ResizeObserver(render).observe(by('plot'))
  function tools() {
    const area = document.getElementById('tools')
    area.open = true
    area.scrollIntoView({ block: 'start' })
  }
  return { show, periods, drop, tools, table, pct, safe, money, stamp }
})()

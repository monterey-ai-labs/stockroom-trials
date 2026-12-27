// Turns results.gz into data.json, which the page draws. Run: node make.mjs
import { gunzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { change } from './calc.js'
const { trials, dates, winners, split } = JSON.parse(gunzipSync(readFileSync(new URL('./results.gz', import.meta.url))))

// S&P 500 price change in each quarter from 2020, from the quarter-end closes in the stockroom-history project.
const sp = [-0.20001, 0.19953, 0.08474, 0.11688, 0.05773, 0.08171, 0.00234, 0.10647, -0.04947, -0.16445, -0.05277, 0.07081, 0.07027, 0.083, -0.03648, 0.11235, 0.10158, 0.03923, 0.05531, 0.02068, -0.04587, 0.10569, 0.07792, 0.02348, -0.0463, 0.14871, 0.02029]
if (sp.length !== dates.length) throw Error('The S&P 500 numbers and the quarters don’t line up.')

const recheck = (rate) => ['Checked again:', `on a fuller list of companies, with dividends, a close copy of this rule made ${rate}% a year since 2011. The S&P 500 made 13.7%.`]
const ideas = [
  ['Inventory restock', 'Buy companies stocking up while their cash and share price rise', recheck('11.1'), 'Without its best stock each quarter, it would have made 38% since 2024 instead of 88%.'],
  ['Growing cash', 'Buy companies whose big pile of cash keeps growing', recheck('9.6'), 'Without its best stock each quarter, it would have made 25% since 2024 instead of 61%.'],
  ['Cash before bills', 'Buy companies whose cash grows faster than what customers owe them', recheck('8.8'), 'Without its best stock each quarter, it would have made 33% since 2024 instead of 50%.'],
].map(([name, rule, check, how], j) => ({
  name, rule, check, how: [how],
  start: '2019-12', every: 4, from: dates[split - 1].slice(0, 7),
  dates: dates.map((d) => d.slice(0, 7)),
  mine: trials[winners[j]].q.map(([picks]) => +change(picks).toFixed(5)),
  index: sp,
}))
writeFileSync(new URL('./data.json', import.meta.url), JSON.stringify({
  title: 'The three best of 480 stock ideas, against the S&P 500',
  ideas,
  how: [
    'I tried 480 versions of 40 ideas. The faded years, 2020 to 2023, chose the best version of each. The years since 2024 chose these three, so neither part is a clean test.',
    'Equal amounts in every match, picked again each quarter, 0.1% per trade. Neither line includes dividends. Unknown sale prices count as no change.',
    'This is research, not investment advice.',
  ],
  more: ['How they were chosen', 'https://github.com/monterey-ai-labs/stockroom-trials/blob/main/selection.md'],
}))

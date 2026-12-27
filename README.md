# I tried 480 stock ideas. Here are the best three

They were chosen on 2020 to 2023, then followed through September 2026. Buying companies that stock up while their cash and share price rise turned $10,000 into $18,800, against $16,000 for the S&P 500. The other two roughly matched it or fell behind, and on a fuller list of companies since 2011 all three lost to it. Drag the handles to see any stretch.

Neither line includes dividends. The years since 2024 also helped pick these three, so they aren't a clean test. The fuller list is from [Hindsight](https://opentoken2.vercel.app/p/hindsight). This is research, not investment advice.

## Changing it

- `graph.js` and `style.css` draw `data.json`. `node make.mjs` rebuilds it from `results.gz`, which has all 480 tries.
- `ideas.js` has the ideas, and [selection.md](selection.md) says how the three were chosen.
- To run every try again, use `node research.mjs ../stockroom/equities.gz` with the [Stockroom](https://github.com/monterey-ai-labs/stockroom) data.
- `node --test verify.mjs` checks the numbers.

**[View this project on OpenToken](https://opentoken2.vercel.app/p/stockroom-trials)**

[![Contribute on OpenToken](https://opentoken2.vercel.app/badge/monterey-ai-labs/stockroom-trials.svg)](https://opentoken2.vercel.app/contribute/monterey-ai-labs/stockroom-trials)

Describe a change and open it in your own Codex or Claude Code app. [Test it locally and open a pull request](AGENTS.md).

# When rising inventory is good news

Buying companies with rising inventory, cash and share prices gained 88% from 2024 through September 2026. Eligible stocks gained 28%. Compare the three finalists from 480 tests. Returns exclude dividends.

## Explore the experiment

Choose a finalist, select a period and inspect the quarterly returns or individual holdings. Try higher transaction costs or losses on unknown exits. The full list includes all 480 trials, including failures.

[How the finalists were selected](selection.md) · [Stockroom data and sources](https://github.com/monterey-ai-labs/new-projects/blob/main/stockroom/research/SOURCES.md) · [Open Stockroom](https://opentoken2.vercel.app/p/stockroom)

## Reproduce

From this directory run `node research.mjs ../stockroom/equities.gz` with Node 24 and the original [Stockroom snapshot](https://github.com/monterey-ai-labs/new-projects/tree/main/stockroom). The app works directly from the included results file. Run `node --test verify.mjs` to check the published results. No server-side data calls or third-party scripts are needed.

These are quarterly price estimates, with incomplete corporate actions, missing exits, and no dividends. Restatements can affect field availability. The sample was already seen, and the published finalists were chosen after many tests. No result is a forecast.

**[View this project on OpenToken](https://opentoken2.vercel.app/p/stockroom-trials)**

[![Contribute on OpenToken](https://opentoken2.vercel.app/badge/monterey-ai-labs/stockroom-trials.svg)](https://opentoken2.vercel.app/contribute/monterey-ai-labs/stockroom-trials)

Describe a change and open it in your own Codex or Claude Code app. [Test it locally and open a pull request](AGENTS.md).

// Each thesis gets the same 12 variants. All conditions are observable before entry.
export const hypotheses = [
  [
    'Cash in retreat',
    'cash / market_cap > 10% AND last_quarter < -10%',
    'Look for a price shock with cash available to keep the business running. Check debt maturities and whether cash came from selling shares.',
  ],
  [
    'Refinancing shield',
    'cash > short_liabilities AND cash_growth > 0% AND last_year < 0%',
    'A company can fund current obligations even after a bad year. Check restricted cash and the next debt maturity.',
  ],
  [
    'Cold storage',
    'inventory_growth < -10% AND cash_growth > 0% AND inventory > 0',
    'Reducing stock on hand can release cash. Look for improving sell-through rather than inventory write-offs.',
  ],
  [
    'Customers paying down balances',
    'receivables_growth < -10% AND cash_growth > 10% AND receivables > 0',
    'Faster payments can move financing costs to customers. Watch for factoring and lost orders.',
  ],
  [
    'Repair before recovery',
    'short_assets > 2 * short_liabilities AND cash_growth > 20% AND last_quarter < 0%',
    'A repaired balance sheet may provide time for a product cycle to turn. Check recent dilution.',
  ],
  [
    'Lean working capital',
    'short_assets - short_liabilities > 0.20 * market_cap AND inventory_growth < 0%',
    'Working capital can support the valuation if goods turn into money. Obsolete stock can erase the apparent discount.',
  ],
  [
    'Paid to wait',
    'cash > 0.25 * market_cap AND short_assets > short_liabilities AND cash_growth > 0%',
    'A large cash balance limits the need for outside funding. Exclude businesses with large off-balance-sheet obligations.',
  ],
  [
    'Cash-funded momentum',
    'cash_growth > 15% AND last_year > 15% AND last_quarter < 10%',
    'Look for a longer recovery that is still adding cash after the first burst of enthusiasm. Check proceeds from issuance.',
  ],
  [
    'Capital-light recovery',
    'market_cap > assets * 3 AND cash_growth > 0% AND last_quarter < 0%',
    'An asset-light franchise may recover from a weak quarter without much reinvestment. Check renewal rates and margins.',
  ],
  [
    'Quiet accumulation',
    'last_year > 25% AND last_quarter > 0% AND last_quarter < 10%',
    'Sustained gains without a recent spike may suggest patient demand. Verify that a single sector is not driving it.',
  ],
  [
    'Trend with a bruise',
    'last_year > 20% AND last_quarter < 0% AND last_quarter > -15%',
    'A mild setback within a strong year could reverse. Check for cuts to management guidance.',
  ],
  [
    'Early turn',
    'last_year < -20% AND last_quarter > 10%',
    'An initial bounce could be the start of a turnaround. Check profitability before treating the move as durable.',
  ],
  [
    'Stalled leaders',
    'last_year > 30% AND last_quarter < -10%',
    'A brief reversal might shake out crowded owners. Look for a permanent deterioration in demand.',
  ],
  [
    'Bleak expectations',
    'last_year < -30% AND last_quarter < 0% AND cash > 0.1 * assets',
    'Bad news can outrun damage to liquid resources. Check refinancing needs and whether the product is becoming obsolete.',
  ],
  [
    'Growing cash reserves',
    'cash / assets > 20% AND cash_growth > 20% AND short_assets > short_liabilities',
    'Liquid resources are growing faster than a typical cash yield. Check operating cash flow to separate savings from financing.',
  ],
  [
    'Cheap balance sheet',
    'equity > 0.8 * market_cap AND cash_growth > 0% AND equity > 0',
    'A rising cash balance may make a discount to book easier to realize. Check asset quality.',
  ],
  [
    'Receivables unwind',
    'receivables_growth < inventory_growth AND receivables_growth < 0% AND inventory_growth < 0%',
    'Customers pay down balances faster than the company clears inventory. Verify new orders.',
  ],
  [
    'Inventory restock',
    'inventory_growth > 20% AND cash_growth > 0% AND last_quarter > 0%',
    'Rising inventory alongside growing cash could signal orders arriving before sales appear in the accounts. Check order cancellations.',
  ],
  [
    'Restock on credit',
    'inventory_growth > 15% AND receivables_growth < 5% AND short_assets > 1.5 * short_liabilities',
    'Stock is building before trade credit expands. Check that margins survive the eventual sale.',
  ],
  [
    'Hidden discount',
    'assets > 2 * market_cap AND short_assets > 1.5 * short_liabilities AND cash_growth > 0%',
    'A deep asset discount may close if liquidity improves. Watch for impairments and complex creditor claims.',
  ],
  [
    'Balance-sheet scarcity',
    'cash > short_liabilities AND market_cap > 2 * assets AND last_year > 0%',
    'An expensive franchise with a cash cushion can invest through a downturn. Check whether the valuation already assumes perfection.',
  ],
  [
    'Cash ahead of receivables',
    'cash_growth > 5% AND receivables_growth > 10% AND cash_growth > receivables_growth',
    'Cash builds faster than credit extended to buyers. Check customer concentration and collections.',
  ],
  [
    'Slow release',
    'cash_growth > 0% AND cash_growth < 15% AND last_quarter > 0% AND last_quarter < 10%',
    'Two modest improvements can get less attention than a headline surprise. Check whether the effect survives low volatility peers.',
  ],
  [
    'Low expectations',
    'market_cap < assets AND cash > 0.1 * assets AND last_quarter > 0%',
    'An asset-heavy business with liquid reserves might be emerging from a slump. Check the return on its assets.',
  ],
  [
    'Resilient liquidity',
    'cash > short_liabilities AND last_year > 15% AND last_quarter > 0%',
    'Positive demand and liquidity can reinforce each other. Check how much is explained by sector leadership.',
  ],
  [
    'Cash drawdown',
    'cash_growth < -20% AND last_year > 20% AND short_assets > 1.5 * short_liabilities',
    'Investors may reward spending from reserves when liquidity remains adequate. Verify the cash went into productive assets.',
  ],
  [
    'Cash without inventory',
    'cash > inventory * 2 AND inventory > 0 AND inventory_growth < 0% AND last_quarter > 0%',
    'A cash cushion and shrinking inventory could improve bargaining power. Check markdowns.',
  ],
  [
    'Small index weight',
    'fund_weight < 0.005% AND last_year > 15% AND cash_growth > 0%',
    'A small index weight may hide improving results. Fund weight is only a size proxy. Check trading liquidity separately.',
  ],
  [
    'Incumbent resilience',
    'fund_weight > 0.05% AND cash_growth > 0% AND last_quarter < 0%',
    'A large incumbent can fund a response after a price setback. The effect may simply reflect megacap exposure.',
  ],
  [
    'Revenue without credit',
    'sales_growth > 5% AND receivables_growth < 0% AND cash_growth > 0%',
    'Growth without growing receivables may indicate favorable payment terms. Verify that receivables were not sold.',
  ],
  [
    'Research through a slump',
    'rd_growth > 0% AND sales_growth < 0% AND cash > short_liabilities',
    'A research team can survive a downturn if there is cash to retain it. Binary drug trials may dominate this sample.',
  ],
  [
    'Pricing before volume',
    'margin_change > 3% AND sales_growth < 0% AND last_quarter < 0%',
    'Exiting poor contracts can improve economics before sales recover. Check discontinued operations.',
  ],
  [
    'Sell-through',
    'inventory_growth < -10% AND sales_growth > 0% AND cash_growth > 0%',
    'If demand clears a backlog, cash can return before earnings normalize. Check discounting.',
  ],
  [
    'Research conversion',
    'sales_growth > rd_growth AND rd_growth > 0% AND operating_income > 0',
    'A profitable firm may scale past a major research investment. Check that the sales increase is organic.',
  ],
  [
    'Reinvestment with cover',
    'rd > earnings AND earnings > 0 AND cash > short_liabilities',
    'A profitable firm spending more on innovation than it earns may be building future products. Capitalization policies complicate comparisons.',
  ],
  [
    'Profitable retreat',
    'operating_income > 0 AND cash_growth > 0% AND last_year < 0%',
    'Operating profits may buy time for sentiment to turn. Check if a one-off factor inflated reported earnings.',
  ],
  [
    'Underpriced earnings',
    'earnings > 0.025 * market_cap AND cash_growth > 0%',
    'A quarter of high earnings with growing cash might be repeatable. Watch commodity peaks and one-time gains.',
  ],
  [
    'Revenue ahead of stock',
    'sales_growth > 10% AND inventory_growth < sales_growth AND margin_change > 0%',
    'Sales growth is outrunning inventory while margins rise. Check whether supply constraints are about to choke growth.',
  ],
  [
    'Profitable dislocation',
    'earnings > 0 AND equity > 0 AND cash > 0.1 * market_cap AND last_quarter < -10%',
    'A cash-backed profitable issuer might rebound after forced selling. Verify that earnings persist.',
  ],
  [
    'Funding gap',
    'cash_growth > 15% AND short_assets > 2 * short_liabilities AND receivables_growth < 0%',
    'Cash and current assets provide room to offer better terms than credit-constrained rivals. Confirm market share gains.',
  ],
]
export const floors = ['300M', '1B', '5B']
export const overlays = [
  '',
  'price > 10',
  'sector != "Healthcare"',
  'sector != "Financials" AND sector != "Real estate"',
]

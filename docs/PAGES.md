# Pages Reference

Developer-facing route and data-source catalog for the current Ledger Sync source.

Checked against `frontend/src/App.tsx`, navigation configuration, page components, and API hooks on 2027-01-01.

## Router Summary

The application has 33 routed page components:

- 3 public page routes.
- 30 protected workspace page routes.
- 4 eager page components: Home, Dashboard, Demo Entry, and OAuth Callback.
- 29 lazy page components, prefetched on route intent after authentication initializes.

`/home` and `/overview` are protected compatibility routes that redirect to `/dashboard`.

## Shared Route States

Data-driven protected pages keep their title and route context visible when a query fails, then provide a Try again action through the shared `PageErrorState`. Failed requests are evaluated before empty-data rendering so a network or backend failure cannot appear as a valid zero-value financial state.

Upload and Sync handles parsing, conflict, persistence, and refresh failures inside its workflow because retry behavior depends on the selected file. More is navigation-only and has no financial query state.

The multi-category chart has its own loading, failure, and Retry states. A
failed chart request does not become an empty series or a zero-value result.

## Public Routes

| Route | Component | Purpose |
| --- | --- | --- |
| `/` | `pages/home/HomePage.tsx` | Public product page and sign-in entry |
| `/demo` | `pages/DemoEntryPage.tsx` | Seeds demo state and enters Dashboard |
| `/auth/callback/:provider` | `pages/OAuthCallbackPage.tsx` | Consumes the tab's matching OAuth attempt, exchanges the code, fetches the new profile, and installs the session |

The public Home route remains available to authenticated users. Its primary action changes from sign-in to opening the workspace.

`AuthModal` starts a fresh provider-specific S256 PKCE attempt through
`services/api/auth.ts`. The callback consumes matching `sessionStorage` state
before posting the verifier, removes callback query parameters from browser
history, and offers Sign in again or Return home for expired, cancelled,
mismatched, or failed attempts. Its isolated API client supports signing in
from demo mode without third-party cookies. See
[Authentication Flow](architecture.md#authentication-flow).

Version 2 clients request provider metadata with `flow_version=2`. Older
clients receive a navigation-only restart bridge; the current callback
recognizes `restart=2` and starts new PKCE instead of exchanging old parameters.
Legacy callbacks without a verifier receive a readable HTTP 409 upgrade
message that their existing error handler can display.

## Protected Routes

| Group | Route | Page |
| --- | --- | --- |
| Core | `/dashboard` | Dashboard |
| Analytics | `/spending` | Expense Analysis |
| Analytics | `/merchants` | Merchant Intelligence |
| Analytics | `/income` | Income Analysis |
| Analytics | `/income-expense-flow` | Cash Flow |
| Analytics | `/comparison` | Comparison |
| Analytics | `/year-in-review` | Year in Review |
| Analytics | `/ai-canvas` | AI Canvas |
| Wealth | `/net-worth` | Net Worth |
| Wealth | `/forecasts` | Trends and Forecasts |
| Wealth | `/investments/analytics` | Investment Analytics |
| Wealth | `/investments/sip-projection` | Projections |
| Wealth | `/investments/returns` | Returns Analysis |
| Commitments | `/subscriptions` | Recurring |
| Commitments | `/bill-calendar` | Bill Calendar |
| Planning | `/budgets` | Budgets |
| Planning | `/goals` | Financial Goals |
| Planning | `/fire-calculator` | FIRE Calculator |
| Planning | `/anomalies` | Anomaly Review |
| Planning | `/review` | Review Queue |
| Planning | `/data-health` | Data Health |
| Tax | `/tax` | Income Tax |
| Tax | `/tax/gst` | Indirect Tax (GST) |
| Tax | `/tax/foreign-assets` | Foreign Assets |
| Tax | `/tax/ais` | AIS Import |
| Data | `/transactions` | Transactions |
| Data | `/upload` | Upload and Sync |
| Data | `/settings` | Settings |
| Owner | `/admin` | Admin (listed only for an `is_admin` account) |
| Mobile | `/more` | More |

## Shared Time Filter

`AnalyticsTimeFilter` appears on nine pages:

- Dashboard
- Expense Analysis
- Income Analysis
- Cash Flow
- Year in Review
- Net Worth
- Trends and Forecasts
- Investment Analytics
- Returns Analysis

Available modes are:

- All time
- FY
- Year
- Month

It is one control: the chosen range holds its own previous and next arrows and, when the data dates are known, a list to jump to any period (`components/shared/PeriodStepper.tsx`). It sits in a `StickyToolbar` with `inline`, so on wide screens it shares the title's row, and it stays pinned while scrolling. Other period controls use the same stepper: Income Tax and Bill Calendar (arrows only), GST (arrows and list), and Comparison and Foreign Assets (`PeriodListStepper`).

Year in Review limits the control to Year and FY. The filter does not provide a custom date range. Previous and next navigation is bounded by the available data range where that range is known.

## Core

### Dashboard

**Route:** `/dashboard`

**Source:** `frontend/src/pages/DashboardPage.tsx`

Purpose: operating view for the selected period.

Two views share the page, switched in the header and remembered per device: **Tiles** (the default) and **Full**. `/overview` redirects here.

Tiles (`frontend/src/pages/dashboard/DashboardTiles.tsx`) are pictures that each open the page behind them. Each one loads, fails and retries on its own:

- Spending this month (the last finished month leads until this one has spending), net saved, safe to spend until payday, net worth, and where the money went. Only net saved and where it went follow the time filter.
- Budgets: the four most used this month, with a tick at each alert threshold (`/api/analytics/v2/budgets`).
- Goals: the four open goals closest to done, as rings (`/api/analytics/v2/goals`).
- Recurring bills of the next seven days on a timeline.

Full displays, from the top. The first three sit below the time filter, outside the period-settling wrapper, and do not follow the selected period:

- Safe to spend until payday, with the per-day allowance, the breakdown, the spending pace and a low-balance warning (`components/analytics/SafeToSpendCard.tsx`). Its 30-day balance projection opens from the card and lazy-loads `BalanceProjectionChart`, which hosts the "Warn me below" threshold, kept in `localStorage` per signed-in identity.
- Weekly recap of the last full Monday to Sunday week in India time (`components/analytics/WeeklyRecapCard.tsx`): spending against the average of up to four earlier weeks, the top category movers, the book-value net-worth change and its driver, recurring commitments due today and in the next seven days, open anomalies, and days to payday. An optional Explain button asks the configured AI assistant for a three-sentence summary of those figures.
- Watchlist: saved views pinned from Transactions as tiles (`components/analytics/WatchTiles.tsx`), each showing month to date against the same days last month with the last six complete months behind it, with Arrange to reorder or unpin. When nothing is pinned it offers last month's top three spending categories as one-tap pins.

Then, for the selected period:

- Ledger snapshot through configurable Quick Insights.
- Confirmed or recently seen recurring expenses as fixed commitments, with the older unconfirmed ones named as left out.
- Age of Money and Days of Buffering. Buffering uses only accounts classified as Cash, Bank Accounts, or Other Wallets, then subtracts credit-card debt and overdrawn balances. See [CALCULATIONS.md](CALCULATIONS.md) for the definition.
- Financial Health Score.
- Income Sources and Expense Sources pies with drill-down links.
- Grouped monthly income-versus-spending bars for complete months, then the month in progress up to today as faded bars, outside the panel's totals.

When the selected period contains no transactions, Full shows a full-page prompt: an upload prompt for an empty ledger, or a link to the full history when data exists outside the period. With history, Safe to spend still shows above that prompt, because it depends on today, not on the period.

Primary sources:

- `/api/calculations/*`
- `/api/analytics/*`
- `/api/analytics/v2/recurring-transactions`
- `/api/dashboard-metrics/pulse` (Age of Money, Days of Buffering and investment transfers, part of the period snapshot) and `/api/dashboard-metrics/health` (Financial Health Score, requested with the page's other reads)
- `/api/safe-to-spend` and `/api/safe-to-spend/projection`
- `/api/weekly-recap`; Explain uses `POST /api/ai/bedrock/chat`, or a browser-direct provider call plus `POST /api/ai/usage/log`
- `/api/saved-views/tiles`; pins use `PUT` and `DELETE /api/saved-views/{view_id}/pin`, `PUT /api/saved-views/pins/order` and `POST /api/saved-views/pins/category`

The page never downloads the full ledger (`/api/transactions/all`).

Safe to spend and the Weekly recap are keyed under the `analyticsV2` family and the IST day, so uploads, preference saves, recurring edits and anomaly reviews refresh them and they turn over at midnight India time; Safe to spend re-reads the day every minute and when the page returns to the foreground. Explain shares the `['ai-config']` query with the chat widget and refreshes `['ai-usage']`. Demo mode answers each read from the demo ledger (`lib/demo/demoSafeToSpend.ts`, `demoWeeklyRecap.ts`, `demoWatchTiles.ts`, `demoDashboardMetrics.ts`); the pins are read-only there and Explain shows the demo-mode message.

## Analytics

### Expense Analysis

**Route:** `/spending`

**Source:** `frontend/src/pages/spending-analysis/SpendingAnalysisPage.tsx`

Displays:

- Spending, monthly average, category count, and largest expense.
- 50/30/20 context, as one split bar with a card per leg.
- Expense Breakdown, as a Map (treemap) or a List of categories and subcategories (`components/analytics/ExpenseTreemap.tsx`).
- Monthly expense trend, with the month in progress faded up to today.
- Spending trends: one card that switches between Categories and Subcategories, each as a month heatmap by default with a Lines switch (not offered for a one-month range) (`components/SpendingTrendsCard.tsx`).
- Cohort views.

Under a category filter the 50/30/20 card and the cohort views are not rendered, and Spending trends shows subcategories only.

Category deep links use the `category` query parameter. Calculations combine the filtered ledger with user preferences such as essential categories.

### Merchant Intelligence

**Route:** `/merchants`

**Source:** `frontend/src/pages/merchant-intelligence/MerchantIntelligencePage.tsx`

Displays:

- Payee count, biggest and most frequent payee, average payment, and how few payees reach 80% of tracked spend.
- Which payees drive the spend: a Curve of the running share over every payee, biggest first, with the 80% point marked, or the biggest Payees as bars (`components/PayeeConcentrationCard.tsx`).
- Ranked merchants with spend, transaction count, average ticket, and first and last seen.
- Recurring-only filter and free-text search.

Primary source: `/api/analytics/v2/merchant-intelligence`.

Merchant labels are derived from transaction notes. A note that cannot be resolved to a confident merchant is kept as a full descriptor rather than being truncated to its first word, so unrelated purchases are not merged under one label.

### Income Analysis

**Route:** `/income`

**Source:** `frontend/src/pages/income-analysis/IncomeAnalysisPage.tsx`

Displays:

- Total and average income.
- Primary source share and income trend, with the month in progress faded up to today.
- One Income Sources card (`components/IncomeSourcesSection.tsx`): a split bar and a row per category that expands to subcategories, with an arrow to its transactions.
- Monthly income series and category drill-down.

Primary sources:

- `/api/calculations/income-analysis`
- `/api/calculations/data-date-range`
- `/api/calculations/category-breakdown`
- `/api/calculations/category-monthly-history`

The active route is `/income`, not `/income-analysis`.

### Cash Flow

**Route:** `/income-expense-flow`

**Source:** `frontend/src/pages/income-expense-flow/IncomeExpenseFlowPage.tsx`

Displays:

- Income, expenses, savings, and savings rate.
- Desktop Sankey from income sources through total income into expense categories and savings.
- Mobile vertical flow summary below the desktop breakpoint.

The largest nodes are retained and smaller nodes are grouped into Other so displayed flows reconcile with totals.

### Comparison

**Route:** `/comparison`

**Source:** `frontend/src/pages/comparison/ComparisonPage.tsx`

Modes:

- Month
- Year
- FY

Each side has an independent period stepper (arrows hidden on phones). The page compares:

- Income, expenses, savings, and savings rate, as tiles with one bar per period
- Expense and income category tables, each row a dumbbell from period A to period B on a shared scale
- A Ranks view of Expense Categories, as a slope chart of the top 10 by combined spend: each line runs from period A to period B, with rank moves, colored by rise or fall
- Generated comparison insights

There is no custom-range mode, net-worth delta, or normalized trend overlay.

### Year in Review

**Route:** `/year-in-review`

**Source:** `frontend/src/pages/year-in-review/YearInReviewPage.tsx`

Supports Yearly and FY views. In the first 14 days of a new period it opens on the previous one when the ledger reaches back before it.

Headline metrics:

- Total Spending
- Total Income
- Savings Rate
- Daily Average

Also displays a spending heatmap, monthly breakdown, day-of-week analysis, and generated year insights. It does not include merchant-growth, category-growth, net-worth, or milestone sections.

Day colours rank the elapsed days into four groups by amount (`quartileCuts`). The heatmap is desktop-only; phones get month tiles, because day cells are far below a 44px touch target. It waves in week by week and retints in a sweep when the year changes. Legend swatches highlight one level, and the grid is one tab stop: arrow keys move, Enter or Space selects a day, and Escape clears.

### AI Canvas

**Route:** `/ai-canvas`

**Source:** `frontend/src/pages/ai-canvas/AiCanvasPage.tsx`

A chat that answers with charts. The request goes through the shared `useChat` tool loop with the 19 data tools plus two browser-side tools: `calculate` (`calculatorTool.ts`) and `render_chart` (`renderChartTool.ts`). The model fetches the numbers, usually with `aggregate_transactions`, or computes them with `calculate`, then calls `render_chart` with a title, a chart type, labels and series of values, one per label, or `links` for a sankey. The arguments are columns rather than row objects so a chart fits in a round's 1024 output tokens. `chartSpec.ts` validates them and returns an error the model reads and corrects, so nothing malformed reaches a chart.

The 16 chart types and their limits (`chartSpec.ts`):

| Type | Draws | Limits |
| --- | --- | --- |
| `bar`, `stacked_bar`, `horizontal_bar`, `line`, `area`, `stacked_area` | Periods or groups side by side, parts of a total over time, a ranking, series over time | 1 to 60 labels, 1 to 6 series |
| `combo` | Bars with a line, a rate optionally on a right axis | 1 to 60 labels, 2 to 6 series, each with `kind` bar or line and at least one of each |
| `pie`, `donut` | Parts of one whole (a donut shows the total in its centre) | 1 series, at most 7 labels, no negatives, sum above 0 |
| `radar` | A 0 to 100 profile | 1 series, 3 to 12 labels, values 0 to 100 |
| `treemap` | Parts of a whole with many items | 1 series, 2 to 40 labels, no negatives, sum above 0 |
| `sankey` | Flows from one thing to another | 1 to 40 `links` of `{from, to, value}`, each value above 0, no self or repeated pair, at most 30 nodes, no cycles |
| `slope` | Each item between two periods | 2 series (start, then end), 2 to 12 labels |
| `scatter` | Two measures per item | 2 series (x, then y), 2 to 60 labels as point names |
| `heatmap` | A grid of rows by columns | 1 to 24 rows, 1 to 12 series as columns |
| `waterfall` | How signed steps add up to a net change | 1 series, 1 to 24 labels; the chart adds the Net bar, so a last step equal to the running total is rejected |

Cartesian types draw with the Standard Bar and Area wrappers and `combo` with `CartesianChart`; pie, donut, radar, treemap, sankey and slope use the kit's components; scatter, heatmap and waterfall are canvas-only SVG renderers inside `ChartFrame`. Scatter names its outliers first and skips any label that would overlap another, and an axis whose short ticks would repeat ("1.1L" twice) switches to whole-rupee ticks. Canvas line and area charts have no range brush. Currency values read in whole rupees unless a value has paise.

`calculate` runs the maths in code (`calculators.ts`, SIP growth reusing `lib/finance/sipProjection.ts`): `sip` (monthly amount, optional yearly step-up and starting amount), `lumpsum`, `loan` (an EMI schedule of principal and interest paid and the balance per year), `inflation`, `goal` (the monthly SIP that reaches a target) and `cagr`, for 1 to 50 years, returning yearly rows in whole rupees with a summary and the assumptions. Every chart records a `source`: `ledger` when every value came from the data tools, `calculated` for projections and what-ifs computed from them or by `calculate`, and `estimate` only when the user asked for outside figures (inflation, index returns), drawn from general knowledge and marked approximate. The card shows it as a badge: Your data, Calculated, or Estimate, not your data.

The canvas prompt (`canvasPrompt.ts`) requires a chart in the same turn: no announcing, no refusing, no retracting earlier answers. A measure the ledger does not store directly, such as tax deductions, is charted from the categories that represent it (80C, 80D, NPS, home-loan interest, rent for HRA and so on) and labelled as a stand-in, and every number in the takeaway must be a drawn value or their exact sum, minimum or maximum. Earlier answers' tool calls and results stay in the conversation, hidden from the transcript, so a follow-up redraws from them instead of fetching again.

While a request runs, a generating card (`components/GeneratingCard.tsx`) holds the next chart's place: a chart-shaped skeleton, "N of M steps" with the elapsed seconds, and the step list in words (`canvasSteps.ts`), built from `useChat`'s `onToolStart` and `onToolEnd` events: reading the request, each tool call ("Totalling expenses by month for Rent, 2023-11-01 to 2026-10-31"), then writing the takeaway. A step the model has to correct shows as retrying. Stop stops waiting; on the Python Vercel runtime it cannot cancel a call already sent, which still counts toward the day's usage, and its tooltip says so. A failed request shows the error with Try again, which sends the same request again.

Each chart card has its source badge, a Chart/Table switch (the table is a sortable `DataTable` of the exact drawn values, stacked cards on phones; a sankey lists From, To and Value, a waterfall adds its Net row), up to three follow-up chips that send a redraw request for the same chart (as a line, as bars, stacked area or stacked bar, grouped by quarter, as a pie, a treemap or a ranking, whichever fit the data), the request it came from, and "How this was made": the data look-ups and calculations behind it in words and the model's `source_note` (what was used or assumed), stored with the chart. A chart drawn only from results already in the conversation says so; an estimate lists no look-ups, its badge and note explain it.

The canvas keeps at most 12 charts in `sessionStorage` under the signed-in user's id, so a reload keeps them, closing the tab drops them, and every stored chart, look-up list included, is validated again on load. Phone to `lg`: the chat (composer first, the latest reply under it, the conversation behind a toggle), then the charts; from `xl` the chat is a full-height 24rem column on the left with the conversation always open and the composer at its foot, and the canvas fills the rest. The newest chart (or the one being drawn) spans the canvas and older charts fill an auto-fit grid of at least 26rem columns, so a row is never half empty; the empty canvas matches the chat column's height. A screen-reader status region announces "Drawing your chart" and the chart count when a run ends; the conversation is a `log` region. The floating assistant button is hidden on this page. Each chart costs three or four model calls (a category look-up when needed, the data, the chart, the takeaway) against the app-mode daily limit. Demo mode shows an explanation instead, because the assistant is off there, and a personal-key setup without a stored key links to Settings.

## Wealth

### Net Worth Tracker

**Route:** `/net-worth`

**Source:** `frontend/src/pages/net-worth/NetWorthPage.tsx`

Displays:

- Net worth, total assets, and total liabilities.
- One card with four views (`components/NetWorthSeriesView.tsx` draws all but Milestones):
  - Trend: the transaction-derived book value, with the next milestone marked.
  - Projection: a compound band. The average monthly saving grows at the measured CAGR of yearly savings (the last up to three complete years, needing 24 complete months, held within plus or minus 15% a year) for the five years the chart draws, then holds. A line for the same saving every month is drawn beside it when the projection compounds. Milestone ETAs follow the same path (`pages/net-worth/netWorthCompound.ts`).
  - Milestones: the staircase, with the full dated table under a disclosure.
  - By type: the trend split by today's account mix.
- One split bar of asset groups (two or more) above the asset accounts.
- Expandable account-category tables.
- Credit-card health.

There are no asset/liability donut charts or separate liquid-net-worth and emergency-fund KPI cards.

Primary sources:

- `/api/calculations/daily-net-worth`
- `/api/calculations/account-balances`
- User account classifications.

### Trends and Forecasts

**Route:** `/forecasts`

**Source:** `frontend/src/pages/trends-forecasts/TrendsForecastsPage.tsx`

Displays filtered monthly income, expenses, and savings with rolling context, the month in progress faded up to today, trend metrics, a savings-rate bar for each completed month against the goal with the running rate as a line, and a Table view of the same months (completed months only, the last 8 with Show all for the whole selected range), switched in the card's header.

Historical data is capped at today. Projection pages build their own future ranges.

### Investment Analytics

**Route:** `/investments/analytics`

**Source:** `frontend/src/pages/investment-analytics/InvestmentAnalyticsPage.tsx`

Configured account mappings are normalized into four display categories:

- FD and Bonds
- Mutual Funds
- PPF and EPF
- Stocks

Displays:

- Book-value contributions
- Portfolio Assets: accounts that hold money, with the closed ones counted apart
- Recorded investment P and L
- Largest holding and its share of invested value
- Optional Monthly Target
- Asset Allocation, By class as one split bar or By account as a table of value and share (`components/HoldingsCard.tsx`)
- Growth chart. The cards and allocation are as of today; the time filter changes this chart only
- Mutual funds from a CAS: market value with XIRR beside it, split into cost and gain or loss, a NAV status line (AMFI date, last check, stale message, a Check for new NAVs button), the imported statements, a holdings table (stacked cards on phones) and a CAS import panel (`components/MutualFundsSection.tsx`). The section also shows when no ledger accounts are classified.

Balances come from `/api/calculations/account-balances` with `end_date` set to today (`useAccountBalances`), and the growth series is shifted so its last day equals them (`alignGrowthToBalances`).

The ledger figures above are cost basis, and the page says so. Portfolio return and
XIRR for those need market values absent from the imported statements; mutual
funds imported from a CAS carry market value and XIRR instead. There is no
eight-type holdings editor on this page.

CAS data sources: `GET /api/mf-holdings` (demo: `lib/demo/demoMfHoldings.ts`) and `POST /api/upload/cas`, a multipart upload that is off in demo mode. The import mutation clears the password field after every attempt and drops the settled mutation at once, so the password does not stay in the mutation cache.

### Projections

**Route:** `/investments/sip-projection`

**Source:** `frontend/src/pages/mutual-fund-projection/MutualFundProjectionPage.tsx`

Combines detected mutual-fund transfers and account balances with user inputs:

- Current value
- Monthly SIP
- Annual step-up
- Expected return
- Projection years

Outputs invested amount, projected value, gains, one card with a Growth path
and a yearly Breakdown view, the expected-value benchmark, and PPF/EPF/NPS
instrument projections. Historical Total Return and
XIRR require an explicit current-value input; the book balance alone does not
enable those return tiles.

### Returns Analysis

**Route:** `/investments/returns`

**Source:** `frontend/src/pages/returns-analysis/ReturnsAnalysisPage.tsx`

Displays:

- Realised income, costs, and net investment P and L.
- Count of booked income and cost events.
- Monthly investment cash flows.
- Dividend, interest, profit/loss, and broker-cost breakdowns, as a waterfall down to the net.
- Book-value holdings.

Uses the shared time filter and client-side classification of user-scoped
transactions and balances. The valuation notice explains why CAGR and monthly
ROI cannot be derived from these cost-basis statements.

## Commitments

### Recurring

**Route:** `/subscriptions`

**Source:** `frontend/src/pages/subscription-tracker/SubscriptionTrackerPage.tsx`

Displays recurring income as one bar split into bills and what is left (or the bills past income), the next bills on a timeline, then Confirmed, Detected, Needs review, Repeat spending and Paused items. The headline counts confirmed and recently seen items; the rest stay out of it until confirmed. Each group's header says what it adds to the totals and what it holds outside them. Repeat spending starts closed, and a commitment with no amount is left out of the next bills. Card amounts are effective amounts; an edited commitment shows an Edited chip and its detected amount with Reset.

Actions:

- Confirm a detected item.
- Add an item manually.
- Change an amount in place, or reset it to the detected amount (`useRecurringAmount`). The amount is entered in INR.
- Update name, cadence, category, or active state in the edit form; the amount is sent only when it changed.
- Delete an item.

Mutations use `POST`, `PATCH`, and `DELETE /api/analytics/v2/recurring-transactions`. An amount edit sends `PATCH {expected_amount}` or `{reset_amount: true}` and writes the answered amount state (`expected_amount`, `detected_amount`, `amount_edited`) into every cached recurring list before the refetch. Demo mode answers the list from `lib/demo/demoRecurring.ts`, where Mobile Recharge carries an edited amount.

### Bill Calendar

**Route:** `/bill-calendar`

**Source:** `frontend/src/pages/bill-calendar/BillCalendarPage.tsx`

Displays:

- Next upcoming bill.
- Month grid with recurring and scheduled items.
- From `sm`, each day shows its first bill as a pill with a `+N` count; on phones, amount-scaled dots from 4px to 9px.
- Due, paid, missed, and variance context.
- Focused-day details.
- Credit card due dates as their own entries, purple while unpaid, red when overdue and green when paid (`cardBills.ts`). Only the latest unpaid statement asks for money and counts in the month's total, at what is left to pay. Paid statements and the open cycle's spend so far are informational markers outside every total and the next-bill pick.
- Advance tax instalment dates on 15 June, 15 September, 15 December and 15 March (`taxBills.ts`, dates from `lib/tax/advanceTaxRules.ts`). They carry no amount, stay outside totals, and link to `/tax`.
- Below the selected-day panel, the Card statements panel (`components/analytics/CardCyclesPanel.tsx`): four tiles (Due on statements, Unbilled so far, Next due, Cash after dues), a per-card table and a paying-account table that stack as cards below `sm`. It renders nothing when the user has no open credit cards, shows an import prompt when cards lack card days, and names closed cards it leaves out.

Data comes from recurring commitments (`GET /api/analytics/v2/recurring-transactions`), `GET /api/card-cycles?history=12` (shared with the panel), and calendar utility calculations. Card days, which only a Money Manager backup import writes, set each cycle. Demo mode answers the cycles from `lib/demo/demoCardCycles.ts`.

## Planning

### Budgets

**Route:** `/budgets`

**Source:** `frontend/src/pages/budget/BudgetPage.tsx`

Displays, in order:

- Category budgets for the current IST month (`components/CategoryBudgets.tsx`, state in `useCategoryBudgets.ts`): a totals band (Budgeted, Spent, Left to spend or Over budget, Need attention), active budgets sorted by usage, and a Paused group. Each row has inline limit and alert-threshold editing, pause or resume, and delete with a confirmation. Rows read On track, Near limit, Over limit (Limit reached at exactly the limit) or Paused. Add budget reuses `CreateBudgetForm`, which Settings > Financial Settings (Budget defaults) also uses.
- The 50/30/20 analysis (`components/BudgetRuleSection.tsx`): a Where the income went card (`IncomeSplitCard.tsx`: Needs, Wants, Savings and Unallocated over the targets), then, under a heading with your saved targets, Needs, Wants, and Savings cards with target, actual, delta and score for each bucket, grouped category averages, and a sticky period picker (3 mo, 6 mo, 1 yr, 2 yr, 5 yr, All, FY, Custom; 1 yr by default) that applies to this part only.

Sources: `GET /api/analytics/v2/budgets?active_only=false` (`useAllBudgets`), `PATCH` and `DELETE /api/analytics/v2/budgets/{budget_id}` (`useUpdateBudget`, `useDeleteBudget` in `hooks/api/useBudgetMutations.ts`), `POST /api/analytics/v2/budgets` (`useCreateBudget`), and `/api/analytics/v2/spending-rule` for the 50/30/20 part.

Budget writes invalidate every `budgets` query, so the navigation badges, mobile tab bar, notification center and Dashboard tile refresh with the page. A load failure in either part shows a retry inside that part and leaves the other usable. Demo mode serves the list from `lib/demo/demoBudgets.ts` and answers writes with a demo-mode toast.

### Financial Goals

**Route:** `/goals`

**Source:** `frontend/src/pages/goals/GoalsPage.tsx`

Displays:

- Savings pool summary.
- Inline Create Goal form.
- Goal progress and feasibility, one ring per goal; opening a goal shows its figures, projection and edits.
- Average-monthly-savings projections.
- Persisted current amounts and allocations for signed-in users.

`useGoalActions` uses `POST /api/analytics/v2/goals` for creation and `PATCH` or
`DELETE /api/analytics/v2/goals/{goal_id}` for changes. The backend validates
payloads, scopes queries to `CurrentUser`, and returns `current_amount`.
Mutations invalidate goal queries. Failed edits keep the form open; deletion
uses a confirmation dialog.

Demo actions update page-local sample goals and never call these mutations.
The identity-keyed page discards that state when remounted.

`LegacyGoalRecovery` appears only for authenticated, non-demo sessions. It
compares recognized older browser values with positive goal IDs fetched for
the current account: allocations, name, target amount, calendar date, and
hidden-goal choices. Recovering fields requires explicit selection and
ownership confirmation; deletion has a separate confirmation. IDs 1-4 carry
a possible-demo warning because the original global keys contain no account
ownership.

Recovery PATCH sends only selected fields. A selected allocation becomes the
absolute `current_amount`; unselected fields and account notes are retained.
A hidden-goal entry records only an earlier browser hiding choice. Keeping
the goal visible or dismissing displayed changes makes no server mutation.

Before acting, recovery refetches the goal, rejects changed server or browser
values, and checks the session around writes. Failed writes preserve the
draft and original values. These are frontend preflight checks; the APIs do
not add atomic server version preconditions. The three original global keys
are never changed. Separate acknowledgment markers are keyed by account,
goal, and field, and store the reviewed value. They suppress the same proposal
only after a confirmed choice or successful write. Changed browser values can
be reviewed again.
If marker storage fails after an account update, the UI distinguishes the
successful update from the browser's inability to remember it. No legacy
value is automatically applied, imported, or deleted.

### FIRE Calculator

**Route:** `/fire-calculator`

**Source:** `frontend/src/pages/fire-calculator/FIRECalculatorPage.tsx`

The page has three tabs, each keeping its own edits and results while you switch: FIRE, Retirement and Monte Carlo.

Displays:

- FIRE number.
- Years to FIRE.
- Coast FIRE.
- Savings rate.
- Lean, Barista, Standard, and Fat variants, as bars with a You today line at current net worth.
- Retirement corpus and contribution projections.
- Monte Carlo tab: success rate (also as 100 dots), median balances at retirement and at the end age, failure ages, a 10th to 90th and 25th to 75th percentile fan, and an optional equity drawdown stress test.

Inputs include safe withdrawal rate, real return, retirement horizon, Barista income, inflation, and expected nominal return. Defaults are seeded from the average complete month since the earning start (`GET /api/calculations/monthly-aggregation` and `preferences.earning_start_date`, else the first salary-like income); the header note names the first month.

The Monte Carlo tab runs on demand (1,000, 5,000 or 10,000 seeded lifetimes) in a Web Worker built from `src/workers/monteCarlo.worker.ts`, with a main-thread fallback when workers are unavailable. It seeds equity, debt and cash pots from net worth, so it also reads `GET /api/calculations/account-balances`, `GET /api/account-classifications` and `preferences.investment_account_mappings`; those requests start when the tab opens. The engine is `lib/finance/monteCarlo.ts` (see [CALCULATIONS.md](CALCULATIONS.md)).

### Anomaly Review

**Route:** `/anomalies`

**Source:** `frontend/src/pages/AnomalyReviewPage.tsx` with `frontend/src/pages/anomaly-review/`

**Data:** `GET /api/analytics/v2/anomalies`, read three ways: the list with `limit=200` and the type, severity and `include_reviewed` filters; an unfiltered read for the type chips, which is the same request unless a filter is set; and the envelope totals (`count`, `summary`) for the severity summary card. `GET /api/preferences` feeds the detection panel. Reviews use `POST /api/analytics/v2/anomalies/{anomaly_id}/review`.

Anomaly types, in display order:

- Possible Duplicate
- Fee or Interest
- Missing Recurring
- Budget Exceeded
- Closed Account Activity
- Large Transfer
- Unusual Category
- High Expense

Cards sort open first, then by that order, severity and newest month, and render as one-line rows, 20 at a time with Show more; opening a row shows its reasons and actions.

Actions:

- The two review outcomes in the type's own words (`dismiss` false or true); the chosen label becomes the note when none was typed
- Add Note
- A link to the page that owns the fix: commitments, budgets, closed accounts in Settings, or Spending on the category

Filters are severity pills, a Show reviewed toggle, and one chip per type with its count (pressing it again clears it). The type filter lives in the `type` URL parameter. Rows with an expected amount show how many times it was seen, with a bar on a log scale. The header's Tune detection button opens the Anomaly Detection panel, which saves `anomaly_expense_threshold`, `anomaly_types_enabled` and `auto_dismiss_recurring_anomalies` with `PUT /api/preferences/anomaly-settings`, then calls `POST /api/analytics/v2/refresh`. Demo mode builds the list from the demo transactions (`lib/demo/demoAnomalies.ts`, without the missing-entry check) and blocks saves and reviews.

### Review Queue

**Route:** `/review`

**Source:** `frontend/src/pages/review-queue/ReviewQueuePage.tsx`

Reads `GET /api/review-queue?limit=20` with `staleTime` set to infinity and `gcTime` 0, so a later visit never shows cards an earlier one decided. The window is the last 30 days ending on the newest income or expense row (or today when rows run past today), newest first, with transfers and excluded accounts left out.

Actions:

- Keep: swipe right, the Keep button, or K
- Change: swipe left, the Change button, or C. It opens the category picker with the category suggester's picks first
- Undo: the Undo button or U, back through every decision of the visit

Decisions apply at once and save in order in one mutation scope (`PUT /api/review-queue/{transaction_id}` per card, `DELETE` for Undo); a failed save puts its card back on top and closes the picker. The next batch is read once every write settles. One `POST /api/analytics/v2/refresh` runs when the queue ends or the page unmounts after a change, then the ledger and rollup queries are invalidated. States: loading skeleton, `PageErrorState` with Retry, an empty state linking to Upload and Sync when there is no income or expense row, and an end card with the visit's counts and Undo last. Demo mode serves the newest 20 demo rows from `lib/demo/demoReviewQueue.ts` and sends no writes.

### Data Health

**Route:** `/data-health`

**Source:** `frontend/src/pages/data-health/DataHealthPage.tsx`

Displays:

- A banner with the last date the ledger covers, the days since then that are unimported, and the covered share of the timeline as a bar from the first transaction.
- Rows processed, inserted, and already present from the most recent import.
- Placeholder-note, uncategorized, and future-dated row counts.
- Whether the analytics rollups are behind the committed transactions, with an in-place recompute action.
- A Reconciliation panel (`pages/data-health/components/ReconciliationPanel.tsx`) with one verdict on whether the ledger agrees with the bank: Ledger agrees with the bank, Ledger needs attention (a mismatched account or a missing bank alert) or Not checked yet, the share of checked accounts that match, and four counts (accounts matched, accounts mismatched, changed since check, missing bank alerts). It reads the `reconciliation` object of the data-health response, so it adds no request, and it is absent when the backend omits the object or could not read it.
- Balance checks per account: a freshness dot, the ledger balance today, and the newest check's verdict. The verdict is one of: matched, off by an amount, rows dated after the check, idle for 30 days, or never checked. Opening an account records, edits or deletes checks and shows a month-by-month coverage grid: months with rows, gaps between the first and last row, and months with checks (`pages/data-health/components/BalanceChecksPanel.tsx`).
- Bank alerts not in your ledger (`components/shared/BankAlertsPanel.tsx`): missing alerts newest first with payee, Debit or Credit, date, bank and last four digits, an After last backup tag, the amount and an Ignore button; an Ignored disclosure with Restore; and, until the first alert arrives, the steps to set up a Bank alert inbox token and a Shortcut.

Primary source: `/api/analytics/v2/data-health`.

Secondary sources: `GET /api/balance-checks` (with `POST`, `PUT` and `DELETE` for checks) and `GET /api/bank-alerts?days=60` (refetched on mount, because a Shortcut adds alerts server-side; `PATCH /api/bank-alerts/{id}` ignores or restores one). Each panel runs its own query, so a failed read shows Try again inside the panel and leaves the rest of the page in place. In demo mode `generateDemoBalanceChecks` builds the checks from the demo ledger with three sample checks, and `generateDemoBankAlerts` builds sample alerts; saving, Ignore and Restore are off.

When the rollups lag a committed import, the page states that displayed figures come from the previous import rather than showing them as current.

## Tax

### Income Tax

**Route:** `/tax`

**Source:** `frontend/src/pages/tax-planning/TaxPlanningPage.tsx`

Displays:

- Old and new regime comparison, as one tax bar per regime with the saving.
- Effective tax rate: this year's rate on a meter above the rate curve of both regimes.
- Taxable-income classification.
- Deductions and regime recommendation.
- Salary and RSU projection mode.
- Multi-year projection table.
- Optional projected TDS schedule for the current FY.
- Withholding to date (running year), which shows the actual payroll TDS from an imported AIS beside the estimate. Other years with a saved AIS show its TDS in `AisTdsCard`.
- Advance tax planner and Filing calendar panels (the deadlines on a timeline).

Tax math is client-side and uses versioned fiscal-year tax configuration. Vested RSU rows use the tax value recorded for the vest (`useTaxedRsuGrants`), else a stored vest-date stock price converted at vest-date FX when available; optional net quantity reports sell-to-cover proceeds without changing the gross taxable quantity. Upcoming rows use the configured appreciation assumption.

The estimate states its income basis, regime deduction, FY rules, and any
latest-known fallback. `getStandardDeduction(fy, regime)` defaults to the new
regime for existing callers. The old regime stays at INR 50,000; the new regime
uses INR 75,000 from FY 2024-25. Regime comparison, break-even, effective-rate
charts and their current-regime marker, and previous-year values use the
corresponding regime's rules.

Old-regime deduction inputs load and save through `/api/tax-deductions/{tax_year}` (`hooks/api/useTaxDeductions.ts`), keyed by `taxYearKey(fy)`, such as `2026-27`. `components/useDeductionDraft.ts` keeps unsaved edits per year and passes them to the comparison as they are typed. `DeductionSaveBar` shows the save state with Save deductions and Clear. The capped sections (80C, 80CCD(1B) and 24(b)) draw a `ProgressBar` of the limit used. `lib/tax-config` has an explicit Tax Year 2026-27 entry (Income-tax Act 2025 s.202 and Finance Act 2026, with the same figures as FY 2025-26). It also provides `formatTaxYearLabel(fy)` for the "Tax Year" name from 2026-27, and `TAX_SECTIONS` with `formatSectionRef(key, fy)` for labels such as "s.123 (old 80C)". Demo mode answers the GET from the demo ledger (`generateDemoTaxDeductions`) and blocks Save and Clear with the demo toast.

The Advance tax panel (`components/AdvanceTaxPlanner.tsx` with `AdvanceTaxInstalments.tsx` and `advanceTaxInputs.ts`) renders inside `TaxOverviewSections` after the withholding cards, and the Filing calendar panel (`components/FilingCalendar.tsx`) after `TaxOverviewSections`. They read `useTaxPlanning` (transactions, preferences and, when there are RSU grants, `GET /api/rsu-tax/vest-fx`) and the RSU grants from `preferencesStore`; for a year that has ended the planner also reads the saved AIS totals, which **Use your AIS total** puts in its TDS field (`AdvanceTaxTdsField.tsx`). The rules are in `lib/tax/`: `advanceTaxRules.ts` (the INR 10,000 gate, the instalment dates and `advanceTaxDueDates`), `advanceTax.ts` (the plan, ledger payment matching and s.234C or s.425 interest), `advanceTaxInterest.ts` (s.234B default interest), `taxPayments.ts` (rows named Advance Tax or self-assessment) and `filingDeadlines.ts`. The Withholding to date card reads `GET /api/tax-ais/{tax_year}` for the selected April to March year and links to `/tax/ais`.

### Indirect Tax (GST)

**Route:** `/tax/gst`

**Source:** `frontend/src/pages/gst-analysis/GSTAnalysisPage.tsx`

Estimates indirect tax from categorized expenses and date-aware GST slab rules. Results are estimates because imported bank rows do not contain invoice-level GST components.

### Foreign Assets

**Route:** `/tax/foreign-assets`

**Source:** `frontend/src/pages/foreign-assets/ForeignAssetsPage.tsx`

Lazy and protected, in the Tax nav group. Displays, under a `StickyToolbar` with the calendar-year stepper and Export CSV:

- The FAST-DS 2026 check card, while declarations are open. After the deadline it moves below the other sections as a collapsed section marked Closed.
- Schedule FA (Table A3 rows per lot, `DataTable` with `mobileCards`).
- The lot ledger (`DataTable` with `mobileCards`).
- Sales and dividends, with an add form (an optional SBI TT buying rate per entry), an action to link a record the worksheet cannot place, and delete.

Data: `GET /api/rsu-tax/lots` first (database only), then `GET /api/rsu-tax/schedule-fa?year=` (previous data kept while the year changes) and `GET /api/rsu-tax/fast-ds`, which wait on market data. Writes: `POST`, `PATCH` and `DELETE /api/rsu-tax/events`. The empty state links to Settings when no vest has happened. Settings > Income and Salary Structure also holds the per-vest Tax value panel (`GET`, `PUT` and `DELETE /api/rsu-tax/vest-fx`). Demo: `lib/demo/demoRsuTax.ts` builds a synthetic stock; the page is read-only there.

### AIS Import

**Route:** `/tax/ais`

**Source:** `frontend/src/pages/ais-import/AisImportPage.tsx`

Displays an unlock card (an AIS JSON drop zone; the PAN and date of birth stay in component state). After a statement opens: a sticky tax-year toolbar, the four totals plus TCS, the ledger reconciliation in both directions (with AIS and ledger bars per income head), collapsed detail sections (TDS and TCS, interest and dividends, securities and mutual fund transactions, salary annexure, other information) and the saved years.

Decryption (`lib/tax/aisDecrypt.ts`, WebCrypto PBKDF2-SHA256 and AES-256-CBC) and parsing (`lib/tax/aisParser.ts`, `aisFields.ts`, `aisClassify.ts`, `aisSummary.ts`) run in the browser. Reconciliation (`lib/tax/aisReconcile.ts`, with `aisMatch.ts`) reads the year's income rows from `/api/transactions/search` and the income classification preferences. Only `PUT /api/tax-ais/{tax_year}` with four totals leaves the browser; `GET /api/tax-ais` lists saved years and `DELETE /api/tax-ais/{tax_year}` removes one. The Income Tax page's Withholding to date or TDS from your AIS card reads `GET /api/tax-ais/{tax_year}` for the selected year. Demo: `generateDemoTaxAis` answers the GETs, the page offers a sample statement built from the demo ledger, and saving is disabled. In-browser decryption needs WebCrypto, which requires a secure context (GitHub Pages over https and localhost both provide one).

## Data

### Transactions

**Route:** `/transactions`

**Source:** `frontend/src/pages/TransactionsPage.tsx`

Columns:

- Date
- Type
- Category, subcategory, and tags
- Account
- Amount
- Note
- Tag action

Filters:

- Search
- Category
- Subcategory
- Account
- Type
- Tags
- Date range
- Amount range
- Saved view

Search, Smart search, Views and Filters share one row without a card. Applied filters show as removable chips (`ActiveFilterChips`), and on phones the filter fields open in a bottom sheet (`FilterSheet`). The table uses server pagination. Sorting is supported for Date and Amount. There is no inline edit, split, delete, or client virtualization workflow; the Review Queue changes a row's category.

The Views menu pins a saved view to the Dashboard Watchlist (`PUT` and `DELETE /api/saved-views/{view_id}/pin`, up to 8 pins). It reads the same tiles query the Dashboard uses (`components/transactions/useSavedViewPins.ts`).

A Smart search toggle (`aria-pressed`) sits in the search row. When it is on, a Smart search card under the sticky toolbar (`SmartSearchIndexCard`) shows the opt-in, progress (`ProgressBar`), coverage, the pending count, errors and Remove index (`ConfirmDialog`). Once the index has rows, the debounced search text goes to `GET /api/semantic-search` with the page filters, and the table shows up to 50 matches in relevance order (`SmartSearchResults`): pagination is hidden, the date and amount headers re-sort client-side, and Export is disabled with a title. When the server steps aside (a 400, 429 or 503), a notice with Try smart search again appears and the box matches words. Data: `GET /api/semantic-search/status` (`staleTime` 0, so turning the toggle on rechecks), `GET /api/semantic-search` (previous data kept, retry off), and `POST` and `DELETE /api/semantic-search/index` (session-guarded mutations). Demo route: `resolveDemoSemanticSearch`.

Related endpoints:

- `GET /api/transactions`
- `GET /api/transactions/facets`
- `GET /api/transactions/export`
- `PUT /api/transactions/{transaction_id}/tags`
- `/api/saved-views`
- `/api/semantic-search`

### Upload and Sync

**Route:** `/upload`

**Source:** `frontend/src/pages/upload-sync/UploadSyncPage.tsx`

Accepts `.xlsx`, `.xls`, and `.csv`, and Money Manager `.mmbak` backups (below).

Flow:

1. Parse and validate in the browser.
2. Compute a SHA-256 file hash.
3. Review source counts, dates, INR currency, and accounts, then acknowledge a complete ledger snapshot.
4. Post structured rows to `/api/upload`, which commits reconciliation and import history together.
5. Read the backend's separate analytics status and invalidate affected workspace queries.

`UploadReview` gates the upload, including forced reuploads. Rows omitted from
the confirmed snapshot are soft-deleted across the user's ledger. The backend
rejects invalid batches before reconciliation. Review is an aggregate summary,
not a row editor or column-remapping step; the expected-format table remains
static.

The normal upload performs one backend analytics refresh. A saved import with
failed analytics offers an explicit refresh-only call to
`/api/analytics/v2/refresh`. A timeout directs the user to history before
retrying because ledger persistence may already have completed.

Each committing attempt sends a fresh `Idempotency-Key` header
(`crypto.randomUUID()`), created in `handleConfirmUpload` and kept on the
failure so Retry reuses it: after a timeout the server returns the saved result
instead of importing twice, and the timeout message says "Retrying is safe".
Parse failures carry no key, and confirming a new review (including the forced
review after a conflict) mints a new one. Dry runs never send a key.

The account-scoped Import History section reads `GET /api/upload/history`, lists
the most recent runs and row counts, and switches to mobile cards below `sm`.
The newest row carries a Reconciled, Needs attention or Not checked badge taken
from the Data Health read the app already makes. Demo mode omits the section
because it has no server-side import log.

A Money Manager `.mmbak` backup takes its own flow (`useMoneyManagerImport.ts`).
The browser gzips the file with `CompressionStream` (bodies over 4.5 MB are
refused before sending) and posts it to `/api/upload/money-manager` with
`dry_run=true`. `MoneyManagerReview` shows the backup's transactions,
transfers, accounts and date range with what the import would add, update and
remove, behind a complete-ledger checkbox. Confirming posts the same bytes with
`allow_large_delete=true` and an `Idempotency-Key` created when the preview
became a review (`BackupReview.idempotencyKey`), which Retry reuses; the dry run
sends none. An `unchanged` reply shows "Already up to date" with
a forced re-import, and errors show the backend's detail.

For a backup with repeat rules or budgets, `MoneyManagerReview` adds a Repeat
rules and budgets block (`components/BackupPlanningSummary.tsx`) with the dry
run's counts and skip reasons, and the saved import's summary and toast add what
changed (`describePlanningChanges` in `moneyManagerUtils.ts`). `MoneyManagerShortcutButton`,
above Import History, runs the `Ledger Sync Backup` iOS Shortcut through
`shortcuts://run-shortcut?name=Ledger%20Sync%20Backup` on an iPhone or iPad, then
invalidates the page's queries once when the page is visible again. Elsewhere it
expands the share-sheet steps. It sends no request of its own, so it needs no
demo resolver; in demo mode it shows the demo toast.

When the parsed spreadsheet has rows with a placeholder category, `UploadReview`
renders `UploadCategorySuggestions`. It reads `GET /api/category-suggestions/status`
for the 30-row gate and the placeholder labels, then posts those rows to
`POST /api/category-suggestions` (transfers excluded, at most 2,000 rows, notes
cut at 500 characters). Rows that got a suggestion are listed most confident
first, five at a time, with `CategorySuggestionChips`. The section is read-only,
never edits the rows the upload sends, and hides itself when the status request
fails. Demo mode answers the status GET from the demo ledger
(`lib/demo/demoCategorySuggestions.ts`); spreadsheet upload is blocked there.

### Settings

**Route:** `/settings`

**Source:** `frontend/src/pages/settings/SettingsPage.tsx`

Thirteen sections:

1. Financial Settings
2. Income and Salary Structure (each grant also holds the per-vest Tax value per vest (INR) panel: `GET`, `PUT` and `DELETE /api/rsu-tax/vest-fx`, applied immediately, outside Save)
3. Account Classifications
4. Expense Categories
5. Income Classification (reads `/api/calculations/income-facets` to audit the four `*_income_categories` lists against the ledger: unclassified buckets with their amount, plus saved keys matching no transactions)
6. Categorization Rules
7. Investment Mappings
8. Display Preferences
9. Notifications (alerts for budgets, anomalies and upcoming bills, with an Alerts on this device panel for phone and browser push)
10. Dashboard Widgets
11. AI Assistant
12. Anomalies and Accounts
13. Access Tokens (list, create and revoke the single-purpose `lsu_` tokens: Money Manager upload, Claude MCP read access and Bank alert inbox; up to five active per purpose; actions apply immediately, outside Save)

Only Financial Settings starts expanded. The other twelve sections start collapsed to keep the initial desktop and phone scan compact.

Settings are grouped under Money Setup, Categories and Classification, Profile and Display, and Advanced. Save persists staged preference changes. Reset restores default preferences but preserves account classifications.

The preferences request includes salary structure, RSU grants, and growth
assumptions alongside ordinary preferences. Classifications and categorization
rules have separate writes. Save settles all affected writes before final
preference/rule rehydration. A partial failure retains the draft and allows
retry; the overall Settings save is not a single database transaction.

Display Preferences includes a device-local Full/Reduced motion choice. It applies immediately and does not remount the active page or discard staged settings.

AI configuration endpoints are under `/api/preferences/ai-config`.

AI settings distinguish stored personal-key availability from app/personal
funding. Same-provider model/region saves omit an unchanged key and never
reveal it. A changed provider needs a new key; incomplete Bedrock BYOK is
rejected rather than charged to shared funding. A 409 conflict offers a
metadata reload without discarding the draft. Token limits show pending,
saved, and error states; zero blocks proxied calls, blank clears a cap, and
pending reservations are included. Browser-direct limits are informational.

App-funded Bedrock chat defaults to Claude Haiku 5.5 (`us.anthropic.claude-haiku-5-5`). The BYOK Bedrock model list offers Claude Haiku 5.5, which is preselected, and Claude Sonnet 5.5, with a hint that `us.` model IDs work from US regions and other regions should paste the model's `global.` ID.

Notifications adds an Alerts on this device panel below the saved toggles (`PushAlertsPanel.tsx`, `PushDeviceList.tsx`, `PushStatus.tsx`). Its actions apply at once, outside Save. It reads `GET /api/push/config` and `GET /api/push/subscriptions` plus the browser's PushManager state (`services/api/pushDevice.ts`), and writes with `POST /api/push/subscriptions`, `DELETE /api/push/subscriptions/{id}` and `POST /api/push/test`; sign-out calls `POST /api/push/subscriptions/unsubscribe` first. The panel names the missing server variables when push is off, shows a support hint for the device (Add to Home Screen on an iPhone or iPad outside the Home Screen app, iOS 16.4 or later, an unsupported browser, blocked notifications, or no service worker in local development), then the tap-gated Turn on alerts on this device button, Send a test, and a Devices with alerts on list (N of 10: label, This device, Added, Last alert, Remove). `public/push-sw.js` is loaded into the generated Workbox worker for the `push` and `notificationclick` handlers. Demo mode shows a read-only note and answers the two GETs from `lib/demo/demoPush.ts`.

Access Tokens (`UploadTokensSection`) shows a purpose picker (radio cards, stacked until `lg` and three columns from there, each with its "N of 5 active" count), a usage note per purpose (the upload POST URL, the MCP URL with its data and OAuth notes, or the alert inbox header), the token name field, and the active token list with a purpose badge per row. The revoke confirmation and the one-time reveal dialog are worded per purpose; a Claude MCP read token also gets the copy-ready `claude mcp add` command. It reads `GET /api/upload-tokens` (disabled in demo mode, where the create controls are off) and writes with `POST` and `DELETE /api/upload-tokens`.

## Owner

### Admin

**Route:** `/admin`

**Source:** `frontend/src/pages/admin/AdminPage.tsx`

App-wide totals for the server owner, from `GET /api/admin/stats` (`hooks/api/useAdminStats.ts`). Only an account the server marks `is_admin` (its email is in `LEDGER_SYNC_ADMIN_EMAILS`) sees the Owner entry in the desktop navigation and the Admin tile at the end of Data on More (`adminOnly` nav items), and only then does the page ask for data; a 403 is final, not retried. Anyone else, and demo mode, gets an explanation instead of the data.

Sections, top to bottom (`components/`):

- **Cards** (`AdminMetricGrid.tsx`), two across on a phone and four from `lg`: Accounts (with how many were active within 30 days), Signed in in 7 days, New in 30 days, Transactions (live rows across every account), Imports in 30 days (with rows processed), AI calls today (with tokens, UTC day), AI calls in 30 days (with tokens), and AI spend in 30 days (estimated at list prices).
- **Sign-ups per month** for 12 months as a bar chart (`AdminCountChart.tsx`, whole-number ticks), beside **Sign-in providers** (Google, GitHub, and Other or legacy for accounts created before the provider was recorded; `AdminBreakdown.tsx`).
- **Accounts** (`AdminUsersTable.tsx`): up to 200 accounts, most recently active first, with the active counts for 7 and 30 days above. Columns: masked email (`abc***@domain`) with its provider, last active, joined, transactions, imports and AI calls in 30 days. The table is sortable with a sticky header and stacks into cards on phones. Active means a sign-in, an import or an AI call.
- **AI calls per day** for 30 UTC days (`AdminAiChart.tsx`), beside the 30-day calls and spend per funding source: the shared app Bedrock key, personal keys, and calls logged before funding was recorded (`FundingBreakdown.tsx`).
- **AI by model, 30 days** (`AdminModelsTable.tsx`): calls, tokens and estimated spend per model.
- **Imports per day** for 30 UTC days, beside **Transactions by type** (Income, Expense and Transfer counts).
- **Server, Feature adoption and Table rows** (`AdminAppInfo.tsx`): backend version, database and applied migration; how many accounts use mutual funds from a CAS, phone alerts, active access tokens, the bank-alert inbox, saved views and AI on a personal key (a feature whose table does not exist yet reads "not migrated"); and row counts for ten main tables.

Spend stays in US dollars, as the provider bills it. The header has Refresh, the footer the as-of time, loading shows card and chart skeletons, and any other failure shows `PageErrorState` with retry. The page never shows an account's transactions, amounts, names or full emails.

## Mobile

### More

**Route:** `/more`

**Source:** `frontend/src/pages/MorePage.tsx`

Phone navigation mirror grouped as:

- Analytics
- Wealth
- Commitments
- Planning
- Tax
- Data (ending with Admin for an `is_admin` account)

The page includes sign-out (Exit demo in the demo) and exposes every route that is not a dedicated bottom-tab destination.

## Cross-Page Mechanics

### Responsive tables

`DataTable.mobileCards` switches below the `sm` breakpoint, 640px. A card table with a `maxHeightClass` shows its first 10 rows on phones, then a Show all button. Tables with genuinely different shapes use responsive column visibility or a purpose-built mobile layout.

### Themes

`themeStore` persists Light or Dark mode. A user with no stored choice gets the operating system `prefers-color-scheme` value, resolved once before first paint.

`motionStore` persists Full or Reduced motion. The preference is resolved before first paint and shared with Motion so page state remains mounted when it changes.

### Demo mode

Demo Entry seeds deterministic sample transactions and query data. Real API
mutations are blocked and explain that sign-in is required. Goals and Review
Queue decisions have a page-local path that resets on remount. OAuth initiation still reaches
the authentication service. Leaving demo cancels outstanding work and clears
the seeded query cache and user stores.

### Session boundaries and prefetch

`lib/session.ts` aborts prior-session requests, cancels queries, clears caches,
and resets user-scoped stores on session termination or identity change.
`AuthenticatedLayout` remounts local page state for a different identity.
Theme and motion remain device preferences. Responses and refresh results
must still belong to the initiating session before they can update state.

Signed-in startup prefetch loads preferences, active recurring commitments,
and Data Health. Internal link hover, focus, or touch can load the matching
lazy page module. Runtime startup does not eagerly import every page or fetch
the full ledger. Workbox independently precaches production static chunks for
offline use, including for anonymous sessions.

### AI assistant

The assistant has these 19 tools:

1. `list_accounts`
2. `search_transactions`
3. `get_monthly_summary`
4. `list_categories`
5. `get_category_spending`
6. `get_net_worth`
7. `list_recurring`
8. `list_goals`
9. `list_recent_months`
10. `get_fy_summary`
11. `list_budgets`
12. `get_cash_flow`
13. `get_tax_summary`
14. `get_preferences_summary`
15. `list_anomalies`
16. `aggregate_transactions` (any breakdown or history: sums or counts by month, quarter, fiscal year or year, optionally split into series, or a ranking by category, subcategory, account or type)
17. `list_tax_years` (every fiscal year's income, deductions by section, saved deductions and tax paid, newest first)
18. `get_net_worth_history` (stored net-worth snapshots plus a month-by-month book balance from the ledger)
19. `list_investment_holdings` (CAS mutual funds at their statement NAV, investment accounts with their book balances, and manual holdings)

Tools execute through the authenticated backend and are scoped to the current user.

Each answer's tool calls and results stay in the conversation `useChat` sends next, marked `internal` and hidden from the transcript, so a follow-up builds on the look-ups behind earlier answers instead of treating their figures as unsupported. The prompts (`lib/chatContext.ts`, and `pages/ai-canvas/canvasPrompt.ts` on the canvas) tell the model to call tools in the same turn rather than announce them, to chart or answer from the closest stored data rather than refuse, and never to retract an earlier answer unless a new tool result contradicts it.

The registry's typed argument models define both advertised schemas and runtime
validation. Results are read-only, bounded, and may be sent to the selected
model provider. OpenAI and Anthropic use browser-direct BYOK calls; Bedrock uses
the backend with app or personal funding. See
[AI Architecture](architecture.md#ai-architecture) for usage reservations,
explicit funding selection, and tool-data boundaries.

The same registry is served as read-only MCP tools at `POST /mcp`, plus an MCP-only `get_today` helper, to a client holding a Claude MCP read access token (Settings > Advanced > Access Tokens). `POST /mcp` sits outside `/api`; claude.ai web connectors are not supported because they need an OAuth sign-in.

### Currency

Display conversion uses the selected currency and cached exchange rates.
New imports accept INR source amounts only. Changing display currency does not
rewrite ledger rows or convert a foreign-currency source file into a supported
snapshot.

## Known Boundaries

- No direct bank account synchronization.
- No PDF bank statement parser. A mutual fund CAS PDF is parsed on the server for the Investment Analytics import.
- No persisted transaction edit, split, or delete UI beyond Review Queue category fixes.
- No invoice-level GST extraction.
- No continuous mutual-fund NAV feed. CAS holdings fetch AMFI's NAV on demand, at most once a day.
- Cost-basis statements do not establish live portfolio values or actual returns; only CAS holdings carry market value.

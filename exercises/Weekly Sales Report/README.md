# Weekly Sales Report (n8n + Postgres + Discord)

Every Monday at 9 AM (Toronto time), an n8n workflow pulls sales orders from an API twice: the last 7 days for the weekly totals and the review list, and every order since the quarter began for the quarter check. It saves orders still in processing to Postgres for the sales managers, adds open deals from a CRM API, and posts a report to Discord. The report opens with a short verdict written by Claude, then shows the quarter against its target, a forecast from open CRM deals, and the week's totals. If any run fails, a separate workflow posts an alert.

> **Hiring manager or recruiter?** Start with the [case study](https://josephfelixmv.github.io/n8n/weekly-sales-report/), or its [short summary](CASE-STUDY.md) and [PDF](case-study.pdf). This README is the technical detail.

![Demo: the workflow runs, and the finished report appears in Discord](demo.gif)

*A live run, shortened. [Watch the full 44-second version](demo.mp4), which also shows the target, orders, CRM deals and calculations. I recorded it a day after the screenshots, so some figures differ slightly: the report counts one more day of the quarter.*

## About this project

I built this as a training exercise. It follows the scenario from n8n's former Level 1 course: "Nathan", an analytics manager, needs a weekly sales report from a legacy data warehouse. n8n has since taken that course off its docs site, and its practice API no longer works.

So I rebuilt it end to end with my own pieces, all running locally in Docker:

- **My own mock "warehouse" database:** a separate `sales` database in Postgres, with sample orders, a quarterly target and CRM deals.
- **My own mock APIs:** two n8n workflows, one for orders and one for CRM deals, that only answer callers with the right API key.
- **The report workflow itself:** this calls my API the same way the original called n8n's practice API.

**There's no live version to visit.** The database, both APIs and n8n run only on my computer, so the `localhost` addresses in this project won't open for anyone else. To check the results without running anything, use the [screenshots](DEMO.md) and the [data files](data/README.md) behind them: CSV exports of the sample tables, taken from the database when the reports ran. To see it working, [run it yourself](#run-it-yourself).

## The problem and the value

| | Before | After |
| --- | --- | --- |
| **Weekly numbers** | Someone pulls orders from the warehouse by hand every Monday and adds them up | The report arrives in Discord at 9 AM with booked, processing and top-seller figures, with no manual work |
| **Orders to review** | Managers have no single list of orders still in processing | Processing orders are saved to a review table, with no duplicates however often it runs |
| **Trust in the list** | Finished orders stay on the review list, so managers chase orders that are already on the books | Booked orders drop off the list on every run (level-up 5) |
| **Failures** | A broken Monday run fails silently, and nobody notices until someone asks for the numbers | Any failed run posts an alert with a link to the failed execution |
| **Quiet weeks** | A week with no booked orders sends nothing, which looks like a failure | Every week gets a report, even an empty one |
| **Hitting the quarter** | Nobody knows if the team is on pace until the quarter is nearly over | A weekly pulse check shows sales against target, the projected finish, what is sold but not yet on the books, stalled orders and one recommended action (level-up 6) |
| **What's still to come** | The pace forecast says where the quarter could end, but not whether real deals back it up | Open CRM deals are weighted by their chance of closing and shown beside the pace forecast, with deals that need a follow-up (level-up 7) |

**Who it's for:** sales managers, who need a quick Monday read on the week and the quarter, and a short list of what to chase.

**Product decisions I made:**

- **A report that never goes quiet.** People stop trusting a silent report. An empty week still posts, and a broken run raises an alert, so silence never means "unknown".
- **Idempotent writes.** Re-running the workflow, by hand or after a failure, must never create duplicate review rows.
- **Numbers in code, judgment from AI.** Claude never calculates anything. Code works out every figure and the on-track status, and Claude only turns them into a verdict and an action. If Claude is unavailable, the report still goes out with a plain verdict.
- **Sold and possible sales stay apart.** CRM deals are never added to the pace forecast, because the pace already assumes future sales and they'd be counted twice.
- **Essential and optional sources fail differently.** If the orders API is down, the run stops and raises an alert. If only the CRM is down, the report goes out without that section.
- **Leaving out what doesn't earn its place.** I skipped the order simulator (level-up 4). It only generates fake activity, and fixed sample data gives a repeatable demo.

**Scope and definitions:**

- **Booked:** sold, processed and on the books.
- **Processing:** sold, but not on the books yet. Expected to be booked before the quarter ends.
- **Sold:** booked and processing together. The quarter's status is measured on this, with the amount still processing shown as its own risk.
- **Weighted deals:** open CRM deals due this quarter, each multiplied by its chance of closing. These are possible sales and don't affect the quarter's status.
- **Not included:** early leads with no deal value, and targets by team or region.

Every quarter and forecast figure, with its formula, is in [CALCULATIONS.md](CALCULATIONS.md).

**Known limitations:**

- The projection assumes sales continue at the current pace and every processing order is completed. Cancellations and refunds aren't tracked.
- The data has an order date but no booked date. An order booked more than 7 days after it was sold never appears in a weekly booked total, though the quarter view does count it.
- The chance of closing for each deal is an assumption until it's compared with how many deals really close. With only a few deals, one win or loss moves the forecast a lot.
- Won deals and orders have no shared ID, so the report assumes every won deal is already in the orders data.

**What I'd explore next:** a booked date, to measure processing time; cancellation rates; and comparing past deal probabilities with real results.

The [case study page](https://josephfelixmv.github.io/n8n/weekly-sales-report/) adds ideas beyond this prototype: the report as a chart or slide deck, breakdowns by region or team, and AI uses that draw on sales history, such as flagging customers who usually close late.

## Level-ups

I went past the original course with a set of level-ups:

| Level-up | What changed | Status |
| --- | --- | --- |
| Postgres instead of Airtable | Processing orders are upserted on `order_id`, so re-runs never create duplicates | Done |
| 1. Error alerts | A `Sales Error Alert` workflow posts any failed run to Discord with a link to it | Done |
| 2. Report every week | The summary is fed straight from the API call, so a week with no booked orders, or no orders at all, still gets a report | Done |
| 3. A real report | Money formatted as CAD, processing totals and the top seller by booked value | Done |
| 4. Order simulator | A daily workflow that generates fake orders | Skipped: it only fakes activity, and fixed data gives a repeatable demo |
| 5. Clean up stale rows | Remove processing rows once their order is booked, so the review list stays accurate | Done |
| 6. Quarter pulse check | Pace against the quarterly target, projected finish, momentum, stalled orders by rep, and a short verdict from Claude with a fallback | Done |
| 7. CRM forecast | Open deals from a mock CRM, weighted by their chance of closing and kept separate from sold orders | Done |

## How it works

![Sales Weekly Report workflow in n8n](screenshots/canvas-level-7.png)

```mermaid
flowchart LR
    T[Schedule: Mon 9 AM<br/>or manual run] --> F[Fetch Orders<br/>GET /webhook/sales-orders?days=7]
    F -- "X-API-Key header" --> API
    subgraph API [Sales Warehouse API mock]
        W[Webhook<br/>header auth] --> Q[Postgres: SQL query] --> R[Respond to Webhook<br/>JSON array]
    end
    F --> I{Processing?}
    I -- yes --> P[Pick Fields] --> U[(Postgres<br/>processing_orders<br/>upsert)]
    F --> S[Weekly Summary<br/>Code node] --> G[(Get target<br/>sales_targets)] --> FQ[Fetch quarter orders<br/>GET ...?days=days_in] --> PC[Pulse check<br/>Code node] --> FO[Fetch opportunities<br/>GET /webhook/crm-opportunities] --> SF[Sales forecast<br/>Code node] --> CL[Claude writes verdict] --> B[Build Message] --> D[Discord message]
    FQ --> API
    FO --> CRM[CRM API mock<br/>Postgres: opportunities]
    F --> C[Remove booked rows<br/>Postgres delete] -. clears booked orders .-> U
    X[Any failed run] -.-> E[Sales Error Alert<br/>Error Trigger] -.-> D2[Discord alert]
```

| Workflow | File | What it does |
| --- | --- | --- |
| Sales Warehouse API (mock) | [`Sales Warehouse API (mock).json`](<workflows/Sales Warehouse API (mock).json>) | Webhook at `GET /webhook/sales-orders`, protected by an `X-API-Key` header. Runs a parameterised SQL query for the last `days` days (default 7, max 90) and returns the orders as a JSON array. |
| Sales Weekly Report | [`Sales Weekly Report.json`](<workflows/Sales Weekly Report.json>) | Calls both APIs. One branch upserts processing orders into Postgres, one builds the weekly summary, checks the quarter against its target, adds a forecast from open CRM deals, has Claude write a short verdict and posts it all to Discord, and one removes orders from the review table once they're booked. Runs on a schedule and can also be started by hand. Earlier versions are in [iterations](iterations/README.md). |
| CRM API (mock) | [`CRM API (mock).json`](<workflows/CRM API (mock).json>) | Webhook at `GET /webhook/crm-opportunities`, protected by the same key. Returns the sample CRM deals as a JSON array. |
| Sales Error Alert | [`Sales Error Alert.json`](<workflows/Sales Error Alert.json>) | Starts from an Error Trigger. The other workflows name it as their error workflow, so any failed automatic run posts the workflow name, the error and a link to the run. |

The Discord report looks like this:

```
Status: At risk. Sales are $56,775 so far, 57% of the $100,000 target, with the projected finish
at $92,260 (92%) in week 8 of 13. The biggest risk is 17 stuck orders worth $7,462, 9 of which
belong to Priya Shah and total $3,478. This week, ask Priya Shah to clear her stuck orders, and
check Riverside Vets, which is 6 days past its close date, and Lakeside Gyms, which has had no
activity for 21 days.

Quarter pulse: Fiscal Q (demo), week 8 of 13. At risk
Sold $56,775 of $100,000 (57%), with 62% of the quarter gone
On the books: $47,079. Still processing: $9,697 (24 orders)
At this pace: $92,260 (92% of target), if every order finishes processing
Needed: $8,645 a week for 5 weeks, vs $7,097 so far
Sold this week vs 4-week average: +6%
Stuck in processing over 7 days: 17 orders, $7,462, most with Priya Shah ($3,478)

CRM forecast (possible sales, not sold yet)
Open deals closing this quarter: 4, worth $35,000 ($19,300 weighted by chance of closing)
Sold + weighted deals: $76,075 (76% of target)
Current pace assumes $16,184 more, with no CRM deal behind it yet
Biggest: Maple Clinics, $12,000 at 75%, owned by Tom Okafor
Check: Riverside Vets is 6 days past its close date (Priya Shah); Lakeside Gyms has had no
activity for 21 days (Priya Shah)

Weekly sales report (last 7 days)
Booked: 8 orders, $4,971.50
Processing: 7 orders, $2,234.49
Top seller: Tom Okafor ($2,555.40)
```

And a failure alert, from a test where I unpublished the orders API:

```
Workflow Sales Weekly Report failed: The resource you are requesting could not be found
http://localhost:5678/workflow/.../executions/73
```

## How I'd build this in production

Parts of this workflow exist because it's a training project with a mock database. In a real company, a CRM or sales platform would probably already do them, so I'd check that before building anything.

| Part of this project | Why it's here | In production |
| --- | --- | --- |
| `Processing?`, `Pick Fields` and `Save processing orders` | Give managers a list of processing orders, because the mock database has no screen of its own | Probably not needed. Use a saved view or report in the sales platform |
| `Remove booked rows` | The review list is a copy, and a copy goes out of date when the source changes | Not needed without the copy, because a live view updates itself |
| Weekly totals and top seller | Practise fetching and calculating | Often a standard dashboard. Worth building only if managers want it sent to them |
| Quarter check with a written verdict | Combine sales, targets and deals into one answer | The part most worth building, if no single system holds all three |

What's left is a much simpler flow:

```mermaid
flowchart LR
    O[Orders<br/>ERP or billing API] --> C[Calculate in code]
    R[Opportunities<br/>CRM API] --> C
    T[Targets<br/>finance or planning tool] --> C
    C --> V[Claude writes the verdict] --> M[Slack, Discord or email]
```

**When I'd still keep a separate list:** managers need to add notes or follow-up dates the source can't hold, the source is slow or closed to them, or they want a weekly history of stuck orders. For history, I'd save a snapshot each week instead of deleting rows.

**What I'd settle first:** what each system means by "booked", and a shared ID between won deals and orders so nothing is counted twice.

I kept the review list and its cleanup here because keeping a copy in sync is a common integration problem, and worth practising.

## Result

**[See the demo in screenshots](DEMO.md)**: how the report grew from one line to a full quarter check, and how it copes when something fails.

For comparison, this is all the first version posted:

![Discord message from the first version of the workflow](<screenshots/discord message.png>)

## What I practised

- Building **and** consuming an authenticated API in n8n (Webhook + Header Auth on one side, HTTP Request on the other)
- Parameterised SQL queries (the `days` value is never pasted into the SQL), and `json_agg` to return a clean JSON array
- Branching with the If node, reshaping data with Edit Fields, and n8n's item model in the Code node
- Idempotent writes with a Postgres upsert (insert or update on `order_id`)
- Fan-out: feeding one node's output to several branches, so the report doesn't depend on the If node's branches
- Handling empty data on purpose: **Always Output Data** keeps the flow going when the API returns `[]`, while a real error still stops the run and raises an alert
- Error workflows: an Error Trigger only fires for automatic runs, and only if the error workflow itself is published
- Prompting Claude with finished figures only, then checking its wording as well as its numbers
- Weighted sales forecasting, and combining orders, targets and CRM deals without counting anything twice
- Choosing what happens on failure: retry, continue without a source, or stop and alert
- Formatting money with `Intl.NumberFormat`, and aggregating with `filter` and `reduce`
- Scheduling with timezones, publishing workflows, and debugging in the Executions list
- Keeping secrets in n8n credentials, so the exported workflow JSON contains none

### Things that tripped me up

- **Claude got a sentence wrong with the right numbers.** It credited one seller with every stuck order, because I'd passed her name and the amount as separate facts. Passing one complete fact fixed it ([see the before and after](DEMO.md)).
- **An expression in the wrong field** meant the quarter request only fetched 7 days, so the report said Behind instead of At risk. The clue was that sales to date equalled this week's sales.
- **The Header Auth credential's Name field** is the header's name (`X-API-Key`), not the credential's label. Putting the label there gave a 403.
- **Edit Fields keeps dragged-in field names.** The upsert failed until I renamed `orderID` to `order_id` to match the table's columns.
- **A leftover connection** from the If node's false branch to Discord sent an empty message, which Discord rejected, and that stopped the whole run.
- **Renaming the project folder broke Docker Compose**, which names a project after its folder. Adding `name: n8n-training` to `docker-compose.yml` reconnected it to the existing containers and data.
- **PowerShell** has no `<` redirect (use `Get-Content ... | docker compose exec -T ...`), and plain `curl` there is a different command (use `curl.exe`).

## Run it yourself

You need Docker Desktop and an n8n + Postgres stack running with Docker Compose (n8n and a `postgres` service on the same Compose network). The commands below are for PowerShell, run from the root of this repo, which holds `docker-compose.yml`.

### 1. Create the database

The sample data lives in its own `sales` database, kept apart from n8n's own database.

```powershell
docker compose up -d
docker compose exec postgres psql -U n8n -d n8n -c "CREATE DATABASE sales;"
```

### 2. Load the sample orders

[`sql/setup.sql`](sql/setup.sql) (in this folder) creates two tables and loads 30 orders dated across the last 14 days:

- `orders` is the "warehouse": order ID, customer ID, employee, price, status (`booked` or `processing`) and order date.
- `processing_orders` is filled by the report workflow.

The script is safe to re-run. It rebuilds both tables and gives the orders fresh dates, so the 7-day report always has data.

```powershell
# PowerShell has no < redirect, so pipe the file in
Get-Content ".\exercises\Weekly Sales Report\sql\setup.sql" -Raw | docker compose exec -T postgres psql -U n8n -d sales -v ON_ERROR_STOP=1
```

On macOS or Linux: `docker compose exec -T postgres psql -U n8n -d sales < "exercises/Weekly Sales Report/sql/setup.sql"`

Check that it loaded:

```powershell
docker compose exec postgres psql -U n8n -d sales -c "SELECT order_status, count(*), sum(order_price) FROM orders WHERE order_date >= now() - interval '7 days' GROUP BY 1;"
```

You should see about 7 processing and 8 booked orders.

Then add a quarter of older orders with a sales target, and the sample CRM deals. Load them in this order:

```powershell
Get-Content ".\exercises\Weekly Sales Report\sql\quarter-history.sql" -Raw | docker compose exec -T postgres psql -U n8n -d sales -v ON_ERROR_STOP=1
Get-Content ".\exercises\Weekly Sales Report\sql\crm-opportunities.sql" -Raw | docker compose exec -T postgres psql -U n8n -d sales -v ON_ERROR_STOP=1
```

The sample figures match on the day you load the data. On later days they shift, so reload all three files, in order, to get them back.

### 3. Create the n8n credentials

| Credential | Type | Settings |
| --- | --- | --- |
| Sales DB | Postgres | Host `postgres`, Database `sales`, User and Password from your `.env`, Port `5432`, SSL off |
| Sales API key | Header Auth | Name `X-API-Key`, Value: any long random string |
| Discord | Discord Webhook | Your channel's webhook URL |
| Anthropic | Anthropic | Your API key. Without it, the report still goes out with a plain verdict |

The host is `postgres` (the Compose service name), not `localhost`, because n8n reaches the database over the Docker network.

### 4. Import and publish the workflows

1. In n8n, import the JSON files in [workflows](workflows) (**Create workflow > Import from file**).
2. Open each node that uses a credential and select yours.
3. Publish **Sales Error Alert**, then both mock APIs, then **Sales Weekly Report**.
4. In both APIs and the report, open **Settings > Error Workflow**, choose **Sales Error Alert**, and publish again. Imported workflows point at my n8n's workflow ID, so this has to be set again.

Test the API from PowerShell (use `curl.exe`, because plain `curl` is a different PowerShell command):

```powershell
curl.exe -H "X-API-Key: YOUR-KEY" "http://localhost:5678/webhook/sales-orders?days=7"
```

Without the header, the API answers `403 Authorization data is wrong!`.

## Credit

Based on the "Nathan's weekly sales report" scenario from n8n's former Level 1 course. The original text is kept in the [n8n-docs repository history](https://github.com/n8n-io/n8n-docs/tree/3ca8c4043091a87c4d45982baa2067e9fca58862/docs/courses/level-one). The mock database, API and Docker setup are my own rebuild.

Built and tested on n8n 2.50.15 with Postgres 16, December 2026.

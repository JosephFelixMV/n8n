# Weekly Sales Report (n8n + Postgres + Discord)

Every Monday at 9 AM (Toronto time), an n8n workflow pulls the last 7 days of sales orders from an API, saves orders still in processing to Postgres for the sales managers, and posts a weekly summary to Discord: booked and processing totals, and the top seller. If any run fails, a separate workflow posts an alert.

![Sales Weekly Report workflow in n8n](report-canvas.png)

## About this project

I built this as a training exercise. It follows the scenario from n8n's former Level 1 course: "Nathan", an analytics manager, needs a weekly sales report from a legacy data warehouse. n8n has since taken that course off its docs site, and its practice API no longer works.

So I rebuilt it end to end with my own pieces, all running locally in Docker:

- **My own mock "warehouse" database:** a separate `sales` database in Postgres, seeded with 30 sample orders.
- **My own mock API:** an n8n workflow that serves those orders over HTTP and only answers callers with the right API key.
- **The report workflow itself:** this calls my API the same way the original called n8n's practice API.

## The problem and the value

| | Before | After |
| --- | --- | --- |
| **Weekly numbers** | Someone pulls orders from the warehouse by hand every Monday and adds them up | The report arrives in Discord at 9 AM with booked, processing and top-seller figures, with no manual work |
| **Orders to review** | Managers have no single list of orders still in processing | Processing orders are saved to a review table, with no duplicates however often it runs |
| **Trust in the list** | Closed orders stay on the review list, so managers chase deals already won | Booked orders drop off the list on every run (level-up 5) |
| **Failures** | A broken Monday run fails silently, and nobody notices until someone asks for the numbers | Any failed run posts an alert with a link to the failed execution |
| **Quiet weeks** | A week with no booked orders sends nothing, which looks like a failure | Every week gets a report, even an empty one |
| **Hitting the quarter** | Nobody knows if the team is on pace until the quarter is nearly over | A weekly pulse check shows pace against target, the projected finish, stalled orders and one recommended action (level-up 6) |

**Who it's for:** sales managers, who need a quick Monday read on the week and the quarter, and a short list of what to chase.

**Product decisions I made:**

- **A report that never goes quiet.** People stop trusting a silent report. An empty week still posts, and a broken run raises an alert, so silence never means "unknown".
- **Idempotent writes.** Re-running the workflow, by hand or after a failure, must never create duplicate review rows.
- **Numbers in code, judgment from AI.** Claude never calculates anything. Code works out every figure and the on-track status, and Claude only turns them into a verdict and an action. If Claude is unavailable, the report still goes out with a plain verdict.
- **Leaving out what doesn't earn its place.** I skipped the order simulator (level-up 4). It only generates fake activity, and fixed sample data gives a repeatable demo.

## Level-ups

I went past the original course with a set of level-ups:

| Level-up | What changed | Status |
| --- | --- | --- |
| Postgres instead of Airtable | Processing orders are upserted on `order_id`, so re-runs never create duplicates | Done |
| 1. Error alerts | A `Sales Error Alert` workflow posts any failed run to Discord with a link to it | Done |
| 2. Report every week | The summary is fed straight from the API call, so a week with no booked orders, or no orders at all, still gets a report | Done |
| 3. A real report | Money formatted as CAD, processing totals and the top seller by booked value | Done |
| 4. Order simulator | A daily workflow that generates fake orders | Skipped: it only fakes activity, and fixed data gives a repeatable demo |
| 5. Clean up stale rows | Remove processing rows once their order is booked, so the review list stays accurate | Next |
| 6. Quarter pulse check | Pace against the quarterly target, projected finish, momentum, stalled orders by rep, and a short verdict from Claude with a fallback | Planned |

## How it works

```mermaid
flowchart LR
    T[Schedule: Mon 9 AM<br/>or manual run] --> F[Fetch Orders<br/>GET /webhook/sales-orders?days=7]
    F -- "X-API-Key header" --> API
    subgraph API [Sales Warehouse API mock]
        W[Webhook<br/>header auth] --> Q[Postgres: SQL query] --> R[Respond to Webhook<br/>JSON array]
    end
    F --> I{Processing?}
    I -- yes --> P[Pick Fields] --> U[(Postgres<br/>processing_orders<br/>upsert)]
    F --> S[Weekly Summary<br/>Code node] --> D[Discord message]
    X[Any failed run] -.-> E[Sales Error Alert<br/>Error Trigger] -.-> D2[Discord alert]
```

| Workflow | File | What it does |
| --- | --- | --- |
| Sales Warehouse API (mock) | [`Sales Warehouse API (mock).json`](<../Sales Warehouse API (mock)/Sales Warehouse API (mock).json>) | Webhook at `GET /webhook/sales-orders`, protected by an `X-API-Key` header. Runs a parameterised SQL query for the last `days` days (default 7, max 90) and returns the orders as a JSON array. |
| Sales Weekly Report | [`Sales Weekly Report.json`](<Sales Weekly Report.json>) | Calls the API. One branch upserts processing orders into Postgres. The other builds the weekly summary in a Code node and posts it to Discord. Runs on a schedule and can also be started by hand. |
| Sales Error Alert | [`Sales Error Alert.json`](<../Sales Error Alert/Sales Error Alert.json>) | Starts from an Error Trigger. Both workflows above name it as their error workflow, so any failed automatic run posts the workflow name, the error and a link to the run. |

The Discord report looks like this:

```
Weekly sales report (last 7 days)
Booked: 8 orders, $4,971.50
Processing: 7 orders, $2,234.49
Top seller: Tom Okafor ($2,555.40)
```

And a failure alert, from a test where I unpublished the API:

```
Workflow Sales Weekly Report failed: The resource you are requesting could not be found
http://localhost:5678/workflow/.../executions/73
```

## Result

![Discord message from the first version of the workflow](<discord message.png>)

*The first version's message. The current one is shown in text above.* A demo recording of the first version is in [demo.mp4](demo.mp4).

## What I practised

- Building **and** consuming an authenticated API in n8n (Webhook + Header Auth on one side, HTTP Request on the other)
- Parameterised SQL queries (the `days` value is never pasted into the SQL), and `json_agg` to return a clean JSON array
- Branching with the If node, reshaping data with Edit Fields, and n8n's item model in the Code node
- Idempotent writes with a Postgres upsert (insert or update on `order_id`)
- Fan-out: feeding one node's output to two branches, so the report doesn't depend on the If node's branches
- Handling empty data on purpose: **Always Output Data** keeps the flow going when the API returns `[]`, while a real error still stops the run and raises an alert
- Error workflows: an Error Trigger only fires for automatic runs, and only if the error workflow itself is published
- Formatting money with `Intl.NumberFormat`, and aggregating with `filter` and `reduce`
- Scheduling with timezones, publishing workflows, and debugging in the Executions list
- Keeping secrets in n8n credentials, so the exported workflow JSON contains none

### Things that tripped me up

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

### 3. Create the n8n credentials

| Credential | Type | Settings |
| --- | --- | --- |
| Sales DB | Postgres | Host `postgres`, Database `sales`, User and Password from your `.env`, Port `5432`, SSL off |
| Sales API key | Header Auth | Name `X-API-Key`, Value: any long random string |
| Discord | Discord Webhook | Your channel's webhook URL |

The host is `postgres` (the Compose service name), not `localhost`, because n8n reaches the database over the Docker network.

### 4. Import and publish the workflows

1. In n8n, import the three JSON files (**Create workflow > Import from file**).
2. Open each node that uses a credential and select yours.
3. Publish **Sales Error Alert**, then **Sales Warehouse API (mock)**, then **Sales Weekly Report**.
4. In the API and the report, open **Settings > Error Workflow**, choose **Sales Error Alert**, and publish again. Imported workflows point at my n8n's workflow ID, so this has to be set again.

Test the API from PowerShell (use `curl.exe`, because plain `curl` is a different PowerShell command):

```powershell
curl.exe -H "X-API-Key: YOUR-KEY" "http://localhost:5678/webhook/sales-orders?days=7"
```

Without the header, the API answers `403 Authorization data is wrong!`.

## Credit

Based on the "Nathan's weekly sales report" scenario from n8n's former Level 1 course. The original text is kept in the [n8n-docs repository history](https://github.com/n8n-io/n8n-docs/tree/3ca8c4043091a87c4d45982baa2067e9fca58862/docs/courses/level-one). The mock database, API and Docker setup are my own rebuild.

Built and tested on n8n 2.50.15 with Postgres 16, December 2026.

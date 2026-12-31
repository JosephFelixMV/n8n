# Data reference

The data behind the report's figures and screenshots. All of it is made-up sample data. The database runs only on my computer and has no public access, so these files are the way to check the results.

| File | What it holds | Where it came from |
| --- | --- | --- |
| [orders-live-export.csv](orders-live-export.csv) | 30 orders after the level-up 5 test | Exported from the database |
| [orders-snapshot.csv](orders-snapshot.csv) | The same 30 orders, status before and after the test | Rebuilt from `setup.sql` |
| [quarter-history-snapshot.csv](quarter-history-snapshot.csv) | 116 orders: the 30 samples, reset, plus 86 older ones for level-up 6 | Rebuilt from `setup.sql` and `quarter-history.sql` |
| [sales-targets-snapshot.csv](sales-targets-snapshot.csv) | The quarter's start date, end date and target | Rebuilt from `quarter-history.sql`, as loaded on December 30, 2026 |
| [crm-opportunities-snapshot.csv](crm-opportunities-snapshot.csv) | 8 sample CRM deals for level-up 7. The last three columns show which ones count towards the forecast, their weighted value and why | Rebuilt from `crm-opportunities.sql`, as loaded on December 30, 2026 |

The level-up 6 and 7 screenshots are backed by three exports taken from the database on December 30, 2026:

| File | What it holds |
| --- | --- |
| [level-6-orders.csv](level-6-orders.csv) | All 116 orders |
| [level-6-target.csv](level-6-target.csv) | The quarter's dates and target |
| [level-7-opportunities.csv](level-7-opportunities.csv) | All 8 CRM deals. Level-up 7 used the same orders and target as level-up 6 |

Running the `Pulse check` code on the first two files gives every quarter figure in `discord-level-6.png` and `discord-level-7.png`. The third file gives the CRM forecast figures.

## The quarter: `sales_targets`

One row in the Postgres `sales` database. The dates are relative to the day the SQL is loaded; these are for December 30, 2026.

| period_name | period_start | period_end | target |
| --- | --- | --- | --- |
| Fiscal Q (demo) | 2026-11-05 | 2027-02-03 | $100,000.00 |

December 30 is day 56 of 91, or the end of week 8 of 13.

## Sales by week

Week 1 is the last 7 days. Sold is booked plus processing. The booked columns match the check table that `quarter-history.sql` printed when I loaded it.

| Weeks ago | Booked orders | Booked | Processing orders | Processing | Sold |
| --- | --- | --- | --- | --- | --- |
| 1 | 8 | $4,971.50 | 7 | $2,234.49 | $7,205.99 |
| 2 | 8 | $3,704.00 | 7 | $3,047.15 | $6,751.15 |
| 3 | 12 | $4,990.57 | 2 | $626.96 | $5,617.53 |
| 4 | 12 | $7,737.51 | 2 | $1,474.68 | $9,212.19 |
| 5 | 13 | $5,390.41 | 1 | $216.44 | $5,606.85 |
| 6 | 12 | $7,253.75 | 2 | $1,147.76 | $8,401.51 |
| 7 | 12 | $5,998.69 | 2 | $394.48 | $6,393.17 |
| 8 | 13 | $7,032.15 | 1 | $554.68 | $7,586.83 |
| **Quarter to date** | **90** | **$47,078.58** | **24** | **$9,696.64** | **$56,775.22** |

## How the quarter figures are worked out

The main figures, using the totals above. Every field and formula is in [CALCULATIONS.md](../CALCULATIONS.md).

| Figure | Calculation | Result |
| --- | --- | --- |
| Share of target sold | $56,775 / $100,000 | 57% |
| Average per week | $56,775 / 8 weeks | $7,097 |
| Projected finish | $7,097 x 13 weeks | $92,260 (92% of target) |
| Needed per week | ($100,000 - $56,775) / 5 weeks | $8,645 |
| Stuck in processing over 7 days | 17 orders marked `yes` under `stuck_over_7_days` | $7,462 |
| Most stuck with one seller | Priya Shah, 9 orders | $3,478 |

Two orders in the file (3085 and 3086) are 56 days old, one day before the quarter started, so they're marked `no` under `in_quarter` and aren't counted.

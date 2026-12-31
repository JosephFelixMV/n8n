# How the figures are calculated

A reference for the `Pulse check` node (level-up 6) and the `Sales forecast` node (level-up 7). Every figure is worked out in code. Claude only sees the results and writes the verdict. Sample values use the demo data with a $100,000 target, on day 56 of a 91-day quarter. The data behind them is in [data/README.md](data/README.md).

## What goes in

| Input | From | Used for |
| --- | --- | --- |
| Quarter name, start date and target | `Get target` | What to measure against |
| `days_in` (56) and `total_days` (91) | `Get target` | How far through the quarter it is |
| Every order since the quarter started (114) | `Fetch quarter orders` | All sales figures |
| Weekly report text | `Weekly Summary` | Passed along unchanged |

**Sold** means booked plus processing. Orders dated before the quarter started are left out.

## The figures

| Field | Formula | Sample |
| --- | --- | --- |
| `quarter` | Name from `sales_targets` | Fiscal Q (demo) |
| `week` | Days in / 7, rounded up, of total days / 7 | 8 of 13 |
| `target` | From `sales_targets` | $100,000 |
| `soldToDate` | Booked + processing | $56,775 |
| `soldShareOfTarget` | Sold to date / target | 57% |
| `shareOfQuarterGone` | Days in / total days | 62% |
| `onTheBooks` | Booked orders only | $47,079 |
| `stillProcessing` | Processing orders only | $9,697 |
| `stillProcessingOrders` | Number of processing orders | 24 |
| `averagePerWeekSoFar` | Sold to date / weeks so far (56 / 7 = 8) | $7,097 |
| `projectedFinish` | Average per week x 13 weeks | $92,260 |
| `projectedShareOfTarget` | Projected finish / target | 92% |
| `weeksLeft` | (Total days - days in) / 7 | 5 |
| `neededPerWeek` | (Target - sold to date) / weeks left | $8,645 |
| `soldThisWeek` | Sold in the last 7 days | $7,206 |
| `fourWeekAverage` | Sold in the 4 weeks before that / 4 | $6,797 |
| `thisWeekVsFourWeekAverage` | (This week - 4-week average) / 4-week average | +6% |
| `stuckOrders` | Processing orders more than 7 days old | 17 |
| `stuckValue` | Total value of those orders | $7,462 |
| `stuckMostlyWith` | Seller with the highest stuck value, how many stuck orders they have and what those are worth | Priya Shah, who has 9 of the 17 stuck orders, worth $3,478 in total |

Displayed amounts are rounded to the dollar, but the calculations use cents. Adding rounded figures can be $1 out.

## How the status is decided

| Projected finish | Status |
| --- | --- |
| 100% of target or more | On track |
| 90% to under 100% | At risk |
| Under 90% | Behind |

At 92%, the sample quarter is **At risk**.

## What comes out

| Output | What it's for |
| --- | --- |
| The fields above | Each figure, formatted for reading |
| `hasTarget` | `false` if no quarter covers today, so only the weekly report is sent |
| `facts` | All the figures as one block of text, which is all Claude sees |
| `pulse` | The quarter section of the Discord post |
| `fallbackVerdict` | A plain verdict, used if Claude is unavailable |
| `numbers` | Unformatted target, sold, projection and days left, for the CRM forecast (level-up 7) |
| `weeklyReport` | The weekly text from `Weekly Summary` |

## The CRM forecast

The `Sales forecast` node adds these from the CRM deals. A deal counts if it's open and its close date is between today and the end of the quarter. The 8 sample deals, and why each one counts or doesn't, are in [data/crm-opportunities-snapshot.csv](data/crm-opportunities-snapshot.csv).

| Field | Formula | Sample |
| --- | --- | --- |
| `openDealsThisQuarter` | Number of deals that count | 4 |
| `openDealsValue` | Their total value | $35,000 |
| `weightedDealsValue` | Sum of each deal's value x its chance of closing | $19,300 |
| `soldPlusWeightedDeals` | Sold to date + weighted deals | $76,075 |
| `soldPlusWeightedDealsShareOfTarget` | That total / target | 76% |
| `paceForecastWithNoDealBehindIt` | Projected finish - (sold + weighted deals), left out if negative | $16,184 |
| `biggestDeal` | The deal with the highest weighted value | Maple Clinics, $12,000 at 75%, owned by Tom Okafor |
| `dealsToCheck` | Open deals past their close date, or due this quarter with no activity for over 14 days | Riverside Vets, Lakeside Gyms |

Weighted deals never change the status and are never added to the projected finish.

## Quick checks

- **Sold to date equals sold this week:** only 7 days of orders arrived. Check the `days` value in `Fetch quarter orders`.
- **The 4-week average is $0:** same cause, or the quarter has only just started.
- **The weekly report doesn't match the database:** n8n reused an earlier result. Run the whole workflow, not one node.

## Limits

The projection assumes sales continue at the average pace so far and every processing order is completed. It's least reliable in the first few weeks, when one large order can swing it.

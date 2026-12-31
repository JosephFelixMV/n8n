# Weekly Sales Report: demo in screenshots

A two-minute look at the report in action: how it grew from one line to a full quarter check, and what happens when orders move or something fails. All data is sample data. To see it running, [watch the 44-second demo](demo.mp4). For the full background, see the [README](README.md).

## 1. The first version

![First version of the workflow in n8n, with two branches](screenshots/report-canvas.png)

The workflow fetched 15 orders from the last 7 days and split them in two. Seven still in processing were saved to a review table, and eight booked orders were totalled and posted to Discord.

![First Discord message, one line with the booked total](<screenshots/discord message.png>)

**What to notice:** it worked, but it only answered one question: how much was booked? It said nothing about processing orders or who was selling, and a week with no bookings sent no message at all.

## 2. More than one number, and a clean review list

![Workflow after level-up 5, with three branches out of Fetch Orders](screenshots/canvas-level-5.png)

After level-ups 1 to 5, every order feeds three separate branches:

| Branch | What it does | Why it matters |
| --- | --- | --- |
| Top | Saves processing orders to the managers' review list | One list of sold orders that aren't on the books yet |
| Middle | Builds the weekly summary and posts it to Discord | Goes out every week, even when nothing was booked |
| Bottom | Removes orders from the review list once they're booked | Managers don't chase finished orders |

**What changed from the first version, and why:**

| First version | After level-up 5 | Why |
| --- | --- | --- |
| `Total Booked` added up booked orders only | `Weekly Summary` works out booked, processing and the top seller | One number didn't tell managers enough |
| The total ran off the `false` side of `Processing?` | The summary is fed straight from `Fetch Orders` | With no booked orders, the `false` side was empty and no report went out |
| `Processing?` split orders between the review list and the report | It only picks orders for the review list, so its `false` side leads nowhere | The report no longer depends on the split |
| Orders were added to the review list but never removed | `Remove booked rows` clears them once they're booked | The list filled up with finished orders |

## 3. Orders move, and the report follows

To test it, I ran the report, marked two processing orders (1002 and 1004) as booked in the database, then ran it again.

Before, 7 orders went to the review list and 8 were already booked. The cleanup step found nothing to remove, so it returned `success: true`:

![Workflow before the change, with 7 processing and 8 booked orders](screenshots/cleanup-branch-canvas.png)

After, the split is 5 and 10, as the canvas in section 2 shows, and the report follows:

![Discord report after the two orders were booked](screenshots/discord-report-after-booking.png)

| | Before (11:14 AM) | After (11:31 AM) | Change |
| --- | --- | --- | --- |
| **Booked** | 8 orders, $4,971.50 | 10 orders, $5,182.00 | +2 orders, +$210.50 |
| **Processing** | 7 orders, $2,234.49 | 5 orders, $2,023.99 | -2 orders, -$210.50 |
| **Top seller** | Tom Okafor, $2,555.40 | Tom Okafor, $2,555.40 | None |

**What to notice:** the $210.50 that left processing is exactly what arrived in booked, so nothing was lost or counted twice.

![Cleanup step output listing orders 1002 and 1004](screenshots/cleanup-removes-booked-orders.png)

This is the cleanup step, run on its own. Its output lists the two orders it took off the review list: 1002 and 1004, the same two I had just booked. The step was called `Execute a SQL query` when I took the "before" image and this one. It's now `Remove booked rows`.

## 4. The quarter check, with Claude's verdict

The report now also answers the bigger question: will the team hit its quarterly target? Code works out every figure, and Claude writes the opening verdict from them. This uses a larger sample, with a full quarter of orders.

![First Discord report with Claude's verdict above the quarter figures](screenshots/discord-level-6-first-verdict.png)

**What to notice:** the status and every number are copied correctly, but the last sentence of the verdict is wrong. It gives Priya Shah all 17 stuck orders and calls $3,478 the largest order. She has 9 of the 17, and $3,478 is what her 9 are worth together.

**Why it happened:** Claude was given her name and the amount as two separate figures, with nothing saying how they were related. The maths was right, but the label was unclear. Checking the wording of an AI summary matters as much as checking its numbers.

**The fix:** the code now hands Claude one complete fact, "Priya Shah, who has 9 of the 17 stuck orders, worth $3,478 in total", and the prompt says to keep each number with the person or orders it belongs to.

![Discord report after the fix, with the stuck orders described correctly](screenshots/discord-level-6.png)

The new verdict gets it right: she holds 9 of the 17 stuck orders, worth $3,478 of the $7,462 total. The figures below it didn't change, because the calculations were never the problem.

### When Claude isn't available

![The same report with a plain verdict written by code](screenshots/discord-level-6-fallback.png)

To test this, I gave the Claude step a model name that doesn't exist. The report still went out, with a plain verdict from code at the top and the same figures below it.

### When no target is set

![Weekly report with a note that no sales target is set](screenshots/discord-level-6-no-target.png)

I removed the quarter's target to see what would happen. The report says no target is set and still sends the weekly figures, instead of failing or guessing.

## 5. Real deals behind the forecast

The pace says where the quarter could end. This last step checks whether real deals back that up, using sample deals from a mock CRM.

![Final Discord report with the verdict, quarter pulse, CRM forecast and weekly figures](screenshots/discord-level-7.png)

**What to notice:** the pace points to 92% of target, but sold orders plus weighted deals only reach 76%. The other $16,184 has to come from sales nobody has a named deal for yet. That tells a manager to find new deals, not only close the current ones.

The two views are never added together, because the pace already assumes future sales.

![Final workflow in n8n](screenshots/canvas-level-7.png)

The middle branch now pulls from three sources: orders, the quarterly target and CRM deals.

### When the CRM isn't available

![The same report with a note that the CRM forecast is not available](screenshots/discord-level-7-crm-down.png)

I unpublished the CRM API to test this. The report still goes out and says the forecast is missing. Orders are treated differently: without them the report would be wrong, so that failure stops the run and raises an alert.

## 6. Check the numbers yourself

Two files hold the data behind the images:

- **[data/orders-live-export.csv](data/orders-live-export.csv)** is exported straight from the database after the test, with orders 1002 and 1004 booked. Filtered to the 7 days before the 11:31 AM report, it gives the same "after" figures as the Discord post.
- **[data/orders-snapshot.csv](data/orders-snapshot.csv)** shows each order's status before and after, side by side. The "after" column matches the live export on all 30 orders. The "before" column comes from [sql/setup.sql](sql/setup.sql), because I didn't export the data before the test.

The report fetched the 15 orders marked `yes` under `in_7_day_report`. They add up to every figure in the images:

| Figure | Orders behind it | Total | Where it appears |
| --- | --- | --- | --- |
| Booked, before | 1001, 1003, 1005, 1006, 1008, 1010, 1012, 1014 | 8 orders, $4,971.50 | `discord message.png` |
| Processing, before | 1002, 1004, 1007, 1009, 1011, 1013, 1015 | 7 orders, $2,234.49 | 7 items in `report-canvas.png` and `cleanup-branch-canvas.png` |
| Removed from the review list | 1002 ($135.50), 1004 ($75.00) | 2 orders, $210.50 | `cleanup-removes-booked-orders.png` |
| Booked, after | The first 8, plus 1002 and 1004 | 10 orders, $5,182.00 | `discord-report-after-booking.png` |
| Processing, after | 1007, 1009, 1011, 1013, 1015 | 5 orders, $2,023.99 | `discord-report-after-booking.png`, and 5 items in `canvas-level-5.png` |
| Top seller, Tom Okafor | 1005 ($610.00), 1008 ($1,240.00), 1012 ($705.40) | $2,555.40 | `discord-report-after-booking.png` |

Dates in the live export are in UTC, 5 hours ahead of Toronto. The first-version images are from an earlier load of the same sample orders, so their dates differ but the orders and totals don't.

-- Weekly Sales Report, level-up 6: a quarter of history and a sales target
-- Run AFTER setup.sql (and add-orders.sql if you use it). Safe to re-run.
--
-- Adds:
--   sales_targets  one "fiscal quarter" of 13 weeks that started 8 weeks ago, target $100,000
--   orders 3001+   86 older orders (14 to 56 days ago), so the quarter has history
-- Dates are relative to today, like setup.sql, so the demo is always mid-quarter.
-- After about 5 weeks the quarter ends and the pulse check has no target: re-run this file.

CREATE TABLE IF NOT EXISTS sales_targets (
  period_name  text          PRIMARY KEY,
  period_start date          NOT NULL,
  period_end   date          NOT NULL,
  target       numeric(12,2) NOT NULL CHECK (target > 0),
  CHECK (period_end > period_start)
);

DELETE FROM sales_targets;
INSERT INTO sales_targets (period_name, period_start, period_end, target)
VALUES ('Fiscal Q (demo)', current_date - 55, current_date - 55 + 90, 100000);

-- Older orders: 2 a day, from 14 to 56 days ago. The numbers are fixed (not random),
-- so everyone gets the same report. About 1 in 8 is still "processing": these are
-- the stale orders the pulse check flags as at risk.
DELETE FROM orders WHERE order_id BETWEEN 3001 AND 3999;
INSERT INTO orders (order_id, customer_id, employee_name, order_price, order_status, order_date)
SELECT 3001 + (d - 14) * 2 + n,
       600 + (d * 7 + n) % 60,
       (ARRAY['Priya Shah', 'Marcus Lee', 'Elena Rossi', 'Tom Okafor'])[1 + (d + n * 2) % 4],
       120 + (d * 53 + n * 131) % 800 + ((d * 17 + n) % 100) / 100.0,
       CASE WHEN (d * 7 + n * 3) % 8 = 0 THEN 'processing' ELSE 'booked' END,
       now() - make_interval(days => d, hours => 2 + n * 5)
FROM generate_series(14, 56) AS d, generate_series(0, 1) AS n;

-- Check: booked per week of the quarter (week 1 = the last 7 days)
SELECT floor(extract(epoch FROM now() - order_date) / 604800)::int + 1 AS weeks_ago,
       count(*) FILTER (WHERE order_status = 'booked')                   AS booked_orders,
       sum(order_price) FILTER (WHERE order_status = 'booked')           AS booked_value
FROM orders, sales_targets
WHERE order_date >= period_start
GROUP BY 1 ORDER BY 1;

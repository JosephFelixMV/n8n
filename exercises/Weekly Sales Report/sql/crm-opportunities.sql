-- Weekly Sales Report, level-up 7: sample CRM opportunities
-- Run AFTER quarter-history.sql. Safe to re-run: it rebuilds the table.
--
-- Made-up deals, shaped like Salesforce opportunities: stage, amount, probability, close date.
-- Dates are relative to today, so 4 open deals always close inside the demo quarter.

DROP TABLE IF EXISTS opportunities;

CREATE TABLE opportunities (
  opportunity_id     integer       PRIMARY KEY,
  name               text          NOT NULL,
  owner_name         text          NOT NULL,
  stage              text          NOT NULL,
  amount             numeric(12,2) NOT NULL CHECK (amount >= 0),
  probability        integer       NOT NULL CHECK (probability BETWEEN 0 AND 100),
  close_date         date          NOT NULL,
  last_activity_date date          NOT NULL
);

INSERT INTO opportunities
SELECT id, deal, owner, stage, amount, probability, current_date + closes_in, current_date - quiet_days
FROM (VALUES
  -- Open, closing this quarter: counted in the forecast
  (5001, 'Maple Clinics',    'Tom Okafor',  'Proposal/Price Quote', 12000, 75,  20,  3),
  (5002, 'Harbour Dental',   'Elena Rossi', 'Negotiation/Review',    9000, 90,  10,  2),
  (5003, 'Lakeside Gyms',    'Priya Shah',  'Needs Analysis',        8000, 20,  28, 21),  -- gone quiet
  (5004, 'York Foods',       'Marcus Lee',  'Qualification',         6000, 10,  30,  5),
  -- Left out of the forecast, each for a different reason
  (5005, 'Northgate Hotels', 'Marcus Lee',  'Prospecting',          15000, 10,  60,  4),  -- closes next quarter
  (5006, 'Riverside Vets',   'Priya Shah',  'Proposal/Price Quote',  5000, 75,  -6, 19),  -- close date has passed
  (5007, 'Elm Street Cafe',  'Tom Okafor',  'Closed Won',            2500, 100, -12, 12), -- won: already an order
  (5008, 'Parkdale Print',   'Elena Rossi', 'Closed Lost',           4000, 0,   -9,  9)   -- lost
) AS seed(id, deal, owner, stage, amount, probability, closes_in, quiet_days);

-- Check: 4 deals, $35,000 open and $19,300 weighted
SELECT count(*)                                  AS open_deals_this_quarter,
       sum(amount)                               AS open_value,
       round(sum(amount * probability / 100), 2) AS weighted_value
FROM opportunities, sales_targets
WHERE stage NOT LIKE 'Closed%'
  AND close_date BETWEEN current_date AND period_end;

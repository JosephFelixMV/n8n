# Earlier versions of the workflow

These files are kept to show how the workflow grew. **To run the project, use [Sales Weekly Report.json](<../workflows/Sales Weekly Report.json>) in the workflows folder**, which is always the latest version.

| Version | File | What changed |
| --- | --- | --- |
| First version | Not kept | See the [first canvas](../screenshots/report-canvas.png). It saved processing orders and posted one booked total |
| Levels 2 and 3 | [level 3](<Sales Weekly Report - level 3.json>) | `Weekly Summary` replaced `Total Booked`, so a report goes out every week with more than one figure |
| Level 5 | [level 5](<Sales Weekly Report - level 5.json>) | Added `Remove booked rows` to keep the review list clean |
| Level 6 | [level 6](<Sales Weekly Report - level 6.json>) | Added the quarter check and Claude's verdict |
| Level 7 | [Current version](<../workflows/Sales Weekly Report.json>) | Added the CRM forecast |

Level 1 added a separate error alert workflow, and level 4 was skipped, so neither has a version here.

Inside each older file, the workflow's name ends in "archive" and it's set to inactive, so it can't be mistaken for the live one after importing. Nothing else was changed.

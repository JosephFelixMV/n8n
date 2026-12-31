# Will we hit the quarter?

**A product case study by Joe Felix, Product Builder and Product Manager in Toronto**

Sales managers often find out too late whether the team will reach its target. I built a working prototype that answers it every Monday: are we on track, what's at risk, and who needs a follow-up.

**[Read the case study](https://josephfelixmv.github.io/n8n/weekly-sales-report/)** (5-minute read, with a 44-second demo) · [PDF version](case-study.pdf) · [Technical README](README.md)

![The report workflow in n8n](screenshots/canvas-level-7.png)

## What a manager learns in one look

With sample data and a $100,000 target, the team is **at risk**, with 62% of the quarter gone:

| | |
| --- | --- |
| Already sold | $56,775 |
| Likely from open deals | $19,300 |
| Expected at the current pace, but with no deal behind it yet | $16,184 |
| Short of the target | $7,740 |

Every Monday the report arrives in a team chat with these figures, the orders that are stuck, the deals that need a follow-up, and a short verdict with one action.

## What I did

- **Started from a retired training exercise** and rebuilt the missing pieces myself: sample data, a database and the connections between systems, running on my own computer with Docker.
- **Grew it in small steps**, each one answering the next question a manager would ask. What still needs attention? Will we reach the target? Are there real deals behind that forecast?
- **Gave AI one narrow job.** Code calculates every number, and Claude writes the verdict. If Claude is unavailable, the report still goes out.

## Decisions I made

- **Possible sales never count as sold.** Open deals are shown separately, weighted by their chance of closing.
- **The report still arrives when something breaks.** A missing deals system gives a simpler report. Missing orders stop the run and send an alert, because a wrong report is worse than none.
- **Check the AI's words, not only its numbers.** In testing, Claude copied every figure correctly but blamed one person for the whole team's delayed orders. I fixed how the data was labelled and tested again.

## What this project shows

| | |
| --- | --- |
| **Product thinking** | Starting from a manager's question, defining terms like "sold" and "at risk", choosing what to leave out |
| **Hands-on building** | Automated workflows (n8n), a database (Postgres) and APIs, running in Docker |
| **Practical use of AI** | A narrow job for AI, checking its output, and a plan for when it fails |
| **Quality and testing** | Quiet weeks, a missing target and failed systems tested; figures checked against the source data |
| **Knowing what not to build** | In a real company, I'd build only the piece that joins sales, targets and deals into one answer |

Ideas for what comes next, including AI uses such as flagging customers who usually close late, are on the [case study page](https://josephfelixmv.github.io/n8n/weekly-sales-report/).

## About me

I'm a product manager who likes to build, with more than 10 years in streaming, digital media and B2B software, and a QA background. [Connect with me on LinkedIn](https://www.linkedin.com/in/jfelixtoronto).

*A demonstration project with made-up data. No real customers or sales figures are shown.*

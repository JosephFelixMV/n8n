# n8n Portfolio

AI and automation workflows built with n8n, Claude and live data. Each project explains the problem, the key decisions, how it was tested and where it falls short.

## Projects

### [Toronto Morning Briefing](projects/01-toronto-morning-briefing/)

Gets live weather from the Open-Meteo API each morning and posts a short message to Discord. Fixed rules decide when to alert, the Claude API writes the message, and there are backups for when either API fails.

![Toronto Morning Briefing demo](projects/01-toronto-morning-briefing/toronto-briefing-demo.gif)

**Shows:** n8n workflow design, API and AI integration, error handling, and testing at the limits.

## Course exercises

Built by following n8n's tutorials and courses.

| Exercise | What it covers |
| --- | --- |
| [Weather Log](exercises/weather-log/) | A scheduled workflow: call an API, format the result, save it to a table |
| [Weather Buddy](<exercises/weather buddy/>) | An AI agent that chooses when to look up the weather, checked against its instructions |
| [Weekly Sales Report](<exercises/Weekly Sales Report/>) | n8n's retired Level 1 course, rebuilt with my own mock database and APIs in Docker, then extended step by step: a quarterly target check, a CRM forecast, a verdict written by Claude, backups for when a source fails, and error alerts |

**Weekly Sales Report case study:** [read it on the web](https://josephfelixmv.github.io/n8n/weekly-sales-report/), or see the [summary](<exercises/Weekly Sales Report/CASE-STUDY.md>) and [PDF](<exercises/Weekly Sales Report/case-study.pdf>).

The Weekly Sales Report uses four workflows, all in its [workflows folder](<exercises/Weekly Sales Report/workflows/>). For a quick look at what it does, see its [demo in screenshots](<exercises/Weekly Sales Report/DEMO.md>).

## Run it locally

You need Docker.

1. Copy `.env.example` to `.env` and fill in both values.
2. Run `docker compose up -d`.
3. Open `http://localhost:5678` and create an owner account.
4. Import a workflow's `.json` file and add your own credentials. Each project's README has the details.

### Accounts and costs

The exported workflows contain no API keys, so importing one doesn't connect to my accounts. Whether you use n8n locally or on n8n Cloud, you add your own credentials:

| Workflow | What you need |
| --- | --- |
| Toronto Morning Briefing | An Anthropic API key and a Discord webhook |
| Weather Buddy | An Anthropic API key |
| Weather Log | Nothing |
| Weekly Sales Report | A Discord webhook and an Anthropic API key. The database runs in the same Docker setup |

Anthropic bills API use to the key's owner. The Toronto briefing calls Claude only on alert days and the sales report calls it once a week, which keeps that cost low. To use a different AI provider, swap the model or AI step for that provider's.

`clean.js` is a helper that prepares exported workflows for sharing. It removes owner details and test data, and skips any workflow that appears to contain a key.

## About me

I'm Joe Felix, a Product Builder and Product Manager in Toronto with a QA background and more than 10 years in streaming, digital media and B2B SaaS.  
[Connect with me on LinkedIn](https://www.linkedin.com/in/jfelixtoronto)
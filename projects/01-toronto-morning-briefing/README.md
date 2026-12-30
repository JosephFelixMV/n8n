# Toronto Morning Briefing

An n8n workflow that checks Toronto's forecast every morning, decides whether the weather needs an alert, and posts a short message to Discord. Weather data comes from the Open-Meteo API. Fixed rules decide when to alert, and the Claude API writes the alert message. If either API fails, the workflow still sends something useful.

![Demo of a snow alert running in n8n and arriving in Discord](toronto-briefing-demo.gif)

*A snow alert built from captures of a real run, using test weather values. [Watch the 53-second demo](toronto-demo-sharp.mp4), which also shows a quiet day with live data and a failed forecast.*

## The problem

A weather app shows everything and leaves you to work out what matters. This sends one short message that says whether today needs extra planning, and why.

## What it shows

- **n8n workflow design:** scheduling, branching, retries and error handling
- **API integration:** live data from Open-Meteo, with a check that it is complete
- **AI integration:** a Claude API step with clear instructions, limits and a backup

This is an AI-assisted workflow, not an AI agent: Claude has one fixed job and makes no decisions. For an agent that chooses when to use a tool, see [Weather Buddy](<../../exercises/weather buddy/>).

## How it works

![The full workflow after sending a snow alert](canvas-alert.png)

1. **Get the forecast.** At 7 AM, the workflow requests today's Toronto forecast from the Open-Meteo API, trying up to 3 times.
2. **Check it's complete.** If the request failed or a needed value is missing, it sends a "forecast unavailable" message and stops there.
3. **Pick the key numbers.** It keeps only the values the rules and messages need.
4. **Check the rules.** It builds a list of every limit that has been reached.
5. **Choose a path.** With no alerts, it sends a plain summary. With one or more, the Claude API rewrites the alert in a friendlier tone.
6. **Deliver.** Every path posts to the same Discord channel.

| Alert | Limit |
| --- | --- |
| Snow | 2 cm or more |
| Rain | 5 mm or more |
| Extreme cold | Feels like -15 °C or lower |
| Strong wind | Gusts of 60 km/h or more |

These are my own starting points, not official warning levels.

## Key decisions

- **Rules decide, AI writes.** Whether to send an alert never depends on an AI model's judgement, so that step is predictable and easy to test.
- **No AI on quiet days.** A plain template is enough when there is nothing to report, so those days cost nothing in AI use.
- **A backup for AI failure.** If Claude returns an error or no text, the plain alert is sent instead. A `written_by` field records which version was used.
- **No false "all clear".** My first version could report a quiet day when forecast values were missing. Testing showed the gap, so it now checks the data first and says when it can't tell.
- **A small model.** Claude Haiku 5.5 is enough for rewriting one short message.
- **Tight instructions.** Claude must mention every alert, keep the numbers unchanged, add no weather details, and stay within 2 sentences and 40 words.

## Testing

End-to-end runs in n8n:

| Test | Result |
| --- | --- |
| Live data, quiet day | Plain summary sent to Discord |
| Snow and extreme cold (test data) | Claude's message delivered, with both alerts and correct numbers |
| Invalid AI model name | Workflow finished and produced the backup message |
| Missing snow value | "Forecast unavailable" message sent to Discord |
| Broken forecast address | "Forecast unavailable" message sent to Discord |

The formulas in the exported file are also checked with [`test-rules.js`](test-rules.js), which runs with `node test-rules.js`:

| Check | Result |
| --- | --- |
| Just below each of the four limits | No alert |
| Exactly on each of the four limits | Alert |
| All four alerts with an AI error | Backup message lists all four |
| AI returns empty text | Backup message used |
| Any needed forecast value missing | Caught before the rules run |
| Forecast request fails | Caught before the rules run |

**The backup in action**, after I deliberately broke the AI step:

![The backup message being used](canvas-stage-4-backup.png)

*Taken before the forecast check was added.*

**A failed forecast**, after I deliberately broke the request:

![The forecast unavailable message being used](canvas-forecast-unavailable.png)

## Limitations

- If Discord is unavailable, the message is lost and nobody is notified.
- Claude's message is not checked automatically, so a changed number would not be caught.
- It runs on my own PC, so there is no briefing if the PC is off or asleep at 7 AM.
- It uses daily totals, so it can't say when snow or rain will start.

## Next steps

1. Check that the alert numbers appear in Claude's message, and use the backup if they don't.
2. Add hourly data so alerts can include timing.

## Run it

1. Import [`Toronto Morning Briefing.json`](<Toronto Morning Briefing.json>) into n8n.
2. In **Claude writes alert**, select your own Anthropic credential.
3. In **Send to Discord**, add your own channel's webhook.
4. Execute the workflow once to test it, then publish it to run daily.

To use another city, change the latitude, longitude and time zone in **Toronto Forecast**, and the city name in the three message nodes and Claude's instructions.

No keys or webhook links are included in the file.

## Built with

n8n (self-hosted with Docker and Postgres), Claude Haiku 5.5, Open-Meteo and Discord.

Weather data by [Open-Meteo.com](https://open-meteo.com/).

# Weather Buddy

A course exercise: an n8n AI agent that answers plain-English questions about today's weather in European cities and gives practical advice, such as whether to take an umbrella.

I built it by following n8n's [Build your first agent](https://docs.n8n.io/build-your-first-agent) tutorial, on n8n running locally with Docker and Postgres.

![A live run of Weather Buddy comparing Paris and Rome](weather-buddy-demo.gif)

*A live run at real speed. [Watch the 87-second demo](weather-buddy-demo.mp4), which also covers the setup and my four original test questions.*

## How it works

| Part | Setup | Role |
| --- | --- | --- |
| Model | Claude Sonnet 5.5 (Anthropic) | Reads the question, decides what to do and writes the reply |
| Instructions | A short system prompt | Sets the scope, answer length and what to do with unsupported cities |
| Tool | `Get Weather`, an HTTP request | Gets today's weather from n8n's practice weather API |
| Memory | n8n's built-in storage | Keeps the conversation so follow-up questions make sense |
| Trigger | Chat; an optional 8 AM daily schedule, normally off | Starts the agent |

The model fills in the tool's `city` value itself, based on the question. To compare Paris and Rome, it decided to call the tool twice.

n8n hosts the agent, and the Claude API does the reasoning. I connected it with my own Claude Platform API key, which n8n stores as a credential and leaves out of the exported file.

![The agent's setup and a test conversation](<canvas - weather buddy.png>)

## How it differs from a workflow

My [Weather Log](../weather-log/) workflow follows the same four steps for the same city every time. Weather Buddy decides at run time which city to look up and how to turn the data into advice. That makes it more flexible, but also less predictable, slower to test and billed per use.

## Test results

Four manual tests, one run each, on 16 December 2026:

| Question | What it checks | Reply | Content | Length (1-2 sentences) |
| --- | --- | --- | --- | --- |
| Do I need my umbrella in Berlin? | Basic lookup | No: overcast, 0 mm of rain, about 0 °C, wear a warm coat | Pass | Miss: 3 sentences |
| Can I wear shorts in London today? | Practical advice | No: clear and dry, about 1 °C, feels like -1 °C in strong wind | Pass | Miss: 3 sentences |
| What about New York? | Unsupported city | Said the city isn't supported and offered a European one | Pass | Miss: 3 sentences |
| Is it warmer in Paris or Rome? | Two cities at once | Rome, about 4 °C against -1 °C in Paris | Pass | Miss: 5 sentences |

"Pass" means the reply answered the question sensibly. I did not compare the figures with the raw API data.

**What I learned:** the agent handled every question, including the one it should decline, and did not invent weather for New York. It missed the length limit all four times, so a soft instruction alone was not enough to control the format.

## Concepts practised

- Connecting a model to n8n with a stored credential
- Writing instructions that set scope and limits
- Giving an agent a tool and letting it choose the input
- Checking an agent's reply against its instructions

## Run it

1. Import [`Weather Buddy.json`](<Weather Buddy.json>) as an agent in n8n. Agents are a preview feature, so this may change between versions.
2. Select your own Anthropic credential. The API key is not included in the file.
3. Check that the schedule is off unless you want it, because each run uses paid API credit.
4. Ask about a European city in the test panel.

## Limitations

- The weather comes from a practice API covering about 40 European cities, not a live forecast source.
- Replies run longer than the instructions ask for.
- Each question was tested once, and an agent's replies can vary between runs.

## Next step

Build my own version with live Toronto weather, a set of test questions with expected answers, and a fallback for when the model or weather API fails.

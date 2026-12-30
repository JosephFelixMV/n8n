# Weather Log

A course exercise: an n8n workflow that fetches the weather for Berlin every morning at 8 AM, turns it into a one-sentence report, and saves it to a table.

I built it by following n8n's [Build your first workflow](https://docs.n8n.io/build-your-first-workflow/) tutorial, on n8n running locally with Docker and Postgres.

![Weather Log workflow canvas](canvas.png)

## How it works

| Step | Node | What it does |
| --- | --- | --- |
| 1. Every day at 8 AM | Schedule Trigger | Starts the workflow each morning |
| 2. Get Berlin weather | HTTP Request | Gets the city, temperature and conditions from n8n's practice weather API |
| 3. Add weather report | Edit Fields (Set) | Combines those values into one sentence |
| 4. save weather log | Data table | Adds the sentence as a new row |

## Concepts practised

- Starting a workflow on a schedule
- Calling an API without writing code
- Using expressions such as `{{ $json.city }}` to pass data between steps
- Storing results in a data table

## Run it

1. In n8n, create a data table called `weather log` with one text column, `report`.
2. Create a blank workflow and import [`Weather Log.json`](Weather%20Log.json).
3. Open the **save weather log** node and select your own table.
4. Execute the workflow, then check the table for a new row.

No API key or account is needed. The daily run only happens if the workflow is published and n8n is running at 8 AM.

## Limitations

- The weather comes from a practice API, not a live forecast source.
- If the API call fails, the run stops and nobody is notified.
- Running it twice in a day adds two rows.
- The table stores only the sentence, so temperatures can't be charted or compared.

## Next step

Build my own version with live Toronto weather, alerts for snow and extreme cold, and error handling.

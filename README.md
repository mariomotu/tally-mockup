# Tally

Ask your gym log a question and get the answer as a chart.

This is an early prototype. All workouts are made-up sample data, and no fitness tracker is connected.

## Run it

You need [Node.js](https://nodejs.org) 22.9 or newer.

```
npm install
npm start
```

Then open http://localhost:3000.

The suggested questions work straight away. Typed questions need access to the Claude API, which is billed to a Claude Console account. Choose one:

- **Sign in:** `ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart`
- **Use a key:** copy `.env.example` to `.env` and put your key in it. Git ignores `.env`, so it won't be uploaded.

Restart Tally after changing either one.

The default model is `claude-opus-5-6`. Set `TALLY_MODEL` in `.env` to use another.

## How it works

1. The browser sends a typed question to `POST /api/chat`.
2. `ai.js` asks Claude which calculation fits. Claude picks from a fixed list and doesn't see the workouts.
3. `stats.js` checks that choice, then calculates the answer and chart from `sample-data.js`.

The question is sent to Anthropic. The workouts are not.

| File | What it does |
|---|---|
| `index.html`, `style.css`, `app.js` | Home screen |
| `charts.js` | Line, bar and pie charts |
| `stats.js` | Every calculation and answer |
| `sample-data.js` | The made-up workouts |
| `server.js`, `ai.js` | Local server and the Claude request |
| `curls.html`, `rep-counter.js` | Bicep curl counter that uses a phone's motion sensor |
| `mockup.html` | The first clickable mockup |

## Test it

```
npm test
```

The tests use a stand-in for the AI, so they are free and need no key. They don't show how well the real AI understands questions.

## Before putting it online

The server only accepts connections from your own computer. Add sign-in and rate limits before you open it to other people, because you pay for every typed question.

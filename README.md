# Daily Expense & Health Tracker — Backend API

Node.js Express + built-in SQLite (`node:sqlite`) REST API for the Daily Expense and Health Tracker.

## Requirements
- Node.js `v22+` (uses built-in `node:sqlite`)

## Setup & Run
```bash
npm install
npm start
```
The API server starts on `http://localhost:3000` (override with `PORT`).

## Endpoints
- `GET /api/status` — Health check
- `GET /api/expenses?period=day|week|month|all&date=YYYY-MM-DD` — List expenses & Day/Week/Month breakdowns
- `POST /api/expenses` — Create expense (structured payload or `{ text, reference_date }`)
- `POST /api/expenses/parse` — Preview natural language / voice parsing
- `PUT /api/expenses/:id` — Update expense
- `DELETE /api/expenses/:id` — Delete expense
- `GET /api/health?period=day|week|month|all&date=YYYY-MM-DD` — List health logs & date-wise summary
- `POST /api/health` — Save health log (structured payload or `{ text, reference_date }`)
- `POST /api/health/parse` — Preview natural language / voice parsing
- `PUT /api/health/:id` — Update health log
- `DELETE /api/health/:id` — Delete health log

## Tests
```bash
npm test
```

# Demo Shop

A small full-stack app for trying out developer tools: a React frontend, an Express API, and a SQLite database.
There is no login. Everyone with the link can create and change orders, so do not enter real data.

**Pages:** `/` (products), `/products/:id`, `/cart`, `/orders`, `/orders/:id`, `/dashboard`, `/lab` (slow requests, errors and crashes on purpose)

| Endpoint | What it does |
| --- | --- |
| `GET /api/categories` | Categories and how many products they have |
| `GET /api/health` | Health check |
| `GET /api/products?q=&category=&sort=` | List, search, filter and sort products (`name`, `price-asc`, `price-desc`) |
| `GET /api/products/:id` | One product |
| `GET /api/orders?status=&before=&limit=` | Newest orders first. Use the last ID as `before` to get the next page (50 orders, 100 at most) |
| `GET /api/orders/:id` | One order with its items |
| `POST /api/orders` | Create an order: `{ "customer": "Ada", "items": [{ "productId": 1, "quantity": 2 }] }` |
| `GET /api/discounts/:code` | Look up a discount code. Send it as `discountCode` with a new order (`WELCOME10`, `SUMMER25`) |
| `PATCH /api/orders/:id` | Change the status: `{ "status": "shipped" }` |
| `GET /api/orders.csv` | All orders as a CSV file |
| `GET /api/stats` | Totals and best sellers |
| `GET /api/stats/daily?days=14` | Orders and revenue for each day, in UTC (90 days at most) |
| `GET /api/lab/slow?ms=1000` | Waits before it answers (5 seconds at most) |
| `GET /api/lab/error` | Always fails with a 500 |
| `GET /api/products/:id/reviews` | Average rating and latest 20 reviews |
| `POST /api/products/:id/reviews` | Add a review: `{ "author": "Ada", "rating": 5, "comment": "Nice" }` |

Each response has an `X-Request-Id` header. The same ID is in the server log and in error responses.

## Run it

Needs Node 24 or newer.

```bash
npm install
npm run build
npm start          # http://localhost:3000
npm test
```

For development, run `npm run dev:server` and `npm run dev:web` in two terminals.

To run the browser tests, build the app, then install the browser once:

```bash
npx playwright install chromium
npm run test:e2e
```

## Generate traffic

```bash
BASE_URL=https://n8n-srfrzg.fly.dev RPS=5 DURATION=60 npm run traffic
```

Add `SEED=<number>` to send the same mix of requests again. The script prints the seed of each run.

## CI

GitHub Actions runs `.github/workflows/ci.yml` on each pull request and on `master`. It checks the types, builds the
app, runs the API tests and the browser tests, then starts the Docker image and sends traffic to it.

## Deploy

Fly.io builds the `Dockerfile` with the settings in `fly.toml`. The app keeps its first name, `n8n-srfrzg`.

## Hud

The server reports to [Hud](https://docs.hud.io) as the service `demo-shop`. `hud-init.js` loads it before the app, in
`npm start` and in the Docker image. Set `HUD_KEY` to a key from https://www.app.hud.io/api-keys (one for each
environment). Without a key, Hud turns itself off and the app runs as usual. `npm run dev:server` does not load Hud,
because Hud does not support TypeScript that Node runs directly.

## Project structure

| Path | Contents |
| --- | --- |
| `server/src` | Express API (`app.ts`), database setup (`db.ts`) and start file (`index.ts`) |
| `server/test` | API tests |
| `web/src` | React app, with one file for each page in `pages/` |
| `scripts/traffic.mjs` | Traffic generator |

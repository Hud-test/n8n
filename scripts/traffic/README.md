# Traffic generator

Sends a steady mix of requests to an n8n instance. Use it to give logs, traces, and
metrics some content when you test developer tools. It is not a benchmark. For load
tests, use `packages/quality/efficiency/scale/benchmark`.

```sh
N8N_API_KEY=… pnpm traffic
```

With an API key, the script first creates and publishes five `[traffic]` workflows. It
skips the workflows that are published already. Create the key in **Settings > n8n API**
with the scopes `workflow:create`, `workflow:list`, `workflow:read`, and
`workflow:activate`.

| Variable | Default | Description |
| --- | --- | --- |
| `N8N_BASE_URL` | `http://localhost:5678` | The instance |
| `N8N_API_KEY` | | Not necessary after the first run |
| `TRAFFIC_RPS` | `5` | Requests per second, 50 maximum |
| `TRAFFIC_DURATION` | `60` | Seconds |
| `SEED` | `1` | The same seed gives the same sequence of requests |

## Request mix

| Scenario | Share | Expected status |
| --- | --- | --- |
| `order`: webhook, Code, If, and Edit Fields nodes | 40% | 200 |
| `report`: 50 random users and an aggregation | 15% | 200 |
| `cpu`: counts primes in a Code node | 10% | 200 |
| `slow`: waits for one second | 5% | 200 |
| `invalid-order`: a Code node throws an error | 5% | 500 |
| `failing`: a node throws a `NodeOperationError` | 5% | 500 |
| `unknown-webhook` | 5% | 404 |
| `editor`, `settings`, `health` | 5% each | 200 |

The errors are intentional. The exit code is 1 only when a scenario gives a status that
the table does not list.

The webhooks have no authentication. Unpublish the `[traffic]` workflows when you do not
need them.

Run the tests with `pnpm traffic:test`.

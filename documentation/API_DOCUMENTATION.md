# HTTP and event contracts

The lab serves [the OpenAPI document](openapi.json) under `/api/openapi.json`. All operations below use the `/api` prefix. Send JSON on each mutation, including an empty object when no arguments are required. An eight-hour HTTP-only same-site cookie identifies a session. Logout and password reset revoke all current tokens for that user. Project, run and screenshot queries check ownership.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Check the API and MySQL |
| POST | `/auth/login` | Start an eight-hour session |
| POST | `/auth/register` | Create a researcher and starter project |
| POST | `/auth/guest` | Create an isolated guest workspace |
| POST | `/auth/forgot` | Send a one-time recovery message |
| POST | `/auth/reset` | Reset password and invalidate sessions |
| GET | `/me` | Read the current user |
| POST | `/logout` | Revoke sessions |
| GET | `/workspace` | Load authenticated workspace and counts |
| PUT | `/settings` | Save profile and preferences |
| POST | `/notifications/read` | Acknowledge notifications |
| GET | `/projects` | List owned projects |
| POST | `/projects` | Create a project |
| PUT | `/projects/{id}` | Replace project settings |
| DELETE | `/projects/{id}` | Delete inactive project with name confirmation |
| POST | `/workflows` | Save an ordered template |
| DELETE | `/workflows/{id}` | Delete template |
| PUT | `/profiles` | Store persona parameters |
| GET | `/scenarios` | Read all 30 mistakes |
| POST | `/runs` | Queue one or more bounded sequences |
| GET | `/runs` | Filter and page executions |
| GET | `/runs/{id}` | Inspect assertions, logs and evidence references |
| POST | `/runs/{id}/control` | Change execution control |
| GET | `/screenshots/{id}` | Read authorized PNG evidence |
| GET | `/defects` | List project defects |
| PATCH | `/defects/{id}` | Triage defect |
| GET | `/analytics` | Analyze retained data |
| GET | `/reports/{format}` | Export one page of matching executions |

## Example run

Sign in, read the project ID from `GET /api/projects`, then send this JSON to `POST /api/runs` using the same cookie.

```json
{"projectId":1,"ids":[11,28,19],"strategy":"Custom","mode":"Defect","browser":"Chromium","engine":"Playwright","delay":100,"overrides":{"19":"Gate 2, Floor 3"}}
```

The server returns HTTP 202 and a list of queued records. Each record carries an ID and a frozen configuration. Control accepts `pause`, `run` or `stop`. A pause takes effect between scenarios. Status values include queued, running, paused, passed, failed, skipped, unsupported, cancelled and inconclusive. Use a Socket.IO client on the frontend origin and listen for `execution`. Each event has runId, message, level, id and timestamps. Reconnect by reading the run detail to catch missed log entries.

Both list and report routes accept projectId, browser, severity, status, q (project substring), sort (asc or desc), page, limit and inclusive UTC from/to dates. Page size defaults to 100. Invalid input returns 400, missing sessions 401, unavailable records 404, conflicts 409 and throttled requests 429. Download the matching page for each additional group of results.

## Other services

FastAPI documents its Pydantic request bodies at `/docs` on the analysis port. The Node service posts de-identified rows to `/analyze`. The other analysis operations are `/compare`, `/classify`, `/reliability` and `/cluster`. A health check is available at `/health`. DemoMart uses its own signed shopper cookie for local `/mart/read`, `/mart/reset` and checkout actions. The private worker trial route requires a separate secret and only creates or removes disposable records.

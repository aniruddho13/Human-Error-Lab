# System architecture

## Components

```mermaid
flowchart TB
 Browser[Researcher browser] --> UI[Vite React workspace]
 UI -->|REST and Socket.IO| Node[Express API]
 Node -->|Prisma| Lab[(humanerrorlab)]
 Node -->|summary records| Py[FastAPI]
 Node --> Exports[PDF and structured reports]
 Worker[Worker] <--> Lab
 Worker --> PW[Playwright]
 Worker --> WD[Selenium]
 PW --> Shop[Local DemoMart]
 WD --> Shop
 Shop --> DemoDB[(demomart)]
```

The API owns validation and checks the authenticated user on every private read. Each service uses the minimum connection it needs in Compose. A shopper cookie is separate from a lab session. The browser adapters receive identifiers and data from a fixed catalog. They never accept a target URL from the researcher.

## Use cases

```mermaid
flowchart LR
 Researcher --> Configure[Configure project requirements]
 Configure --> Plan[Select mistakes and budget]
 Plan --> Run[Execute on DemoMart]
 Run --> Inspect[Review logs and evidence]
 Inspect --> Triage[Classify and annotate]
 Triage --> Verify[Verify corrected behavior]
 Inspect --> Export[Compare and export]
```

## Execution sequence

```mermaid
sequenceDiagram
 actor Tester
 participant API
 participant DB as MySQL
 participant W as Worker
 participant S as DemoMart
 Tester->>API: Submit bounded plan
 API->>DB: Commit queued runs
 API-->>Tester: 202 and run identifiers
 W->>DB: Claim oldest queued run conditionally
 W->>S: Create isolated shopper
 loop Each action
 W->>DB: Check control and update heartbeat
 W->>S: Interact with the browser UI
 W->>DB: Store log, result, assertion and screenshot
 DB-->>API: New execution events
 API-->>Tester: Socket.IO event
 end
 W->>S: Dispose of trial shopper
 opt Signature observed
 W->>S: Replay candidates in fresh carts
 W->>DB: Persist attempts and verified reduction
 end
 W->>DB: Finalize status and duration
```

## Data flow

```mermaid
flowchart LR
 Inputs[Project and persona] --> Snapshot[Run configuration]
 Snapshot --> Trial[Visible browser actions]
 Trial --> Results[Assertions and screenshots]
 Results --> Defects[Signatures and comments]
 Defects --> Replays[Reproduction attempts]
 Results --> Metrics[De-identified metrics]
 Replays --> Metrics
 Metrics --> Python[Summaries and conditional clusters]
 Results --> Reports
 Replays --> Reports
```

A single worker polls durable jobs. A conditional update prevents a second claimant from starting the same queued row. The worker rechecks control between actions, records heartbeats, enforces a deadline and marks abandoned runs inconclusive when it next polls. The API can return saved results during Python downtime. Worker restarts retain pending jobs.

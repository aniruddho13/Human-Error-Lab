<img src="frontend/public/logo.svg" width="64" alt="HumanErrorLab flask and cursor" />

# Human-Error-Lab

**An Automated Human Error Simulation Framework for Web Applications**

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6) ![React](https://img.shields.io/badge/React-19-157aa1) ![MySQL](https://img.shields.io/badge/MySQL-8.4-166596) ![Playwright](https://img.shields.io/badge/Playwright-1.58-268560) ![FastAPI](https://img.shields.io/badge/FastAPI-analysis-098978)

Aniruddho Saha · Department of Software Engineering · Daffodil International University

[Install](documentation/INSTALLATION.md) · [User manual](documentation/USER_MANUAL.md) · [API](documentation/API_DOCUMENTATION.md) · [Study](documentation/EXPERIMENT_RESULTS.md) · [Verification](PROJECT_STATUS.md)

![HumanErrorLab home page](documentation/screenshots/landing.png)

## What the lab measures

A checkout test can confirm a single payment and still miss the effect of someone clicking twice. Other failures need two seemingly harmless actions. In DemoMart, a mobile layout combined with a multiline paste can lose part of a delivery instruction. Neither action exposes the defect by itself.

HumanErrorLab runs real browsers against an isolated React store with switchable defects. It records displayed values, assertions and screenshots in MySQL. It then tests shorter versions of a failing workflow and replays the retained sequence twice. The goal is a short, repeatable example that a developer can inspect.

## Start locally

Use Node.js 24 LTS, Python 3.12, Docker with Compose v2 and a supported desktop OS. Start Docker Desktop first. From the project root, run these commands.

```sh
npm install
npm run setup
npm run dev
```

On Windows use `powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1` followed by `powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1`. The policy switch is scoped to that process. Linux and macOS users can run `sh scripts/setup.sh` then `sh scripts/start.sh`. To stop, run `npm run stop` in another terminal.

Setup generates a private `.env`, starts MySQL, applies Prisma migrations, seeds the researcher and catalog, installs the analysis environment and browsers, locates ChromeDriver, and builds both web apps. Use **Try live demo** for a new guest workspace. To use the seeded account, sign in as `researcher@lab.test` with the generated `LAB_PASSWORD` in the local `.env`. Fresh installations have no execution data. Run the study to populate it.

For a container-only installation, first run `node scripts/configure.mjs`, then `docker compose up --build`. Use `docker compose stop` to retain data. Choose either this path or the native services to avoid port conflicts.

| Service | Default local address |
|---|---|
| Web workspace | http://localhost:5173 |
| API | http://localhost:5000/health |
| DemoMart | http://localhost:3001 |
| Analysis | http://localhost:8000/health |
| Python API docs | http://localhost:8000/docs |
| MySQL | 127.0.0.1 port 3306 |

The frontend proxies HTTP API and Socket.IO traffic. `WEB_PORT`, `API_PORT`, `DEMO_PORT`, `ANALYSIS_PORT` and `MYSQL_PORT` set ports. Keep `DATABASE_URL` and `DEMO_DATABASE_URL` consistent with the MySQL port. Local keys and passwords are generated separately. See [.env.example](.env.example) and [the setup guide](documentation/INSTALLATION.md) for SMTP and driver settings.

## Run a study

1. Open **Simulation lab** and leave **Defect** mode selected.
2. Select **Custom**, clear the default action and add **Surrounding spaces**, **Viewport switch** and **Multiline paste** in that order.
3. Run the sequence. Open **Live monitor** to inspect the displayed text and screenshots.
4. In **Defects**, inspect `mobile-lines`. The search can remove the name entry while preserving the failure. Choose **Verify corrected** to run the retained sequence against corrected mode.
5. In **Report center**, select a project, date range or severity. Export PDF for the narrative and screenshots, Excel for seven worksheets, CSV for a flat execution log or JSON for structured evidence.

![Simulation lab](documentation/screenshots/lab.png)
![Dashboard from stored runs](documentation/screenshots/dashboard.png)

## Capabilities and architecture

The lab offers 30 scenarios in five categories, single and combined plans, seven configurable synthetic personas, Bengali and mixed-language input checks, live pause/resume/stop controls, defect history, optional screenshot retention, dark and light themes, and analysis of browser and engine outcomes. Browser and driver availability is detected locally. The [capability matrix](documentation/TEST_PLAN.md) distinguishes configured support from observed tests.

```mermaid
flowchart LR
 Web[React workspace] -->|REST| API[Express]
 API -->|Socket.IO| Web
 API --> DB[(MySQL lab)]
 API --> Analysis[FastAPI]
 Worker[Automation worker] <--> DB
 Worker --> Drivers[Playwright or Selenium]
 Drivers --> Store[DemoMart]
 Store --> Shop[(MySQL demo)]
```

| Directory | Responsibility |
|---|---|
| frontend | Vite, React Router, TanStack Query, Axios, Tailwind, charts and forms |
| backend | Authentication, validation, access control, project operations and live events |
| automation-engine | Durable job polling, drivers, actions, evidence and replay |
| shared | Catalog, deterministic combinations, metric helpers and minimization |
| demo-application | Synthetic checkout, account, profile, cart, feedback and form recovery |
| database | Relational model, migration, seed, isolated reset and MySQL initialization |
| analysis-service | Pydantic models, Pandas summaries, NumPy and conditional clustering |
| reports | Browser-printed PDF, ExcelJS, CSV and JSON exports |

## Experiment and verification

With services running, use `npm run experiment`. The script creates a new project and compares six baseline, six individual and six combined executions. It writes local Markdown and JSON under `reports/output`. The [measured study](documentation/EXPERIMENT_RESULTS.md) found 0, 2 and 4 distinct seeded defects respectively. The sample deliberately targets two interactions. These percentages cannot predict effectiveness on other stores or represent a human population.

```sh
npm run lint
npm run build
npm test
npm run matrix
npm run e2e
```

The integration suite needs the running API, worker, DemoMart, analysis service, MySQL, Playwright Chromium and Firefox and a matching ChromeDriver. Test identities are disposable. No results are added by the seed.

## Boundaries

Keep all services local. Only the compiled-in DemoMart service accepts automation. Use synthetic inputs and .test shopper accounts. No real payment processor is connected. The reset command deletes anonymous DemoMart shoppers, so wait for active experiments to finish. Avoid publishing the environment file, mail, exports or private captures. Read [limitations](documentation/LIMITATIONS.md) and [contribution notes](CONTRIBUTING.md) before extending the system.

Released under the [MIT license](LICENSE).

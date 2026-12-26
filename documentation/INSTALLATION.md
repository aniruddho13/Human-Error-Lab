# Installation and recovery

## Windows 11

Install Node.js 24 LTS, Python 3.12 with the Windows Python launcher, and Docker Desktop with Linux containers. Start Docker Desktop and wait for it to report that the engine is running. Extract the source ZIP, then open PowerShell in the directory that contains package.json.

```powershell
node --version
py -3 --version
docker compose version
powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\start.ps1
```

Open http://localhost:5173 after startup. In another PowerShell window, run `powershell -ExecutionPolicy Bypass -File .\scripts\stop.ps1` to stop the services. The commands use npm.cmd to avoid conflicts with PowerShell script execution settings. The scripts expect Python 3.12 as the default Python 3 interpreter. Keep the project outside OneDrive if browser profiles or filesystem locks cause trouble.

## Linux or macOS

Use Node 24, Python 3.12 with venv support and Docker Compose v2. From the root use `sh scripts/setup.sh`, `sh scripts/start.sh` and `sh scripts/stop.sh`. On minimal Linux desktops, install browser system dependencies using Playwright's documented setup for Chromium and Firefox. macOS users should use matching native architectures for Node, Chrome and ChromeDriver.

## Containers

Generate secrets once with `node scripts/configure.mjs`. Start all six services with `docker compose up --build`. The Node image includes Chromium, ChromeDriver and Playwright Firefox. The Python image installs the pinned requirements. MySQL initializes the second database on first boot. The backend migrates and seeds before the worker accepts jobs. Check service status with `docker compose ps` and startup messages with `docker compose logs --tail 60 backend worker`. Use `docker compose stop`. Keep the named volume and original .env together.

## Local configuration

Setup creates .env only when missing. An empty copy of .env.example is insufficient. If you supply an existing environment, define all keys yourself. Do not reuse production keys or databases.

| Setting | Function |
|---|---|
| MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD, DEMO_DB_PASSWORD | Separate generated server, lab and shop passwords |
| DATABASE_URL, DEMO_DATABASE_URL | Native connection strings. The disposable database name must be demomart |
| JWT_SECRET, DEMO_KEY | Separate signing and local worker secrets |
| LAB_PASSWORD | Initial password for researcher@lab.test. Re-seeding preserves changes |
| WEB_PORT, API_PORT, DEMO_PORT, ANALYSIS_PORT | Native defaults 5173, 5000, 3001 and 8000 |
| MYSQL_PORT | Local database port. Set before generation or update both URLs too |
| EXTERNAL_MYSQL | Set to 1 for independently provisioned databases and local users |
| CHROME_PATH, CHROMEDRIVER_PATH | Optional matching browser and driver executables. Setup uses Selenium Manager when the driver is unset |
| EDGE_PATH, EDGEDRIVER_PATH | Installed Microsoft Edge and matching WebDriver |
| FIREFOX_PATH, GECKODRIVER_PATH | System Firefox and geckodriver for Selenium. Playwright uses its own Firefox |
| WEB_ORIGIN, SMTP_URL | Origin for recovery links and optional development SMTP server |
| SECURE_COOKIE | Set to 1 when using HTTPS exclusively |

When a port is in use, edit the relevant value and restart. Set WEB_ORIGIN too when using a different host for recovery. For local SMTP, use a development mail catcher. By default, Nodemailer stores messages in .private/mail. With Compose inspect that directory inside the backend container. Never commit or share a reset link. A link expires after 15 minutes or a successful reset.

## Checks

Open the web page, API health endpoint, DemoMart health endpoint and Python docs. Check Settings for local binaries. If Selenium is unavailable, set CHROME_PATH and CHROMEDRIVER_PATH to a matching pair and restart. A first installation needs internet access for packages, browser binaries and Docker images. No paid API key is required.

In a Cloud workspace, localhost refers to the remote machine. The authenticated preview serves the lab UI on 3000. DemoMart is separate on loopback at 3001. The Cloud instance overrides ANALYSIS_PORT to 8100 because port 8000 is reserved. Use a local installation for direct access from a personal computer.

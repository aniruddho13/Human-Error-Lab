FROM node:24-bookworm-slim AS application
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates chromium chromium-driver && rm -rf /var/lib/apt/lists/*
ENV CHROME_PATH=/usr/bin/chromium CHROMEDRIVER_PATH=/usr/bin/chromedriver PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund && npx playwright install --with-deps firefox && npm cache clean --force
COPY --chown=node:node . .
RUN npm run build && mkdir -p /app/.private && chown -R node:node /app/.private
USER node
CMD ["npm","start"]

## Prawler — README

This repository contains a small product API and an importer service:

- `api/` — Node.js Express API that reads product data from MongoDB and caches results in Redis. It exposes `/products/:name`, `/healthz`, and `/metrics` (Prometheus).
- `importer/` — Python Celery worker that imports `products.json` into MongoDB on a schedule and renames the source file after successful import.
- `docker-compose.yml` — development compose that wires nginx, api, importer, mongo, and redis.

This README explains configuration, how to run locally (Docker Compose).

## High-level contract

- Inputs: Env vars (see `.env.example`), product JSON files placed under `importer/products/`.
- Outputs: Documents inserted into MongoDB `prawler_db.products`. Importer renames processed `products.json` to `products-<timestamp>.json`. API serves product data and metrics.
- Error modes: missing env, missing product file, DB unavailable, permission errors when celery beat attempts to persist schedule.

## Important files

- `api/api.js` — main Express app
- `api/logger.js` — structured JSON logging
- `importer/celery_app.py` — Celery app & beat schedule (reads `IMPORT_CRON_HOUR`, `IMPORT_CRON_MINUTE`, `TIMEZONE`)
- `importer/tasks.py` — Celery task `import_products`
- `docker-compose.yml` — local deployment orchestration
- `.env.example` — sample env (copy to `.env` and edit secrets)

## Prerequisites

- Docker & Docker Compose (modern Docker with `docker compose` command or `docker-compose` v1)
- (Optional) Node.js and Python if you prefer running services locally without Docker

## Quick start (recommended, Docker)

1. Copy the env example and edit secrets (do NOT commit `.env`):

```zsh
cp .env.example .env
# Edit .env to set secure passwords and any overrides
```

2. Create host directories used for logs and import files:

```zsh
mkdir -p api/logs importer/products mongo_data redis_data nginx/logs
chmod 0755 api/logs importer/products
```

3. Build and start services with Docker Compose:

```zsh
docker compose up --build
# or run detached
docker compose up --build -d
```

Notes:
- If `docker-compose.yml` references prebuilt images (image: prawler-importer:latest / prawler-api:latest) either build and tag those images (see below) or edit compose to use `build:` to pick up the local Dockerfiles.

To build and tag images manually (so compose can use `image:` entries):

```zsh
docker build -t prawler-api:latest ./api
docker build -t prawler-importer:latest ./importer
```

## Run / Test endpoints

- API health: `GET /healthz`
- API metrics: `GET /metrics`
- Product: `GET /products/:name`

Example:

```zsh
curl -sS http://localhost/healthz
curl -sS http://localhost/metrics
curl -sS http://localhost/products/SomeProduct
```

## Logs and monitoring

- Node API logs are written by `api/logger.js` to `api/logs/app.log` and stdout. Make sure the `api/logs` host directory exists and is writable by the container user.
- Prometheus metrics available at `/metrics` for scraping.

## Production recommendations

- Use secrets management (Docker secrets, Kubernetes secrets, or Vault) rather than `.env` for sensitive values.
- Back up MongoDB regularly and test restores.

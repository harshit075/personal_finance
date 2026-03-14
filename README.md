# Personal Finance Management Web Application

Modern Personal Finance Management web app to track **income, expenses, budgets, investments, and goals**, with **JWT auth + RBAC**, Microsoft SQL Server persistence, charts/analytics, and production-style Docker + monitoring.

## Folder structure

`finance-app/`

- `frontend/`: React + TypeScript (Vite) + Tailwind + Recharts
- `backend/`: Node.js + Express (TypeScript) + Prisma + Microsoft SQL Server
- `database/`: schema notes
- `nginx/`: reverse proxy config
- `monitoring/`: Prometheus + Grafana provisioning
- `.github/workflows/`: CI/CD pipeline
- `docker-compose.yml`: local stack
- `docker-compose.prod.yml`: EC2 stack (pulls from Docker Hub)

## Architecture

```mermaid
flowchart LR
  User[UserBrowser] --> Nginx[NGINX_ReverseProxy]
  Nginx --> Frontend[Frontend_StaticSPA]
  Nginx --> Backend[Express_REST_API]
  Backend --> MSSQL[(MSSQL)]
  Backend --> Metrics[Metrics_/metrics]
  Prometheus[Prometheus] --> Metrics
  Grafana[Grafana] --> Prometheus
  NodeExporter[NodeExporter] --> Prometheus
```

## Tech stack

- **Frontend**: React + TypeScript, TailwindCSS, Recharts, React Router, React Query
- **Backend**: Node.js + Express (TypeScript), Prisma ORM, Zod validation, bcrypt, JWT, helmet, rate limiting
- **Database**: PostgreSQL
- **DevOps**: Dockerfiles, docker-compose, NGINX reverse proxy
- **Monitoring**: Prometheus + Grafana + node-exporter

## Core features implemented

- **Authentication**
  - Register (bcrypt password hashing)
  - Email verification (token stored hashed in DB; link emailed via SMTP or logged if SMTP not configured)
  - Login (JWT access + refresh tokens stored in **httpOnly cookies**)
  - Refresh + logout
  - RBAC middleware (`user`/`admin`)
- **Income management**: add/list/update/delete, filter by date range + type
- **Expense tracking**: add/list/update/delete, filter by month + category (UI supports edit/delete)
- **Budgets**: set per-month limit and track usage/progress
- **Investments**: holdings tracking + portfolio summary (cost/value/profit-loss)
- **Goals**: create/list/update/delete with progress bar
- **Dashboard & analytics**
  - Monthly summary: income, expenses, net savings, budget usage
  - Charts: expense breakdown, income distribution, savings vs spending, net worth trend
- **Security/ops**
  - Input validation (Zod)
  - Helmet + rate limiting
  - `/healthz` + `/metrics` (Prometheus)

## Quickstart (local dev, without Docker)

### 1) Backend

In `backend/`:

- Copy env template: `backend/.env.example` → `backend/.env`
- Start SQL Server locally (or use Docker just for SQL Server)
- Install + run:
  - `npm install`
  - `npm run prisma:generate`
  - Apply migrations (choose one):
    - recommended: run the stack with Docker (see below), or
    - manually apply `backend/prisma/migrations/202603110001_init/migration.sql`
  - `npm run dev`

Backend runs on `http://localhost:8080` and exposes:
- `GET /healthz`
- `GET /metrics`

### 2) Frontend

In `frontend/`:

- `npm install`
- `npm run dev`

Frontend runs on `http://localhost:5173` and proxies `/api/*` → `http://localhost:8080`.

## Quickstart (Docker Compose)

Prerequisite: Docker + Docker Compose installed.

From `finance-app/`:

- `docker compose up -d --build`

Services:
- App entrypoint: `http://localhost` (NGINX)
- Backend: `http://localhost:8080`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000` (admin/admin by default)

## Environment variables

### Backend (`backend/.env`)

- **DATABASE_URL**: SQL Server connection string
- **APP_ORIGIN**: allowed CORS origin (dev: `http://localhost:5173`, docker/prod: `http://localhost` or your domain)
- **JWT_ACCESS_SECRET**, **JWT_REFRESH_SECRET**: long random strings (min 32+ chars recommended)
- **EMAIL_VERIFY_BASE_URL**: e.g. `http://localhost:5173/verify-email` (dev) or `https://yourdomain/verify-email` (prod)
- **SMTP_***: optional for real emails; if unset, verification link is logged server-side

### Production compose (`docker-compose.prod.yml`)

Set these on the EC2 host (or an `.env` file in the same folder used by docker compose):
- `DOCKERHUB_USERNAME`
- `MSSQL_SA_PASSWORD`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `APP_ORIGIN`
- `EMAIL_VERIFY_BASE_URL`
- `COOKIE_DOMAIN` (optional)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (optional)

## REST API (summary)

Base path: `/api`

### Auth
- `POST /api/auth/register` `{ name, email, password }`
- `POST /api/auth/verify-email` `{ token }`
- `POST /api/auth/login` `{ email, password }`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`

### User
- `GET /api/users/me`

### Income
- `GET /api/income?from=YYYY-MM-DD&to=YYYY-MM-DD&type=salary|freelance|passive|other`
- `POST /api/income`
- `PUT /api/income/:id`
- `DELETE /api/income/:id`

### Expenses
- `GET /api/expenses?month=YYYY-MM&category=Food|Rent|Travel|Entertainment|Investment|BillsAndClothes`
- `POST /api/expenses`
- `PUT /api/expenses/:id`
- `DELETE /api/expenses/:id`

### Budgets
- `GET /api/budgets?month=YYYY-MM`
- `PUT /api/budgets/:month` body `{ limitAmount }`

### Investments
- `GET /api/investments` (returns `items` + `summary`)
- `POST /api/investments`
- `PUT /api/investments/:id`
- `DELETE /api/investments/:id`

### Goals
- `GET /api/goals`
- `POST /api/goals`
- `PUT /api/goals/:id`
- `DELETE /api/goals/:id`

### Dashboard / Analytics
- `GET /api/dashboard/summary?month=YYYY-MM`
- `GET /api/analytics/expense-breakdown?months=N`
- `GET /api/analytics/income-distribution?months=N`
- `GET /api/analytics/savings-vs-spending?months=N`
- `GET /api/analytics/net-worth?months=N`

## CI/CD to AWS EC2 (GitHub Actions)

Workflow: `.github/workflows/ci-cd.yml`

### Required GitHub Secrets

| Secret | Description |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token |
| `EC2_HOST` | Production server IP / hostname |
| `EC2_USER` | SSH login user (e.g. `ubuntu`) |
| `EC2_SSH_KEY` | SSH private key (PEM) |
| `REPO_SSH_URL` | Git SSH URL for server-side clone |
| `MSSQL_SA_PASSWORD` | SQL Server SA password |
| `JWT_ACCESS_SECRET` | ≥ 32-char JWT access secret |
| `JWT_REFRESH_SECRET` | ≥ 32-char JWT refresh secret |
| `APP_ORIGIN` | Public frontend URL (`https://…`) |
| `EMAIL_VERIFY_BASE_URL` | Email verification base URL |
| `COOKIE_DOMAIN` | Cookie domain (optional) |
| `SMTP_HOST/PORT/USER/PASS/FROM` | SMTP config (optional) |

### EC2 host prerequisites

- Docker + Docker Compose installed
- Ports open (at minimum): 80 (app), optionally 3000 (Grafana), 9090 (Prometheus)

## CI/CD to EC2 (GitLab CI/CD)

Pipeline: `.gitlab-ci.yml` (repository root)

### Pipeline stages

| Stage | Jobs | Runs on |
|---|---|---|
| `test` | `frontend:build`, `backend:build` | every push / MR |
| `docker-build` | `backend:docker`, `frontend:docker` | `main` branch only |
| `deploy` | `deploy:ec2` | `main` branch only |

### Required GitLab CI/CD Variables

Add these under **Settings → CI/CD → Variables** in your GitLab project.
Mark secrets as **Masked** (and optionally Protected).

| Variable | Description |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token [masked] |
| `EC2_HOST` | Production server IP / hostname |
| `EC2_USER` | SSH login user (e.g. `ubuntu`) |
| `EC2_SSH_KEY` | SSH private key (PEM) [masked] |
| `REPO_SSH_URL` | Git SSH URL for server-side clone |
| `MSSQL_SA_PASSWORD` | SQL Server SA password [masked] |
| `JWT_ACCESS_SECRET` | ≥ 32-char JWT access secret [masked] |
| `JWT_REFRESH_SECRET` | ≥ 32-char JWT refresh secret [masked] |
| `APP_ORIGIN` | Public frontend URL (`https://…`) |
| `EMAIL_VERIFY_BASE_URL` | Email verification base URL |
| `COOKIE_DOMAIN` | Cookie domain (optional) |
| `SMTP_HOST/PORT/USER/PASS/FROM` | SMTP config (optional) |
| `GRAFANA_ADMIN_USER` | Grafana admin user (optional, default: admin) |
| `GRAFANA_ADMIN_PASSWORD` | Grafana admin password (optional) |

### EC2 host prerequisites

- Docker + Docker Compose installed
- SSH access with the key stored in `EC2_SSH_KEY`
- Ports open: 80 (app), optionally 3000 (Grafana), 9090 (Prometheus)

### Checking pipeline syntax locally

```bash
# Requires GitLab Runner installed locally
gitlab-runner exec docker frontend:build
```

Or paste `.gitlab-ci.yml` into **CI/CD → Editor** in the GitLab UI to use the built-in linter.

## Notes / next upgrades (optional)

- Google OAuth login
- CSV import for bank statements
- PWA/mobile support
- AI insights/predictions (feature-flagged)


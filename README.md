# DevFlow

[![CI](https://github.com/Parth-Modase/devflow/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Parth-Modase/devflow/actions/workflows/ci.yml)

**Engineering collaboration and analytics for software teams.**

DevFlow is a full-stack platform concept that brings repository activity, pull-request workflows, code reviews, issues, and engineering-flow metrics into one workspace.

> **Current stage:** active MVP development. The dashboard currently uses illustrative data. The API, database schema, and webhook delivery foundation are in place; live GitHub synchronization and authentication are not yet complete.

## Why DevFlow?

Engineering work is distributed across repositories, pull requests, issues, and review threads. DevFlow aims to give a team one place to answer:

- Which pull requests need attention?
- Which reviews are still pending?
- How long does work take to move from opening to merge?
- What has changed across connected repositories?

The goal is to surface workflow bottlenecks and team context—not to rank individual developer productivity.

## Current capabilities

### Web application
- React + TypeScript dashboard scaffold.
- Engineering overview with metric cards, pull-request activity, and team activity panels.
- Client-side pull-request search and status filters.
- Clearly labelled illustrative sample data.

### API
- NestJS API with a global `/api` prefix.
- Health endpoint.
- Workspace listing and creation with request validation.
- Workspace repository listing.
- Workspace analytics overview endpoint.
- GitHub webhook signature verification using HMAC SHA-256.
- Idempotent webhook delivery persistence using GitHub delivery IDs.

### Data and infrastructure
- Prisma schema for users, workspaces, memberships, connected repositories, pull requests, reviews, issues, and webhook events.
- PostgreSQL and Redis services defined in Docker Compose.
- GitHub Actions workflow for TypeScript checks and production builds.

## Architecture

```text
┌──────────────────────────┐
│ React + TypeScript (web) │
└────────────┬─────────────┘
             │ HTTP / JSON
┌────────────▼─────────────┐
│      NestJS API          │
│ Workspaces · Analytics   │
│ Repositories · Webhooks  │
└────────────┬─────────────┘
             │ Prisma ORM
┌────────────▼─────────────┐
│       PostgreSQL         │
└──────────────────────────┘

GitHub ── signed webhook ──► NestJS API
Redis is provisioned for planned asynchronous processing.
```

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | NestJS 11, Node.js |
| Database / ORM | PostgreSQL, Prisma |
| Validation | class-validator, class-transformer |
| Infrastructure | Docker Compose, Redis |
| CI | GitHub Actions |

## Repository layout

```text
devflow/
├── apps/
│   ├── web/                 # React dashboard
│   └── api/                 # NestJS API and Prisma schema
├── docs/
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── LOCAL_DEVELOPMENT.md
│   └── ROADMAP.md
├── .github/workflows/       # CI pipeline
├── docker-compose.yml
├── .env.example
└── package.json             # npm workspaces
```

## Run locally

Prerequisites: Node.js 22.12+, npm 10+, and Docker Desktop with Docker Compose.

```bash
git clone https://github.com/Parth-Modase/devflow.git
cd devflow
npm install
```

Create the local environment file (PowerShell):

```powershell
Copy-Item .env.example .env
```

Start PostgreSQL and Redis:

```bash
docker compose up -d
```

Run the API and web app in separate terminals:

```bash
npm run dev:api
npm run dev:web
```

- Web: http://localhost:5173
- API health: http://localhost:3001/api/health

See [Local Development](docs/LOCAL_DEVELOPMENT.md) for details. Database migrations must be generated and applied as part of the remaining setup; do not assume the database is ready just because the containers start.

## API overview

Base URL: `http://localhost:3001/api`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Process health |
| GET | `/workspaces` | List workspaces |
| POST | `/workspaces` | Create workspace |
| GET | `/workspaces/:id/repositories` | List workspace repositories |
| GET | `/workspaces/:id/analytics/overview` | Aggregated engineering metrics |
| POST | `/webhooks/github` | Verify and persist GitHub deliveries |

See [API documentation](docs/API.md) for request behavior and known limitations.

## Roadmap

1. Complete local database setup, migrations, seed data, and repeatable tests.
2. Add GitHub App/OAuth connection and repository synchronization.
3. Project verified webhook events into normalized PR, review, and issue records.
4. Connect the dashboard to live API data and add loading/error/empty states.
5. Add authentication, workspace authorization, background jobs, and deployment.

Progress and implementation boundaries are tracked in [ROADMAP.md](docs/ROADMAP.md).

## Engineering and security notes

- GitHub credentials must remain server-side.
- Webhook signatures are verified against the raw request body before delivery persistence.
- Delivery IDs are used to make webhook receipt idempotent.
- Authentication and workspace authorization are not implemented yet; the current API is a development foundation, not production-ready.
- Redis is provisioned but background job processing is not wired up yet.
- Automated checks run on pushes and pull requests to `main`.

## License

No open-source license has been added yet. All rights reserved unless a license is explicitly added.

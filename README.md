# DevFlow

[![CI](https://github.com/Parth-Modase/devflow/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Parth-Modase/devflow/actions/workflows/ci.yml)

**Engineering collaboration and analytics for software teams.**

DevFlow is a full-stack platform concept that brings repository activity, pull-request workflows, code reviews, issues, and engineering-flow metrics into one workspace.

> **Current stage:** active MVP development. The dashboard now reads workspace metrics and pull requests from the API. A repeatable synthetic demo seed is available. Live GitHub installation/OAuth, authentication, and authorization are not yet complete.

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
- API-backed workspace metrics, pull-request list, issues, and connected repositories.
- Dedicated dashboard views for overview, pull requests, issues, repositories, and workspace activity.
- Workspace activity feed backed by persisted GitHub webhook deliveries.
- Explicit demo fallback for pull-request previews when the API is unavailable; metrics are not presented as live until the API responds.

### API
- NestJS API with a global `/api` prefix.
- Health endpoint.
- Workspace listing and creation with request validation.
- Workspace repository listing.
- Workspace analytics overview endpoint.
- Paginated, searchable pull-request and issue endpoints.
- GitHub webhook signature verification using HMAC SHA-256.
- Idempotent webhook delivery persistence using GitHub delivery IDs.
- Projection of pull-request, issue, and submitted-review webhook events into normalized records.

### Data and infrastructure
- Prisma schema and initial PostgreSQL migration for users, workspaces, memberships, connected repositories, pull requests, reviews, issues, and webhook events.
- Repeatable seed script for a synthetic demo workspace, repository, pull requests, reviews, and issues.
- PostgreSQL and Redis services defined in Docker Compose.
- GitHub Actions workflow for TypeScript checks, production builds, PostgreSQL migrations, demo seeding, API smoke checks, and webhook verification.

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

Apply the database schema and load the demo workspace:

```bash
npm run db:migrate
npm run db:seed
```

Run the API and web app in separate terminals:

```bash
npm run dev:api
npm run dev:web
```

- Web: http://localhost:5173
- API health: http://localhost:3001/api/health

See [Local Development](docs/LOCAL_DEVELOPMENT.md) for details. The dashboard loads seeded workspace metrics and pull requests from the API. Seed records are synthetic and are not presented as real GitHub activity.

## API overview

Base URL: `http://localhost:3001/api`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Process health |
| GET | `/workspaces` | List workspaces |
| POST | `/workspaces` | Create workspace |
| GET | `/workspaces/:id/repositories` | List workspace repositories |
| GET | `/workspaces/:id/pull-requests` | Paginated workspace pull requests |
| GET | `/workspaces/:id/issues` | Paginated workspace issues |
| GET | `/workspaces/:id/analytics/overview` | Aggregated engineering metrics |
| POST | `/webhooks/github` | Verify and persist GitHub deliveries |

See [API documentation](docs/API.md) for request behavior and known limitations. Run `npm run test:smoke` against a seeded, running API to verify core reads, pagination validation, webhook signature rejection, projection, and duplicate delivery handling.

## Roadmap

1. Add automated API/webhook tests and improve dashboard loading, error, and empty states.
2. Add GitHub App/OAuth connection and repository installation/synchronization.
3. Add authentication and workspace-level authorization.
4. Add background job processing, deployment, and end-to-end verification.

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

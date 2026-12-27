# Local Development

## Prerequisites

- Node.js 22.12 or newer (see `.nvmrc`)
- npm 10 or newer
- Docker Desktop with Docker Compose
- Git

## 1. Clone and install

```powershell
git clone https://github.com/Parth-Modase/devflow.git
cd devflow
npm install
```

## 2. Configure environment

In Windows PowerShell, create your local environment file:

```powershell
Copy-Item .env.example .env
```

The checked-in values are intended for local development. Never commit your real `.env` file or provider credentials.

## 3. Start local infrastructure

```powershell
docker compose up -d
```

This starts PostgreSQL on port 5432 and Redis on port 6379.

## 4. Apply the database migration and seed demo data

In PowerShell:

```powershell
npm run db:migrate
npm run db:seed
```

The seed command creates a clearly labelled demo workspace, repository, pull requests, reviews, and issues. It is safe to run repeatedly and does not create real GitHub data.

## 5. Start the API

In the first terminal:

```powershell
npm run dev:api
```

The health endpoint is available at http://localhost:3001/api/health.

## 6. Start the web application

In a second terminal:

```powershell
npm run dev:web
```

Open http://localhost:5173.

## 7. Type-check and build

From the repository root:

```powershell
npm run typecheck
npm run build
```

## Current setup limitations

- The dashboard reads workspace analytics and pull requests from the API. The seed dataset is synthetic demo data; live GitHub data requires a configured GitHub App/webhook and a connected repository.
- PostgreSQL and Redis containers are provisioned, but Redis-backed background jobs are not implemented.
- Apply migrations and seed the database before launching the dashboard.
- Authentication and workspace authorization are not implemented. Do not expose this development API publicly.

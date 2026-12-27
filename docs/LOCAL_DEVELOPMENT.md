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

## 4. Start the API

In the first terminal:

```powershell
npm run dev:api
```

The health endpoint is available at http://localhost:3001/api/health.

## 5. Start the web application

In a second terminal:

```powershell
npm run dev:web
```

Open http://localhost:5173.

## 6. Type-check and build

From the repository root:

```powershell
npm run typecheck
npm run build
```

## Current setup limitations

- The dashboard currently uses illustrative sample data and is not connected to GitHub.
- PostgreSQL and Redis containers are provisioned, but Redis-backed background jobs are not implemented.
- The Prisma schema exists, but the initial migration and local database verification still need to be completed.
- Authentication and workspace authorization are not implemented. Do not expose this development API publicly.

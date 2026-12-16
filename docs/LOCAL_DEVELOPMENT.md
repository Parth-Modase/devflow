# Local Development

## Prerequisites

- Node.js 22.12 or newer (see `.nvmrc`)
- npm 10 or newer
- Docker Desktop with Docker Compose
- Git

## 1. Clone and install

```bash
git clone https://github.com/Parth-Modase/devflow.git
cd devflow
npm install
```

## 2. Configure environment

On Windows PowerShell, run `Copy-Item .env.example .env` in the repository root. The values are for local development only. Edit `.env` only if you need to configure the GitHub webhook secret; never commit it.

## 3. Start local infrastructure

```bash
docker compose up -d
```

This starts PostgreSQL on port 5432 and Redis on port 6379.

## 4. Start the API

```bash
npm run dev:api
```

The API health endpoint is available at [http://localhost:3001/api/health](http://localhost:3001/api/health).

## 5. Start the web application

In a second terminal:

```bash
npm run dev:web
```

Open [http://localhost:5173](http://localhost:5173).

## Windows PowerShell quick start\n\n```powershell\ngit clone https://github.com/Parth-Modase/devflow.git\ncd devflow\nnpm install\nCopy-Item .env.example .env\ndocker compose up -d\n```\n\nOpen two VS Code terminals. Run `npm run dev:api` in one and `npm run dev:web` in the other.\n\n## Notes

- The current dashboard uses illustrative sample data; it is not connected to GitHub yet.
- PostgreSQL and Redis containers are provisioned, but application persistence and queue processing are not wired up yet.
- Do not commit your real `.env` file or provider credentials.

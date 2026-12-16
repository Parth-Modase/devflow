# DevFlow — Initial Architecture

## System shape

DevFlow is a TypeScript monorepo with a browser client and an API service.

```text
Browser
  |
  v
React + TypeScript (apps/web)
  |
  | HTTP API
  v
NestJS (apps/api)
  |             |
  v             v
PostgreSQL     Redis / BullMQ
  ^
  |
GitHub sync + verified webhooks
```

## Responsibilities

### Web application

- Render workspace, repository, pull-request, issue, and analytics views.
- Own presentation state and user interactions.
- Communicate with the API; never hold GitHub app secrets or private tokens.

### API

- Authenticate users and authorize workspace actions.
- Own business rules and data validation.
- Integrate with GitHub APIs and receive webhooks.
- Persist normalized repository and collaboration data.

### PostgreSQL

- Store users, workspaces, memberships, connected repositories, pull requests, reviews, issues, and webhook event records.
- Enforce relational integrity and workspace boundaries.

### Redis and BullMQ

- Process synchronization and webhook jobs outside request handlers.
- Retry transient failures with bounded backoff.
- Make handlers idempotent to tolerate duplicate event delivery.

## Initial API contract

- `GET /api/health` — liveness check for the API process.

## Security principles

- Keep provider credentials on the server.
- Verify GitHub webhook signatures before accepting events.
- Validate and authorize every workspace-scoped request.
- Store secrets in environment variables and never commit them.
- Use least-privilege GitHub permissions.

## Current limitations

The current frontend is a visual sample dashboard with illustrative data. The health endpoint is a process-level check only. Authentication, database persistence, GitHub OAuth/App installation, webhooks, queues, and production analytics are not implemented yet.

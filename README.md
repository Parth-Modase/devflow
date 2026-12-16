# DevFlow

**An engineering collaboration and analytics platform for software teams.**

DevFlow brings GitHub activity, pull-request workflows, code reviews, and engineering metrics into one workspace.

## Problem

Engineering teams often spread their collaboration signals across repositories, pull requests, issues, and review threads. It can be difficult to see what needs attention, where reviews are blocked, and how work is flowing through a team.

## MVP goals

- Connect a GitHub repository and ingest its collaboration activity.
- Provide a unified view of pull requests, issues, and review status.
- Highlight stale pull requests and pending reviews.
- Track useful engineering workflow metrics such as PR cycle time and review turnaround.
- Support team workspaces, authentication, and role-based access control.

## Planned technology

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS |
| Backend | NestJS, Node.js, TypeScript |
| Database | PostgreSQL |
| Background processing | Redis, BullMQ |
| Integrations | GitHub API and webhooks |
| Local development | Docker, VS Code |
| CI | GitHub Actions |

Versions and implementation choices will be finalized during the local environment setup.

## Repository structure

The intended monorepo layout will be introduced incrementally:

```text
devflow/
  apps/
    web/          # React frontend
    api/          # NestJS backend
  packages/
    shared/       # Shared types and utilities
  docs/           # Architecture and engineering decisions
  infra/          # Local development infrastructure
```

## Development principles

- Build in small, reviewable increments.
- Keep business logic separate from transport and persistence layers.
- Validate inputs at API boundaries.
- Test core business rules and integration points.
- Never commit secrets, access tokens, or local environment files.
- Document important architectural decisions.

## Project status

**Foundation in progress.** Initial React dashboard, NestJS API foundation, Prisma data model, workspace endpoints, analytics endpoint, and verified GitHub webhook delivery persistence are committed. The UI currently uses sample data; GitHub OAuth, event projection, authorization, and local runtime verification remain outstanding.

## Getting started

Local setup instructions will be added once the initial toolchain and repository structure are established.

# DevFlow MVP Roadmap

## Phase 0 — Foundation

- [ ] Confirm architecture and MVP boundaries.
- [x] Establish the monorepo and package manager.
- [x] Add frontend and backend applications.
- [x] Configure TypeScript projects.
- [ ] Add Docker Compose for local infrastructure.

## Phase 1 — Backend foundation

- [x] Create the NestJS API and health endpoint.
- [x] Define the initial PostgreSQL schema with Prisma; migration still needs to be generated and run locally.
- [x] Define users, workspaces, memberships, and repository entities.
- [x] Add request validation for workspace creation.
- [ ] Add automated tests for core services.

## Phase 2 — GitHub integration

- [ ] Define the GitHub connection and permission model.
- [ ] Fetch repository metadata, pull requests, issues, and reviews.
- [x] Implement HMAC webhook signature verification and delivery persistence.
- [x] Make webhook delivery persistence idempotent using GitHub delivery IDs.
- [ ] Persist normalized GitHub activity.

## Phase 3 — Workflow processing and analytics

- [ ] Introduce Redis and BullMQ for background jobs.
- [ ] Identify stale pull requests and pending reviews.
- [ ] Calculate PR cycle time and review turnaround.
- [ ] Add scheduled synchronization and retry handling.

## Phase 4 — Frontend

- [ ] Build authentication and workspace flows.
- [x] Build the initial engineering overview dashboard with sample data.
- [ ] Build pull-request and issue views.
- [x] Add pull-request status filters and client-side search.
- [ ] Add loading, empty, and error states.

## Phase 5 — Quality and delivery

- [ ] Add unit and integration test coverage.
- [ ] Add CI checks with GitHub Actions.
- [ ] Add structured logging and operational documentation.
- [ ] Document setup, architecture, and API behavior.
- [ ] Deploy the MVP and verify the production workflow.

## Engineering guardrails

- Keep GitHub credentials server-side; never expose tokens to the browser.
- Request only the GitHub permissions required by each feature.
- Verify webhook signatures before processing events.
- Make event handlers safe to retry.
- Do not present workflow metrics as productivity or individual performance scores without context.

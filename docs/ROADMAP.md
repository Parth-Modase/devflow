# DevFlow MVP Roadmap

This roadmap distinguishes implemented repository code from work that still needs local or end-to-end verification.

## Phase 0 — Foundation
- [x] Establish the npm-workspaces monorepo.
- [x] Add React web and NestJS API applications.
- [x] Configure TypeScript projects and Node version.
- [x] Add Docker Compose services for PostgreSQL and Redis.
- [x] Add environment-variable template and local setup documentation.

## Phase 1 — Backend and data foundation
- [x] Create the NestJS API and health endpoint.
- [x] Define the initial Prisma data model.
- [x] Add workspace listing and creation endpoints with input validation.
- [x] Add workspace repository listing endpoint.
- [x] Add workspace analytics overview endpoint.
- [x] Generate and apply the first database migration in CI against PostgreSQL.
- [x] Add repeatable development seed data and verify database operations in CI.
- [x] Add API smoke coverage for core reads, pagination validation, webhook signature rejection, projection, and duplicate delivery handling.
- [ ] Add isolated unit tests and broader integration coverage.

## Phase 2 — GitHub integration
- [x] Verify GitHub webhook signatures using the raw request body.
- [x] Persist webhook deliveries idempotently by delivery ID.
- [ ] Implement GitHub App/OAuth installation and secure token storage.
- [ ] Synchronize repository metadata, pull requests, issues, and reviews.
- [x] Project pull-request, issue, and submitted-review webhook events into normalized database records.
- [ ] Add retry-safe event processing and delivery observability.

## Phase 3 — Workflow processing and analytics
- [x] Implement initial database-backed analytics queries.
- [ ] Wire Redis and BullMQ into the API.
- [ ] Add background processing and scheduled repository synchronization.
- [ ] Detect stale pull requests and pending reviews from synchronized data.
- [ ] Validate cycle-time and review-turnaround calculations against real data.

## Phase 4 — Frontend
- [x] Build the initial engineering overview dashboard.
- [x] Add client-side pull-request search and status filters.
- [x] Connect dashboard metrics and pull-request list to live API endpoints.
- [x] Add dedicated pull-request, repository, and issue views.
- [x] Add live workspace activity feed from persisted GitHub webhook events.
- [ ] Improve loading, empty, and error states.
- [ ] Add workspace creation and repository connection flows.

## Phase 5 — Quality, security, and delivery
- [x] Add GitHub Actions typecheck and build workflow.
- [ ] Add automated test coverage for critical business logic.
- [ ] Implement authentication and workspace-level authorization.
- [ ] Add pagination, rate limiting, structured logs, and operational checks.
- [ ] Run local Windows/Docker/browser end-to-end verification and document reproducible results.
- [ ] Deploy a public demo and verify the production workflow.

## Engineering guardrails
- Keep GitHub credentials server-side; never expose tokens to the browser.
- Request only the GitHub permissions required by each feature.
- Verify webhook signatures before processing events.
- Make event handlers safe to retry and deduplicate deliveries.
- Do not present workflow metrics as individual productivity scores.
- Do not describe the MVP as production-ready until authentication, authorization, tests, and deployment checks are complete.

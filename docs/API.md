# Initial API Contract

Base URL: `http://localhost:3001/api`

## Health

### GET /health

Returns process-level health information.

Example response:

```json
{
  "status": "ok",
  "service": "devflow-api",
  "timestamp": "2026-12-16T12:00:00.000Z"
}
```

## Workspaces

### GET /workspaces

Lists workspaces with membership and repository counts.

### POST /workspaces

Creates a workspace.

Request:

```json
{
  "name": "Engineering",
  "slug": "engineering"
}
```

The slug must be lowercase and may contain numbers and hyphens. Duplicate slugs return HTTP 409.

## Repositories

### GET /workspaces/:workspaceId/repositories

Lists active repositories belonging to a workspace.

## Analytics

### GET /workspaces/:workspaceId/analytics/overview

Returns open pull request count, pending review count, merges in the last seven days, average merge duration for up to the latest 100 merged pull requests, and connected repository count.

When there is no merge history, `averageTimeToMergeHours` is `null`.

## Current API limitations

These endpoints are an initial development foundation. Authentication, workspace membership authorization, pagination, rate limiting, and GitHub synchronization must be implemented before exposing them to untrusted users. The analytics endpoint reports only data already stored in the DevFlow database.

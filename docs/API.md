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

## GitHub Webhooks

### POST /webhooks/github

Accepts GitHub webhook deliveries after verifying the `X-Hub-Signature-256` HMAC against the raw request body and `GITHUB_WEBHOOK_SECRET`.

Required headers:
- `X-Hub-Signature-256`
- `X-GitHub-Delivery`
- `X-GitHub-Event`

The delivery ID is unique. Replayed deliveries are acknowledged as duplicates rather than inserted again. Verified deliveries are persisted with their delivery ID and associated repository. Supported `pull_request`, `issues`, and `pull_request_review` events are projected into normalized pull request, issue, and review records using GitHub IDs for idempotent upserts. Replayed deliveries safely repeat those upserts. Events for repositories that are not connected are stored but not projected. Requested-reviewer events and background queue processing are not implemented yet.

## Security note

The webhook endpoint rejects requests when the secret is not configured or the signature is invalid. Configure a random secret in your local `.env` file and configure the same value in the GitHub webhook settings. Never commit the real secret.

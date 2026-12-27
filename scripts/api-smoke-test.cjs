const assert = require('node:assert/strict');
const { createHmac, randomUUID } = require('node:crypto');
const baseUrl = process.env.API_BASE_URL ?? 'http://localhost:3001/api';
const secret = process.env.GITHUB_WEBHOOK_SECRET ?? 'ci-test-webhook-secret';
async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.text();
  let data;
  try { data = body ? JSON.parse(body) : null; } catch { data = body; }
  return { status: response.status, data };
}
async function main() {
  assert.equal((await request('/health')).status, 200);
  const workspaces = await request('/workspaces');
  assert.equal(workspaces.status, 200);
  assert.ok(Array.isArray(workspaces.data) && workspaces.data.length > 0, 'seed should create a workspace');
  const workspaceId = workspaces.data[0].id;
  const [analytics, prs, issues, repositories] = await Promise.all([
    request(`/workspaces/${workspaceId}/analytics/overview`),
    request(`/workspaces/${workspaceId}/pull-requests?limit=20`),
    request(`/workspaces/${workspaceId}/issues?limit=20`),
    request(`/workspaces/${workspaceId}/repositories`),
  ]);
  assert.equal(analytics.status, 200);
  assert.equal(analytics.data.connectedRepositories, 1);
  assert.ok(prs.data.pagination.total >= 1);
  assert.ok(issues.data.pagination.total >= 1);
  assert.equal(repositories.data.length, 1);
  const filtered = await request(`/workspaces/${workspaceId}/pull-requests?search=webhook`);
  assert.ok(filtered.data.data.length >= 1, 'search should find seeded webhook PR');
  assert.equal((await request(`/workspaces/${workspaceId}/pull-requests?page=0`)).status, 400);

  const deliveryId = randomUUID();
  const payload = { action: 'opened', repository: { full_name: 'demo-org/platform-api' }, pull_request: {
    id: Number(Date.now()), number: 999, title: 'CI webhook projection test',
    html_url: 'https://github.com/demo-org/platform-api/pull/999', state: 'open', draft: false,
    created_at: new Date().toISOString(), user: { login: 'ci-smoke-test' },
  }};
  const raw = JSON.stringify(payload);
  const signature = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
  const headers = { 'content-type': 'application/json', 'x-github-delivery': deliveryId, 'x-github-event': 'pull_request', 'x-hub-signature-256': signature };
  assert.equal((await request('/webhooks/github', { method: 'POST', headers: { ...headers, 'x-hub-signature-256': 'sha256=invalid' }, body: raw })).status, 401);
  const accepted = await request('/webhooks/github', { method: 'POST', headers, body: raw });
  assert.equal(accepted.status, 202);
  assert.equal(accepted.data.projected, true);
  const duplicate = await request('/webhooks/github', { method: 'POST', headers, body: raw });
  assert.equal(duplicate.status, 202);
  assert.equal(duplicate.data.duplicate, true);
  const projected = await request(`/workspaces/${workspaceId}/pull-requests?search=CI%20webhook%20projection%20test`);
  assert.equal(projected.data.pagination.total, 1, 'webhook should project a PR exactly once');
  const activity = await request(`/workspaces/${workspaceId}/activity?limit=10`);
  assert.equal(activity.status, 200);
  assert.ok(activity.data.pagination.total >= 1, 'workspace activity should include webhook deliveries');
  assert.ok(activity.data.data.some((event) => event.title === 'CI webhook projection test'));
  const invalidWorkspace = await request('/workspaces', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'x', slug: 'Invalid Slug' }) });
  assert.equal(invalidWorkspace.status, 400, 'workspace validation should reject invalid input');
  const duplicateWorkspace = await request('/workspaces', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Duplicate Demo', slug: 'demo-engineering' }) });
  assert.equal(duplicateWorkspace.status, 409, 'duplicate workspace slugs should return conflict');

  console.log('DevFlow API smoke tests passed', { workspace: workspaces.data[0].slug, pullRequests: prs.data.pagination.total, issues: issues.data.pagination.total, webhookProjection: 'verified and idempotent' });
}
main().catch(error => { console.error(error); process.exitCode = 1; });
